package `in`.aicortex.iso8583studio.web

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import `in`.aicortex.iso8583studio.analytics.AnalyticsSink
import `in`.aicortex.iso8583studio.tools.ToolCatalog
import kotlinx.browser.window

/**
 * Messages to the page that embeds the app (the /tools/app page of the site). The wasm app
 * never loads analytics itself: the parent owns consent, the GA4 stream and the URL bar.
 * Only same-origin parents receive anything.
 */
@Suppress("UNUSED_PARAMETER")
private fun postToParent(json: String): Unit =
    js("{ try { if (window.parent && window.parent !== window) { window.parent.postMessage(JSON.parse(json), window.location.origin); } } catch (e) {} }")

@Suppress("UNUSED_PARAMETER")
private fun postToSelf(json: String): Unit =
    js("{ try { var l = document.getElementById('loader'); if (l) l.hidden = true; window.postMessage(JSON.parse(json), window.location.origin); } catch (e) {} }")

object WebBridge {
    private const val SOURCE = "iso8583-tools"

    private fun escape(s: String): String =
        s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ")

    fun post(type: String, fields: Map<String, Any?> = emptyMap()) {
        val body = buildString {
            append("{\"source\":\"").append(SOURCE).append("\",\"type\":\"").append(escape(type)).append('"')
            fields.forEach { (k, v) ->
                append(",\"").append(escape(k)).append("\":")
                when (v) {
                    null -> append("null")
                    is Boolean, is Int, is Long, is Double -> append(v.toString())
                    else -> append('"').append(escape(v.toString())).append('"')
                }
            }
            append('}')
        }
        postToParent(body)
    }

    /** True while the embedding page shows the frame full screen; the app then carries its own brand row. */
    var fullscreen: Boolean by mutableStateOf(false)
        private set

    /** True when the app is the top document (opened at /app/ directly) rather than embedded in the site. */
    val standalone: Boolean = isTopWindow()

    /** Posted to the embedding page and to this window itself, so the page's own loader can hide when the app runs standalone. */
    fun postReady() {
        post("app_ready", mapOf("tools" to ToolCatalog.webReady.size))
        postToSelf("{\"source\":\"$SOURCE\",\"type\":\"app_ready\"}")
    }

    fun postRoute(toolId: String?) = post("route", mapOf("tool" to (toolId ?: "")))

    /** Marks the wheel event being dispatched as unused by the app; the page's listener then scrolls the page by it. */
    fun flagUnusedWheel() = flagUnusedWheelJs()

    /** Per-browser preferences (localStorage; absent or blocked storage reads as null). */
    fun readPref(key: String): String? = readPrefJs(key)
    fun writePref(key: String, value: String) = writePrefJs(key, value)

    /** The whole hash without the leading "#/" (or "#"): `<route>` or `<route>?s=<payload>`. */
    fun rawHash(): String = window.location.hash.removePrefix("#").removePrefix("/")

    /** The route of the current hash (a tool id, `c/<category>` or empty), without any `?s=` share payload. */
    fun currentHash(): String = routeOf(rawHash())

    fun routeOf(rawHash: String): String = rawHash.substringBefore('?')

    /** The `s` payload of a `<route>?s=<payload>` hash (see ToolSamples for the contract), or null. */
    fun shareOf(rawHash: String): String? =
        rawHash.substringAfter('?', "").split('&').firstOrNull { it.startsWith("s=") }?.removePrefix("s=")?.takeIf { it.isNotEmpty() }

    /** The site's origin. The app is only ever framed by its own origin, so this is the parent page's too. */
    fun origin(): String = window.location.origin

    /** An example filled the open tool's form: on its own when the tool opened ([automatic]) or from "Load example". */
    fun postExampleLoad(toolId: String, automatic: Boolean) = post("example_load", mapOf("tool_id" to toolId, "automatic" to automatic))

    /** A share link was copied. Only the tool's id is reported, never what the link carries. */
    fun postShareLinkCopy(toolId: String) = post("share_link_copy", mapOf("tool_id" to toolId))

    /**
     * Time spent in a tool, counted as active seconds rather than wall time. The clock lives in
     * `window.__iso8583Activity` (see [activityStartJs]): it runs once a second while this
     * document is visible and something happened in the last 60 s, and pauses otherwise.
     *
     * One `tool_close` per tool open, whichever comes first:
     *  - `switch_tool`: the tool view is disposed (another tool, the hub, a category);
     *  - `page_hide`: the parent page reads the record on `pagehide` or when the tab is hidden
     *    and sends it with a beacon, because a postMessage would not be delivered in time;
     *  - `idle`: 30 minutes without input, sent from the clock itself.
     * The record's `sent` flag is shared by all three, so none double-counts another.
     */
    fun activityStart(toolId: String) = activityStartJs(toolId)

    /** A calculation ran in the open tool. */
    fun activityRun() = activityRunJs()

    /** The open tool's view went away: report its visit unless the page or the idle timer already did. */
    fun activityClose(toolId: String, wallSeconds: Long) {
        val snapshot = activityTakeJs(toolId)
        if (snapshot.isEmpty()) return
        val (active, runs) = snapshot.split('|').map { it.toLongOrNull() ?: 0L }.let { it[0] to it.getOrElse(1) { 0L } }
        post(
            "tool_close",
            mapOf("tool_id" to toolId, "duration_seconds" to wallSeconds, "active_seconds" to active, "runs" to runs, "exit" to "switch_tool"),
        )
    }

