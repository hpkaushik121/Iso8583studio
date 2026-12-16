package `in`.aicortex.iso8583studio.samples

import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf

/**
 * The inputs a tool opens with in the browser (its example, overridden by a share link) and the
 * fields its screen currently shows, which is what "Copy share link" encodes.
 *
 * A screen reads its starting values through [initial] or the `rememberTool…` helpers, and binds
 * each field under the key [ToolSamples] documents. The desktop app never provides one, so there
 * every helper returns the screen's own default and binds nothing.
 *
 * @param values what the fields start from, by key
 * @param example true when [values] are example data (the tool's own, or a link marked as one)
 *   rather than somebody's shared inputs
 */
class ToolInputs(val toolId: String, private val values: Map<String, String>, val example: Boolean = false) {
    private class Field(val initial: String, val read: () -> String)

    companion object {
        /**
         * The inputs [toolId] opens with: its example from [ToolSamples], with the fields of a share
         * payload ([shared], already decoded) laid over it. A payload makes the form somebody's own
         * data unless it carries [ToolShare.EXAMPLE_KEY], as the site's own preset links do.
         */
        fun open(toolId: String, shared: Map<String, String>? = null): ToolInputs {
            val sample = ToolSamples.forTool(toolId).orEmpty()
            val fields = shared.orEmpty() - ToolShare.EXAMPLE_KEY
            val example = sample.isNotEmpty() && (fields.isEmpty() || shared?.get(ToolShare.EXAMPLE_KEY) == "true")
            return ToolInputs(toolId, sample + fields, example)
        }
    }

    private val fields = mutableStateMapOf<String, Field>()

    fun initial(key: String): String? = values[key]

    /** The option of [options] that [key] names (see [ToolSamples] for the matching), or [default]. */
    fun choice(key: String, options: List<String>, default: String): String {
        val wanted = values[key]?.trim() ?: return default
        return options.firstOrNull { it.equals(wanted, ignoreCase = true) }
            ?: options.firstOrNull { it.endsWith("($wanted)", ignoreCase = true) }
            ?: options.firstOrNull { it.startsWith("$wanted - ", ignoreCase = true) }
            ?: default
    }

    fun flag(key: String, default: Boolean): Boolean = when (values[key]?.trim()?.lowercase()) {
        "true", "1", "on", "yes" -> true
        "false", "0", "off", "no" -> false
        else -> default
    }

    fun index(key: String, count: Int, default: Int = 0): Int = values[key]?.trim()?.toIntOrNull()?.takeIf { it in 0 until count } ?: default

    fun bind(key: String, read: () -> String) { fields[key] = Field(read(), read) }

    fun unbind(key: String) { fields.remove(key) }

    /** True once the open screen has bound at least one field. */
    val hasFields: Boolean get() = fields.isNotEmpty()

    /** The fields on screen now, by key. */
    fun snapshot(): Map<String, String> = fields.entries.sortedBy { it.key }.associate { it.key to it.value.read() }

    /** True while the screen still shows the example it opened with; moving between tabs does not count as a change. */
    val showsExample: Boolean
        get() = example && fields.isNotEmpty() && fields.none { (k, f) -> k != "tab" && f.read() != f.initial }
}

/** Null on the desktop app and outside a tool; the browser shell provides one per opened tool. */
val LocalToolInputs = staticCompositionLocalOf<ToolInputs?> { null }

/** Binds the screen's fields to their share keys for as long as the caller is composed. A no-op on desktop. */
@Composable
fun BindToolFields(vararg fields: Pair<String, () -> String>) {
    val inputs = LocalToolInputs.current ?: return
    DisposableEffect(inputs) {
        fields.forEach { (key, read) -> inputs.bind(key, read) }
        onDispose { fields.forEach { (key, _) -> inputs.unbind(key) } }
    }
}

/** A text field's state: [default] on desktop, the example or shared value for [key] in the browser. */
@Composable
fun rememberToolField(key: String, default: String = ""): MutableState<String> {
    val inputs = LocalToolInputs.current
    val state = remember(inputs) { mutableStateOf(inputs?.initial(key) ?: default) }
    BindToolFields(key to { state.value })
    return state
}

/** A drop-down's state, holding one of [options]. */
@Composable
fun rememberToolChoice(key: String, options: List<String>, default: String = options.first()): MutableState<String> {
    val inputs = LocalToolInputs.current
    val state = remember(inputs) { mutableStateOf(inputs?.choice(key, options, default) ?: default) }
    BindToolFields(key to { state.value })
    return state
}

/** A drop-down's state over an enum, shared by the constant's name. */
@Composable
fun <T : Enum<T>> rememberToolEnum(key: String, options: List<T>, default: T): MutableState<T> {
    val inputs = LocalToolInputs.current
    val state = remember(inputs) {
        val name = inputs?.choice(key, options.map { it.name }, default.name) ?: default.name
        mutableStateOf(options.firstOrNull { it.name == name } ?: default)
    }
    BindToolFields(key to { state.value.name })
    return state
}

/** A check box's state. */
@Composable
fun rememberToolFlag(key: String, default: Boolean = false): MutableState<Boolean> {
    val inputs = LocalToolInputs.current
    val state = remember(inputs) { mutableStateOf(inputs?.flag(key, default) ?: default) }
    BindToolFields(key to { state.value.toString() })
    return state
}

/** The selected tab of a screen with [count] tabs, shared as `tab`. */
@Composable
fun rememberToolTab(count: Int, default: Int = 0): MutableState<Int> {
    val inputs = LocalToolInputs.current
    val state = remember(inputs) { mutableStateOf(inputs?.index("tab", count, default) ?: default) }
    BindToolFields("tab" to { state.value.toString() })
    return state
}
