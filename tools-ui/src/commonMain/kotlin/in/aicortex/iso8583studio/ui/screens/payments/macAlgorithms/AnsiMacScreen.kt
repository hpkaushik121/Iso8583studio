package `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms

import `in`.aicortex.iso8583studio.samples.rememberToolChoice
import `in`.aicortex.iso8583studio.samples.rememberToolField
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll

import `in`.aicortex.iso8583studio.ui.chrome.ToolScreenSpec

import `in`.aicortex.iso8583studio.ui.chrome.ToolLog

import `in`.aicortex.iso8583studio.ui.chrome.LocalToolChrome

import io.cryptocalc.crypto.primitives.Des

import io.cryptocalc.crypto.primitives.Mac

import ai.cortex.core.toHexUpper

import ai.cortex.core.hexToBytes

import `in`.aicortex.iso8583studio.platform.nowLogTimestamp

import `in`.aicortex.iso8583studio.analytics.Analytics
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.with
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.*
import `in`.aicortex.iso8583studio.ui.screens.components.FixedOutlinedTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.runtime.*
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.logging.LogEntry
import `in`.aicortex.iso8583studio.logging.LogType
import `in`.aicortex.iso8583studio.ui.screens.components.AppBarWithBack
import `in`.aicortex.iso8583studio.ui.screens.components.Panel
import `in`.aicortex.iso8583studio.ui.screens.components.LogPanelWithAutoScroll
import kotlinx.coroutines.GlobalScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
// --- COMMON UI & VALIDATION FOR THIS SCREEN ---

object ANSIMACValidationUtils {
    fun validateHex(value: String, fieldName: String, expectedLength: Int? = null): ValidationResult {
        if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY, "$fieldName cannot be empty.")

        if (value.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) {
            return ValidationResult(ValidationState.ERROR, "$fieldName must be valid hexadecimal.")
        }
        if (value.length % 2 != 0) {
            return ValidationResult(ValidationState.ERROR, "$fieldName must have an even number of characters.")
        }
        expectedLength?.let {
            if (value.length != it) return ValidationResult(ValidationState.ERROR, "$fieldName must be $it characters long.")
        }
        return ValidationResult(ValidationState.VALID)
    }

    fun validateNumeric(value: String, fieldName: String): ValidationResult {
        if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY, "$fieldName cannot be empty.")
        if(value.any { !it.isDigit() }) return ValidationResult(ValidationState.ERROR, "$fieldName must be numeric.")
        val intValue = value.toIntOrNull()
        if(intValue == null || intValue <= 0) return ValidationResult(ValidationState.ERROR, "$fieldName must be a positive number.")
        if(intValue > 16) return ValidationResult(ValidationState.ERROR, "$fieldName cannot be greater than 16.")

        return ValidationResult(ValidationState.VALID)
    }
}


// --- ANSI MAC SCREEN ---

object ANSIMACLogManager {
    private val _logEntries = mutableStateListOf<LogEntry>()
    val logEntries: SnapshotStateList<LogEntry> get() = _logEntries

    fun clearLogs() {
        _logEntries.clear()
    }

    private fun addLog(entry: LogEntry) {
        _logEntries.add(entry)
        if (_logEntries.size > 500) _logEntries.removeRange(400, _logEntries.size)
    }

    fun logOperation(operation: String, inputs: Map<String, String>, result: String? = null, error: String? = null, executionTime: Long = 0L) {
        if (result == null && error == null) return
        Analytics.calculationRun(operation, success = result != null, durationMs = executionTime)

        val timestamp = nowLogTimestamp()
        val details = buildString {
            append("Inputs:\n")
            inputs.forEach { (key, value) ->
                if (value.isNotBlank()) append("  $key: $value\n")
            }
            result?.let { append("\nResult:\n  $it") }
            error?.let { append("\nError:\n  Message: $it") }
            if (executionTime > 0) append("\n\nExecution time: ${executionTime}ms")
        }

        val (logType, message) = if (result != null) (LogType.TRANSACTION to "$operation Result") else (LogType.ERROR to "$operation Failed")
        addLog(LogEntry(timestamp = timestamp, type = logType, message = message, details = details))
    }
}

object ANSIMACService {
    /**
     * ANSI X9.9 is ISO 9797-1 Algorithm 1 with single DES (zero padding); X9.19 is Algorithm 3
     * (the retail MAC) with K for the chain and K' for the final transformation.
     */
    fun generateMac(keyK: String, keyKPrime: String, data: String, algorithm: String, truncation: Int): String {
        val k = keyK.hexToBytes()
        require(k.size == 8) { "Key (K) must be 16 hex characters (single DES)" }
        val bytes = data.hexToBytes()
        val mac = if (algorithm.contains("X9.19")) {
            val kPrime = keyKPrime.hexToBytes()
            require(kPrime.size == 8) { "Key (K') must be 16 hex characters" }
            Mac.algorithm3(Des(k), Des(kPrime), bytes, Mac.Padding.METHOD_1)
        } else {
            Mac.ansiX99(k, bytes)
        }
        return mac.toHexUpper().take(truncation.coerceIn(1, 16))
    }
}

@Composable
fun ANSIMACScreen(onBack: () -> Unit) {
    val body: @Composable () -> Unit = {
                ANSIMacGenerationCard()
            
    }
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) {
        chrome.Screen(ToolScreenSpec(title = "ANSI MAC Calculator", onBack = onBack, log = ToolLog(ANSIMACLogManager.logEntries, onClear = { ANSIMACLogManager.clearLogs() })), content = body)
        return
    }
    Scaffold(
        topBar = { AppBarWithBack(title = "ANSI MAC Calculator", onBackClick = onBack) },
        backgroundColor = MaterialTheme.colors.background
    ) { paddingValues ->
        Row(
            modifier = Modifier.fillMaxSize().padding(paddingValues).padding(16.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Column(
                modifier = Modifier.weight(1f).fillMaxHeight().toolScroll(rememberScrollState())
            ) {
            body()
        }
            Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
                Panel {
                    LogPanelWithAutoScroll(
                        onClearClick = { ANSIMACLogManager.clearLogs() },
                        logEntries = ANSIMACLogManager.logEntries
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalAnimationApi::class)
@Composable
private fun ANSIMacGenerationCard() {
    // --- State Management ---
    val macAlgorithms = remember { listOf("ANSI MAC X9.9 (Wholesale MAC)", "ANSI MAC X9.19 (Retail MAC)") }
    var selectedAlgorithm by rememberToolChoice("algorithm", macAlgorithms)

    var keyK by rememberToolField("k")
    var keyKPrime by rememberToolField("kPrime")
    var data by rememberToolField("data")
    var truncation by rememberToolField("truncation", "8")

    var isLoading by remember { mutableStateOf(false) }

    // --- Dynamic Field Visibility ---
    val showKeyKPrime by remember(selectedAlgorithm) {
        derivedStateOf { selectedAlgorithm.contains("X9.19") }
    }

    // --- Validation ---
    val keyKValidation = ANSIMACValidationUtils.validateHex(keyK, "Key (K)")
    val keyKPrimeValidation = ANSIMACValidationUtils.validateHex(keyKPrime, "Key (K')")
    val dataValidation = ANSIMACValidationUtils.validateHex(data, "Data")
    val truncationValidation = ANSIMACValidationUtils.validateNumeric(truncation, "Truncation Length")

    val isFormValid = remember(keyK, keyKPrime, data, truncation, showKeyKPrime) {
        keyK.isNotBlank() && data.isNotBlank() && truncation.isNotBlank() &&
                keyKValidation.state != ValidationState.ERROR &&
                dataValidation.state != ValidationState.ERROR &&
                truncationValidation.state != ValidationState.ERROR &&
                (!showKeyKPrime || (keyKPrime.isNotBlank() && keyKPrimeValidation.state != ValidationState.ERROR))
    }

    ModernCryptoCard(
        title = "ANSI MAC Generation",
        subtitle = "Generate X9.9 (Wholesale) or X9.19 (Retail) MAC",
        icon = Icons.Default.VerifiedUser
    ) {
        ModernDropdownField("MAC Algorithm", selectedAlgorithm, macAlgorithms) {
            selectedAlgorithm = macAlgorithms[it]
        }
        Spacer(Modifier.height(12.dp))

        EnhancedTextField(keyK, { keyK = it }, "Key (K)", validation = keyKValidation)
        Spacer(Modifier.height(12.dp))

        // Dynamic Key (K') field
        AnimatedVisibility(
            visible = showKeyKPrime,
            enter = fadeIn(tween(300)) + expandVertically(animationSpec = tween(300)),
            exit = fadeOut(tween(300)) + shrinkVertically(animationSpec = tween(300))
        ) {
            Column {
                EnhancedTextField(keyKPrime, { keyKPrime = it }, "Key (K')", validation = keyKPrimeValidation)
                Spacer(Modifier.height(12.dp))
            }
        }

        EnhancedTextField(data, { data = it }, "Data (Hex)", validation = dataValidation, maxLines = 5)
        Spacer(Modifier.height(12.dp))
        EnhancedTextField(truncation, { truncation = it }, "Truncation Length (Chars)", validation = truncationValidation)
        Spacer(Modifier.height(16.dp))

        ModernButton(
            text = "Generate MAC",
            onClick = {
                isLoading = true
                val inputs = mapOf(
                    "MAC Algorithm" to selectedAlgorithm,
                    "Key (K)" to keyK,
                    "Key (K')" to if (showKeyKPrime) keyKPrime else "",
                    "Data" to data,
                    "Truncation" to truncation
                )
                GlobalScope.launch {
                    delay(150)
                    try {
                        val result = ANSIMACService.generateMac(keyK, keyKPrime, data, selectedAlgorithm, truncation.toInt())
                        ANSIMACLogManager.logOperation("MAC Generation", inputs, "Generated MAC: $result", executionTime = 155)
                    } catch (e: Exception) {
                        ANSIMACLogManager.logOperation("MAC Generation", inputs, error = e.message, executionTime = 155)
                    }
                    isLoading = false
                }
            },
            isLoading = isLoading,
            enabled = isFormValid,
            icon = Icons.Default.CheckCircle,
            modifier = Modifier.fillMaxWidth()
        )
    }
}

// --- SHARED UI COMPONENTS ---

@Composable
private fun EnhancedTextField(value: String, onValueChange: (String) -> Unit, label: String, modifier: Modifier = Modifier, maxLines: Int = 1, validation: ValidationResult) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.TextField(value, onValueChange, label, modifier, maxLines, validation, ""); return }
    Column(modifier = modifier) {
        FixedOutlinedTextField(
            value = value, onValueChange = onValueChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), maxLines = maxLines,
            isError = validation.state == ValidationState.ERROR,
            colors = TextFieldDefaults.outlinedTextFieldColors(
                focusedBorderColor = when (validation.state) {
                    ValidationState.VALID -> MaterialTheme.colors.primary
                    ValidationState.EMPTY -> MaterialTheme.colors.onSurface.copy(alpha = 0.3f)
                    else -> MaterialTheme.colors.error
                },
                unfocusedBorderColor = when (validation.state) {
                    ValidationState.VALID -> MaterialTheme.colors.onSurface.copy(alpha = 0.3f)
                    ValidationState.EMPTY -> MaterialTheme.colors.onSurface.copy(alpha = 0.3f)
                    else -> MaterialTheme.colors.error
                }
            )
        )
        if (validation.message.isNotEmpty()) {
            Text(
                text = validation.message,
                color = if (validation.state == ValidationState.ERROR) MaterialTheme.colors.error else MaterialTheme.colors.onSurface.copy(alpha = 0.6f),
                style = MaterialTheme.typography.caption,
                modifier = Modifier.padding(start = 16.dp, top = 4.dp)
            )
        }
    }
}

@Composable
private fun ModernCryptoCard(title: String, subtitle: String, icon: ImageVector, content: @Composable ColumnScope.() -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Card(title, subtitle, icon, null, content); return }
    Card(modifier = Modifier.fillMaxWidth(), elevation = 2.dp, shape = RoundedCornerShape(12.dp), backgroundColor = MaterialTheme.colors.surface) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(imageVector = icon, contentDescription = null, tint = MaterialTheme.colors.primary, modifier = Modifier.size(28.dp))
                Spacer(modifier = Modifier.width(12.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(text = title, style = MaterialTheme.typography.h6, fontWeight = FontWeight.SemiBold)
                    Text(text = subtitle, style = MaterialTheme.typography.caption, color = MaterialTheme.colors.onSurface.copy(alpha = 0.7f), maxLines = 1)
                }
            }
            Spacer(Modifier.height(16.dp))
            content()
        }
    }
}

@Composable
private fun ModernDropdownField(label: String, value: String, options: List<String>, onSelectionChanged: (Int) -> Unit) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Dropdown(label, value, options, onSelectionChanged, Modifier); return }
    var expanded by remember { mutableStateOf(false) }
    var textFieldWidth by remember { mutableStateOf(0) }
    val density = LocalDensity.current
    Box(modifier = Modifier.onGloballyPositioned { textFieldWidth = it.size.width }) {
        FixedOutlinedTextField(
            value = value, onValueChange = {}, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), readOnly = true,
            trailingIcon = { Icon(imageVector = if (expanded) Icons.Default.ArrowDropUp else Icons.Default.ArrowDropDown, contentDescription = null) },
        )
        Box(modifier = Modifier.matchParentSize().clickable { expanded = !expanded })
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }, modifier = Modifier.width(with(density) { textFieldWidth.toDp() }).heightIn(max = 300.dp)) {
            options.forEachIndexed { index, option ->
                DropdownMenuItem(onClick = { onSelectionChanged(index); expanded = false }) {
                    Text(text = option, style = MaterialTheme.typography.body2)
                }
            }
        }
    }
}

@OptIn(ExperimentalAnimationApi::class)
@Composable
private fun ModernButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, isLoading: Boolean = false, enabled: Boolean = true, icon: ImageVector? = null) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Button(text, onClick, modifier, isLoading, enabled, icon); return }
    Button(onClick = onClick, modifier = modifier.height(48.dp), enabled = enabled && !isLoading, elevation = ButtonDefaults.elevation(defaultElevation = 2.dp, pressedElevation = 4.dp, disabledElevation = 0.dp)) {
        AnimatedContent(targetState = isLoading, transitionSpec = { fadeIn() with fadeOut() }, label = "ANSIMACButtonAnimation") { loading ->
            if (loading) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    CircularProgressIndicator(modifier = Modifier.size(20.dp), color = LocalContentColor.current, strokeWidth = 2.dp)
                    Spacer(Modifier.width(8.dp))
                    Text("Processing...")
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    icon?.let {
                        Icon(imageVector = it, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                    }
                    Text(text, fontWeight = FontWeight.Medium)
                }
            }
        }
    }
}