    /**
     * `{source:'iso8583-site', type:'navigate', tool, share?}` from the same-origin parent sets the
     * route; the hash change then flows through the app's normal router. A `share` payload rides
     * along as `?s=`; a message without one leaves the payload of the tool already open alone.
     */
    fun listenForParentNavigation() {
        window.addEventListener("message", { event ->
            val tool = navigateTargetFrom(event)
            if (tool != null) {
                val share = navigateShareFrom(event)
                val target = if (tool.isEmpty()) "/" else if (share.isEmpty()) "/$tool" else "/$tool?s=$share"
                if (currentHash() != tool || (share.isNotEmpty() && shareOf(rawHash()) != share)) window.location.hash = target
            }
            when (fullscreenFrom(event)) { 1 -> fullscreen = true; 0 -> fullscreen = false }
        })
    }
}

@Suppress("UNUSED_PARAMETER")
private fun readPrefJs(key: String): String? = js("(function(){ try { return localStorage.getItem(key); } catch (e) { return null; } })()")

@Suppress("UNUSED_PARAMETER")
private fun writePrefJs(key: String, value: String): Unit = js("{ try { localStorage.setItem(key, value); } catch (e) {} }")

private fun flagUnusedWheelJs(): Unit = js("{ window.__iso8583UnusedWheel = true; }")

@Suppress("UNUSED_PARAMETER")
private fun activityStartJs(toolId: String): Unit = js("""{
  try {
    var w = window, a = w.__iso8583Activity;
    if (!a) {
      a = w.__iso8583Activity = { tool: '', opened: 0, active: 0, runs: 0, sent: true, last: Date.now() };
      var touch = function () { a.last = Date.now(); };
      ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'focus'].forEach(function (t) {
        w.addEventListener(t, touch, { capture: true, passive: true });
      });
      setInterval(function () {
        if (a.sent || !a.tool) return;
        var idle = Date.now() - a.last;
        if (document.visibilityState === 'visible' && idle < 60000) a.active += 1;
        if (idle >= 1800000) {
          a.sent = true;
          try {
            if (w.parent && w.parent !== w) w.parent.postMessage({ source: 'iso8583-tools', type: 'tool_close', tool_id: a.tool,
              duration_seconds: Math.round((Date.now() - a.opened) / 1000), active_seconds: a.active, runs: a.runs, exit: 'idle' }, w.location.origin);
          } catch (e) {}
        }
      }, 1000);
    }
    a.tool = toolId; a.opened = Date.now(); a.active = 0; a.runs = 0; a.sent = false; a.last = Date.now();
  } catch (e) {}
}""")

private fun activityRunJs(): Unit = js("{ try { var a = window.__iso8583Activity; if (a && !a.sent) a.runs += 1; } catch (e) {} }")

/** "active|runs" for the tool's open visit, marking it sent; "" when it was already reported or is another tool's. */
@Suppress("UNUSED_PARAMETER")
private fun activityTakeJs(toolId: String): String =
    js("(function(){ try { var a = window.__iso8583Activity; if (!a || a.sent || a.tool !== toolId) return ''; a.sent = true; return a.active + '|' + a.runs; } catch (e) { return ''; } })()")

private fun isTopWindow(): Boolean = js("(function(){ try { return window.parent === window; } catch (e) { return true; } })()")

/** 1 or 0 for a parent `{type:'fullscreen', on}` message, -1 when the event is not one. */
@Suppress("UNUSED_PARAMETER")
private fun fullscreenFrom(event: JsAny?): Int =
    js("(function(){ try { var e = event; if (!e || e.origin !== window.location.origin) return -1; var d = e.data; if (!d || d.source !== 'iso8583-site' || d.type !== 'fullscreen') return -1; return d.on ? 1 : 0; } catch (x) { return -1; } })()")

/** Returns the tool slug of a parent `navigate` message, "" for home, or null when the event is not one. */
@Suppress("UNUSED_PARAMETER")
private fun navigateTargetFrom(event: JsAny?): String? =
    js("(function(){ try { var e = event; if (!e || e.origin !== window.location.origin) return null; var d = e.data; if (!d || d.source !== 'iso8583-site' || d.type !== 'navigate') return null; return String(d.tool || ''); } catch (x) { return null; } })()")

/** The base64url `share` payload of a parent `navigate` message, "" when it carries none. */
@Suppress("UNUSED_PARAMETER")
private fun navigateShareFrom(event: JsAny?): String =
    js("(function(){ try { var s = event && event.data ? event.data.share : ''; return typeof s === 'string' && /^[A-Za-z0-9_=-]+$/.test(s) ? s : ''; } catch (x) { return ''; } })()")

/** Forwards the shared screens' events to the parent page, which applies the site's consent rules. */
object WebAnalyticsSink : AnalyticsSink {
    override fun calculationRun(operation: String, success: Boolean, durationMs: Long) {
        WebBridge.activityRun()
        WebBridge.post("calculation_run", mapOf("operation" to operation, "success" to success, "duration_ms" to durationMs))
    }

    override fun toolOpened(toolId: String, label: String, category: String) =
        WebBridge.post("tool_open", mapOf("tool_id" to toolId, "tool_name" to label, "tool_category" to category))

    override fun toolClosed(toolId: String, durationSeconds: Long) =
        WebBridge.post("tool_close", mapOf("tool_id" to toolId, "duration_seconds" to durationSeconds))

    override fun error(throwable: Throwable) =
        WebBridge.post("app_error", mapOf("error_type" to (throwable::class.simpleName ?: "Unknown")))
}
