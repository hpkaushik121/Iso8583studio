package `in`.aicortex.iso8583studio.web

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.material.MaterialTheme
import androidx.compose.material.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.analytics.Analytics
import `in`.aicortex.iso8583studio.platform.epochMillis
import `in`.aicortex.iso8583studio.samples.LocalToolInputs
import `in`.aicortex.iso8583studio.samples.ToolInputs
import `in`.aicortex.iso8583studio.samples.ToolSamples
import `in`.aicortex.iso8583studio.samples.ToolShare
import `in`.aicortex.iso8583studio.tools.ToolCatalog
import `in`.aicortex.iso8583studio.tools.ToolCategory
import `in`.aicortex.iso8583studio.tools.WebTool
import `in`.aicortex.iso8583studio.ui.chrome.LocalToolChrome
import `in`.aicortex.iso8583studio.web.chrome.GlassChrome
import `in`.aicortex.iso8583studio.web.home.CategoryTree
import `in`.aicortex.iso8583studio.web.home.TREE_WIDTH
import `in`.aicortex.iso8583studio.web.home.ToolHub
import `in`.aicortex.iso8583studio.web.theme.Glass
import `in`.aicortex.iso8583studio.web.theme.GlassTheme
import `in`.aicortex.iso8583studio.web.theme.rememberGlassFonts
import kotlinx.browser.window
import org.w3c.dom.events.Event

/**
 * The browser shell: a hash router (`#/`, `#/c/<category-slug>`, `#/<tool-id>`,
 * `#/<tool-id>?s=<share payload>`) so the site's pages can deep-link straight into a calculator,
 * optionally with its fields filled in (the payload is described on ToolSamples), with the
 * category tree beside both the hub and an open tool from 900dp and reachable through a drawer
 * below that.
 */
@Composable
fun ToolsWebApp() {
    var rawHash by remember { mutableStateOf(WebBridge.rawHash()) }
    val route = WebBridge.routeOf(rawHash)
    val share = WebBridge.shareOf(rawHash)

    DisposableEffect(Unit) {
        val listener: (Event) -> Unit = { rawHash = WebBridge.rawHash() }
        window.addEventListener("hashchange", listener)
        onDispose { window.removeEventListener("hashchange", listener) }
    }

    fun navigate(target: String?) {
        window.location.hash = if (target == null) "/" else "/$target"
    }

    val tool = ToolCatalog.byId(route)
    val category = if (route.startsWith("c/")) ToolCategory.entries.firstOrNull { it.slug == route.removePrefix("c/") } else null
    LaunchedEffect(route) { WebBridge.postRoute(tool?.id ?: route.takeIf { category != null }) }

    // Nothing draws until the bundled fonts are in, so no text ever appears in the fallback face;
    // the page's DOM loader stays up until app_ready.
    val fonts = rememberGlassFonts() ?: return
    LaunchedEffect(Unit) { WebBridge.postReady() }

    GlassTheme(fonts) {
        CompositionLocalProvider(LocalToolChrome provides GlassChrome) {
            Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colors.background) {
                Shell(route, tool, category, share, ::navigate)
            }
        }
    }
}

private const val TREE_PREF = "tools.tree"

