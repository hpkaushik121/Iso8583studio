package `in`.aicortex.iso8583studio.ui.screens.generic

import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.with
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.ArrowDropUp
import androidx.compose.material.icons.filled.Info
import androidx.compose.runtime.*
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.analytics.Analytics
import `in`.aicortex.iso8583studio.logging.LogEntry
import `in`.aicortex.iso8583studio.logging.LogType
import `in`.aicortex.iso8583studio.platform.nowLogTimestamp
import `in`.aicortex.iso8583studio.ui.chrome.LocalToolChrome
import `in`.aicortex.iso8583studio.ui.chrome.ToolLog
import `in`.aicortex.iso8583studio.ui.chrome.ToolScreenSpec
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import `in`.aicortex.iso8583studio.ui.screens.components.AppBarWithBack
import `in`.aicortex.iso8583studio.ui.screens.components.FixedOutlinedTextField
import `in`.aicortex.iso8583studio.ui.screens.components.LogPanelWithAutoScroll
import `in`.aicortex.iso8583studio.ui.screens.components.Panel

/**
 * The shared pieces of the simpler tool screens: a log manager, the
 * desktop/web screen shell, and the chrome-aware widgets every screen used to
 * carry as private copies. New tools build on this instead of copying
 * CheckDigitScreen again.
 */
class ToolLogManager {
    private val _entries = mutableStateListOf<LogEntry>()
    val entries: SnapshotStateList<LogEntry> get() = _entries
    fun clear() = _entries.clear()

    fun log(operation: String, inputs: Map<String, String>, result: String? = null, error: String? = null) {
        if (result == null && error == null) return
        Analytics.calculationRun(operation, success = result != null, durationMs = 0)
        val details = buildString {
            append("Inputs:\n"); inputs.forEach { (k, v) -> append("  $k: $v\n") }
            result?.let { append("\nResult:\n$it") }
            error?.let { append("\nError:\n  $it") }
        }
        _entries.add(LogEntry(timestamp = nowLogTimestamp(), type = if (result != null) LogType.TRANSACTION else LogType.ERROR, message = if (result != null) "$operation Result" else "$operation Failed", details = details))
        if (_entries.size > 500) _entries.removeRange(400, _entries.size)
    }
}

/** Desktop: app bar, body left, log right. Web: the chrome's screen with the log panel. */
@Composable
internal fun ToolShell(title: String, onBack: () -> Unit, log: ToolLogManager, body: @Composable () -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) {
        chrome.Screen(ToolScreenSpec(title = title, onBack = onBack, log = ToolLog(log.entries, onClear = { log.clear() })), content = body)
        return
    }
    Scaffold(topBar = { AppBarWithBack(title = title, onBackClick = onBack) }, backgroundColor = MaterialTheme.colors.background) { padding ->
        Row(modifier = Modifier.fillMaxSize().padding(padding).padding(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            Column(modifier = Modifier.weight(1f).fillMaxHeight()) { body() }
            Column(modifier = Modifier.weight(1f).fillMaxHeight()) { Panel { LogPanelWithAutoScroll(onClearClick = { log.clear() }, logEntries = log.entries) } }
        }
    }
}

internal fun hexValidation(value: String, evenLength: Boolean = true): ValidationResult {
    val v = value.filter { !it.isWhitespace() }
    if (v.isEmpty()) return ValidationResult(ValidationState.EMPTY)
    if (v.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) return ValidationResult(ValidationState.ERROR, "Hex digits only (0-9, A-F)")
    if (evenLength && v.length % 2 != 0) return ValidationResult(ValidationState.ERROR, "An even number of hex digits")
    return ValidationResult(ValidationState.VALID)
}

internal fun digitsValidation(value: String, min: Int = 1, max: Int = Int.MAX_VALUE): ValidationResult {
    if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY)
    if (value.any { !it.isDigit() }) return ValidationResult(ValidationState.ERROR, "Digits only")
    if (value.length !in min..max) return ValidationResult(ValidationState.ERROR, if (min == max) "$min digits" else "$min to $max digits")
    return ValidationResult(ValidationState.VALID)
}

internal val VALID = ValidationResult(ValidationState.VALID)

@Composable
internal fun TkTextField(value: String, onValueChange: (String) -> Unit, label: String, modifier: Modifier = Modifier, maxLines: Int = 1, validation: ValidationResult = VALID) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.TextField(value, onValueChange, label, modifier, maxLines, validation, ""); return }
    Column(modifier = modifier) {
        FixedOutlinedTextField(
            value = value, onValueChange = onValueChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), maxLines = maxLines,
            isError = validation.state == ValidationState.ERROR,
            colors = TextFieldDefaults.outlinedTextFieldColors(
                focusedBorderColor = when (validation.state) { ValidationState.VALID -> MaterialTheme.colors.primary; ValidationState.EMPTY -> MaterialTheme.colors.onSurface.copy(alpha = 0.3f); else -> MaterialTheme.colors.error },
                unfocusedBorderColor = when (validation.state) { ValidationState.ERROR, ValidationState.WARNING -> MaterialTheme.colors.error; else -> MaterialTheme.colors.onSurface.copy(alpha = 0.3f) },
            ),
        )
        if (validation.message.isNotEmpty()) {
            Text(validation.message, color = if (validation.state == ValidationState.ERROR) MaterialTheme.colors.error else MaterialTheme.colors.onSurface.copy(alpha = 0.6f), style = MaterialTheme.typography.caption, modifier = Modifier.padding(start = 16.dp, top = 4.dp))
        }
    }
}