@Composable
private fun Shell(route: String, tool: WebTool?, category: ToolCategory?, share: String?, navigate: (String?) -> Unit) {
    val c = Glass.colors
    val routeCategory = tool?.category ?: category
    var expanded by remember { mutableStateOf(setOfNotNull(routeCategory)) }
    var drawer by remember { mutableStateOf(false) }
    var treeShown by remember { mutableStateOf(WebBridge.readPref(TREE_PREF) != "hidden") }
    LaunchedEffect(route) { routeCategory?.let { expanded = expanded + it }; drawer = false }
    // The app's own brand row only when the site nav is not above it: full screen, or opened standalone.
    val brand = WebBridge.fullscreen || WebBridge.standalone

    // The canvas swallows wheel events, so scroll chaining is done by hand. Compose consumes a wheel
    // event only when the list or form under the pointer can move that way; one that reaches the
    // root unconsumed is flagged for the page's own wheel listener, which scrolls the page by the
    // native amount (see index.html). Pointer dispatch is synchronous, so the flag is set in time.
    BoxWithConstraints(
        modifier = Modifier.fillMaxSize().background(c.canvas).pointerInput(Unit) {
            awaitPointerEventScope {
                while (true) {
                    val event = awaitPointerEvent(PointerEventPass.Final)
                    if (event.type == PointerEventType.Scroll && event.changes.none { it.isConsumed }) WebBridge.flagUnusedWheel()
                }
            }
        },
    ) {
        val wide = maxWidth >= 900.dp
        val treeBeside = wide && treeShown
        val browse = BrowseTools(shown = treeBeside) {
            if (wide) { treeShown = !treeShown; WebBridge.writePref(TREE_PREF, if (treeShown) "shown" else "hidden") } else drawer = true
        }
        val drawerWidth = minOf(300.dp, maxWidth * 0.86f)
        LaunchedEffect(wide) { if (wide) drawer = false }
        val tree: @Composable (onClose: (() -> Unit)?, Modifier) -> Unit = { onClose, m ->
            CategoryTree(
                route = route, expanded = expanded, onToggle = { cat -> expanded = if (cat in expanded) expanded - cat else expanded + cat },
                onCategory = { navigate("c/${it.slug}") }, onOpen = { navigate(it.id) }, brand = brand, onClose = onClose, modifier = m,
            )
        }
        Row(modifier = Modifier.fillMaxSize()) {
            if (treeBeside) {
                tree(null, Modifier)
                Box(Modifier.width(1.dp).fillMaxHeight().background(c.line2))
            }
            Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                CompositionLocalProvider(LocalBrowseTools provides browse) {
                    if (tool == null) {
                        ToolHub(category = category, onCategory = { navigate(it?.let { c -> "c/${c.slug}" }) }, onOpen = { navigate(it.id) }, wide = treeBeside)
                    } else {
                        ToolHost(tool, share, onBack = { navigate(null) })
                    }
                }
            }
        }
        if (drawer && !wide) {
            Row(modifier = Modifier.fillMaxSize()) {
                tree({ drawer = false }, Modifier.width(drawerWidth))
                Box(Modifier.weight(1f).fillMaxHeight().background(c.overlay).clickable(indication = null, interactionSource = remember { MutableInteractionSource() }) { drawer = false })
            }
        }
    }
}

/**
 * An open tool. Its form starts from the tool's example (ToolSamples), with the fields of a
 * `?s=` share payload laid over it; "Load example" drops the payload and starts the form again.
 */
@Composable
private fun ToolHost(tool: WebTool, share: String?, onBack: () -> Unit) {
    val openedAt = remember(tool.id) { epochMillis() }
    DisposableEffect(tool.id) {
        Analytics.toolOpened(tool.id, tool.label, tool.category.name)
        WebBridge.activityStart(tool.id)
        // tool_close carries active seconds, runs and the exit; see WebBridge.activityStart.
        onDispose { WebBridge.activityClose(tool.id, (epochMillis() - openedAt) / 1000) }
    }
    val sample = ToolSamples.forTool(tool.id)
    // 0 is the form as the tool opened; each "Load example" moves on to a fresh one.
    var reloads by remember(tool.id, share) { mutableStateOf(0) }
    val inputs = remember(tool.id, share, reloads) { ToolInputs.open(tool.id, if (reloads == 0) share?.let { ToolShare.decode(it) } else null) }
    val session = remember(inputs) { if (sample == null) null else ToolSession(inputs, loadExample = { reloads++ }) }
    LaunchedEffect(inputs) { if (inputs.example) WebBridge.postExampleLoad(tool.id, automatic = reloads == 0) }
    // The chrome draws the title row, badge, example row and the reference-implementation banner from these.
    CompositionLocalProvider(LocalToolContext provides tool, LocalToolInputs provides inputs, LocalToolSession provides session) {
        // Keyed on the inputs so a new set starts every field of the screen again.
        key(inputs) { Box(modifier = Modifier.fillMaxSize()) { tool.content(onBack) } }
    }
}