@Composable
internal fun TkCard(title: String, subtitle: String, icon: ImageVector, onInfoClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Card(title, subtitle, icon, onInfoClick, content); return }
    Card(modifier = Modifier.fillMaxWidth(), elevation = 2.dp, shape = RoundedCornerShape(12.dp), backgroundColor = MaterialTheme.colors.surface) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(imageVector = icon, contentDescription = null, tint = MaterialTheme.colors.primary, modifier = Modifier.size(28.dp))
                Spacer(Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(title, style = MaterialTheme.typography.h6, fontWeight = FontWeight.SemiBold)
                    Text(subtitle, style = MaterialTheme.typography.caption, color = MaterialTheme.colors.onSurface.copy(alpha = 0.7f))
                }
                onInfoClick?.let { IconButton(onClick = it) { Icon(Icons.Default.Info, contentDescription = "Information", tint = MaterialTheme.colors.onSurface.copy(alpha = 0.6f)) } }
            }
            Spacer(Modifier.height(16.dp))
            content()
        }
    }
}

@Composable
internal fun TkDropdown(label: String, value: String, options: List<String>, onSelectionChanged: (Int) -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Dropdown(label, value, options, onSelectionChanged, Modifier); return }
    var expanded by remember { mutableStateOf(false) }
    var width by remember { mutableStateOf(0) }
    val density = LocalDensity.current
    Box(modifier = Modifier.onGloballyPositioned { width = it.size.width }) {
        FixedOutlinedTextField(value = value, onValueChange = {}, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), readOnly = true,
            trailingIcon = { Icon(imageVector = if (expanded) Icons.Default.ArrowDropUp else Icons.Default.ArrowDropDown, contentDescription = null) })
        Box(modifier = Modifier.matchParentSize().clickable { expanded = !expanded })
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }, modifier = Modifier.width(with(density) { width.toDp() }).heightIn(max = 300.dp)) {
            options.forEachIndexed { index, option -> DropdownMenuItem(onClick = { onSelectionChanged(index); expanded = false }) { Text(option, style = MaterialTheme.typography.body2) } }
        }
    }
}

@OptIn(ExperimentalAnimationApi::class)
@Composable
internal fun TkButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, icon: ImageVector? = null) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Button(text, onClick, modifier, false, enabled, icon); return }
    Button(onClick = onClick, modifier = modifier.height(48.dp), enabled = enabled, elevation = ButtonDefaults.elevation(defaultElevation = 2.dp, pressedElevation = 4.dp, disabledElevation = 0.dp)) {
        AnimatedContent(targetState = false, transitionSpec = { fadeIn() with fadeOut() }, label = "TkButton") { _ ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                icon?.let { Icon(imageVector = it, contentDescription = null); Spacer(Modifier.width(8.dp)) }
                Text(text, fontWeight = FontWeight.Medium)
            }
        }
    }
}

@Composable
internal fun TkInfoDialog(title: String, onDismissRequest: () -> Unit, content: @Composable () -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.InfoDialog(title, onDismissRequest, content); return }
    AlertDialog(
        onDismissRequest = onDismissRequest,
        title = { Row(verticalAlignment = Alignment.CenterVertically) { Icon(Icons.Default.Info, contentDescription = "Info", tint = MaterialTheme.colors.primary); Spacer(Modifier.width(8.dp)); Text(title, fontWeight = FontWeight.Bold) } },
        text = { SelectionContainer { Column(modifier = Modifier.toolScroll(rememberScrollState())) { content() } } },
        confirmButton = { Button(onClick = onDismissRequest) { Text("OK") } },
        shape = RoundedCornerShape(12.dp),
    )
}

/** A selectable monospace result block under the inputs; the same text goes to the log. */
@Composable
internal fun TkResult(text: String) {
    if (text.isEmpty()) return
    Surface(shape = RoundedCornerShape(8.dp), color = MaterialTheme.colors.onSurface.copy(alpha = 0.05f), modifier = Modifier.fillMaxWidth()) {
        SelectionContainer { Text(text, modifier = Modifier.padding(12.dp), style = MaterialTheme.typography.body2, fontFamily = FontFamily.Monospace) }
    }
}

/** Two-line info paragraph helper for the dialogs. */
@Composable
internal fun TkInfoPara(heading: String, body: String) {
    Text(heading, fontWeight = FontWeight.Bold); Text(body, style = MaterialTheme.typography.caption); Spacer(Modifier.height(8.dp))
}
