package `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms

import `in`.aicortex.iso8583studio.samples.rememberToolChoice
import `in`.aicortex.iso8583studio.samples.rememberToolField
import `in`.aicortex.iso8583studio.samples.rememberToolFlag

import `in`.aicortex.iso8583studio.ui.chrome.toolScroll

import `in`.aicortex.iso8583studio.ui.chrome.ToolScreenSpec

import `in`.aicortex.iso8583studio.ui.chrome.ToolLog

import `in`.aicortex.iso8583studio.ui.chrome.LocalToolChrome

import io.cryptocalc.crypto.primitives.Tdes

import io.cryptocalc.crypto.primitives.Aes

import io.cryptocalc.crypto.primitives.Cmac

import ai.cortex.core.toHexUpper

import ai.cortex.core.hexToBytes

import io.cryptocalc.crypto.primitives.Digests

import ai.cortex.core.toHexLower

import `in`.aicortex.iso8583studio.platform.nowLogTimestamp

import `in`.aicortex.iso8583studio.analytics.Analytics
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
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

object CMACValidationUtils {
    fun validateKey(value: String, fieldName: String, inputType: String, encryptionType: String): ValidationResult {
        if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY, "$fieldName cannot be empty.")

        val allowedLengths = when (encryptionType) {
            "3DES" -> setOf(32, 48)
            "AES" -> setOf(32, 48, 64)
            else -> emptySet()
        }
        val expectedLength = 0

        if (inputType == "Hexadecimal") {
            if (value.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) {
                return ValidationResult(ValidationState.ERROR, "$fieldName must be valid hexadecimal.")
            }
            if (value.length % 2 != 0) {
                return ValidationResult(ValidationState.ERROR, "$fieldName must have an even number of characters.")
            }
            if (allowedLengths.isNotEmpty() && value.length !in allowedLengths) {
                return ValidationResult(ValidationState.ERROR, "$fieldName must be ${allowedLengths.joinToString(" / ")} hex characters for $encryptionType.")
            }
        }
        return ValidationResult(ValidationState.VALID)
    }

    fun validateData(value: String, fieldName: String, inputType: String): ValidationResult {
        if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY, "$fieldName cannot be empty.")
        if (inputType == "Hexadecimal") {
            if (value.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) {
                return ValidationResult(ValidationState.ERROR, "$fieldName must be valid hexadecimal.")
            }
            if (value.length % 2 != 0) {
                return ValidationResult(ValidationState.ERROR, "$fieldName must have an even number of characters.")
            }
        }
        return ValidationResult(ValidationState.VALID)
    }
}


// --- CMAC SCREEN ---

object CMACLogManager {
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

object CMACService {
    // NOTE: This is a placeholder for actual CMAC cryptographic logic.
    fun generateCmac(
        encryptionType: String,
        key: String,
        keyInputType: String,
        data: String,
        dataInputType: String,
        isAes96: Boolean
    ): String {
        val keyBytes = if (keyInputType == "Hexadecimal") key.hexToBytes() else key.encodeToByteArray()
        val dataBytes = if (dataInputType == "Hexadecimal") data.hexToBytes() else data.encodeToByteArray()
        return if (encryptionType == "AES") {
            require(keyBytes.size == 16 || keyBytes.size == 24 || keyBytes.size == 32) { "AES key must be 16, 24 or 32 bytes" }
            val cmac = Cmac(Aes(keyBytes))
            (if (isAes96) cmac.compute(dataBytes, 12) else cmac.compute(dataBytes)).toHexUpper()
        } else {
            require(keyBytes.size == 16 || keyBytes.size == 24) { "3DES key must be 16 or 24 bytes" }
            Cmac(Tdes(keyBytes)).compute(dataBytes).toHexUpper()
        }
    }

    private fun ByteArray.toHex(): String = toHexLower()
}

@Composable
fun CMACScreen(onBack: () -> Unit) {
    val body: @Composable () -> Unit = {
                CMACGenerationCard()
            
    }
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) {
        chrome.Screen(ToolScreenSpec(title = "CMAC Calculator", onBack = onBack, log = ToolLog(CMACLogManager.logEntries, onClear = { CMACLogManager.clearLogs() })), content = body)
        return
    }
    Scaffold(
        topBar = { AppBarWithBack(title = "CMAC Calculator", onBackClick = onBack) },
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
                        onClearClick = { CMACLogManager.clearLogs() },
                        logEntries = CMACLogManager.logEntries
                    )
                }
            }
        }
    }
}

@Composable
private fun CMACGenerationCard() {
    // --- State Management ---
    val encryptionTypes = remember { listOf("3DES", "AES") }
    var selectedEncryptionType by rememberToolChoice("algorithm", encryptionTypes)

    val inputTypes = remember { listOf("ASCII", "Hexadecimal") }
    var keyInputType by rememberToolChoice("keyInput", inputTypes)
    var dataInputType by rememberToolChoice("dataInput", inputTypes)

    var cmacKey by rememberToolField("key")
    var data by rememberToolField("data")
    var isAesCmac96 by rememberToolFlag("aes96")

    var isLoading by remember { mutableStateOf(false) }

    // --- Validation ---
    val keyValidation = CMACValidationUtils.validateKey(cmacKey, "CMAC Key", keyInputType, selectedEncryptionType)
    val dataValidation = CMACValidationUtils.validateData(data, "Data", dataInputType)

    val isFormValid = remember(cmacKey, data, keyValidation, dataValidation) {
        cmacKey.isNotBlank() && data.isNotBlank() &&
                keyValidation.state != ValidationState.ERROR &&
                dataValidation.state != ValidationState.ERROR
    }

    ModernCryptoCard(
        title = "CMAC Generation",
        subtitle = "Cipher-based Message Authentication Code",
        icon = Icons.Default.Key
    ) {
        ModernDropdownField("Encryption Type", selectedEncryptionType, encryptionTypes) {
            selectedEncryptionType = encryptionTypes[it]
        }
        Spacer(Modifier.height(12.dp))

        ModernDropdownField("Key Input", keyInputType, inputTypes) {
            keyInputType = inputTypes[it]
        }
        Spacer(Modifier.height(12.dp))

        EnhancedTextField(cmacKey, { cmacKey = it }, "CMAC Key", validation = keyValidation)
        Spacer(Modifier.height(12.dp))

        ModernDropdownField("Data Input", dataInputType, inputTypes) {
            dataInputType = inputTypes[it]
        }
        Spacer(Modifier.height(12.dp))

        EnhancedTextField(data, { data = it }, "Data", validation = dataValidation, maxLines = 5)
        Spacer(Modifier.height(12.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.clickable { isAesCmac96 = !isAesCmac96 }
        ) {
            Checkbox(
                checked = isAesCmac96,
                onCheckedChange = { isAesCmac96 = it },
                enabled = selectedEncryptionType == "AES" // Only enable for AES
            )
            Text("AES CMAC 96?", style = MaterialTheme.typography.body1)
        }
        Spacer(Modifier.height(16.dp))

        ModernButton(
            text = "Generate CMAC",
            onClick = {
                isLoading = true
                val inputs = mapOf(
                    "Encryption Type" to selectedEncryptionType,
                    "Key Input" to keyInputType,
                    "CMAC Key" to cmacKey,
                    "Data Input" to dataInputType,
                    "Data" to data,
                    "AES CMAC 96?" to if (selectedEncryptionType == "AES") isAesCmac96.toString() else "N/A"
                )
                GlobalScope.launch {
                    delay(150)
                    try {
                        val result = CMACService.generateCmac(
                            selectedEncryptionType,
                            cmacKey,
                            keyInputType,
                            data,
                            dataInputType,
                            isAesCmac96
                        )
                        CMACLogManager.logOperation("CMAC Generation", inputs, "Generated CMAC: $result", executionTime = 155)
                    } catch (e: Exception) {
                        CMACLogManager.logOperation("CMAC Generation", inputs, error = e.message, executionTime = 155)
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

@Composable
private fun ModernButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, isLoading: Boolean = false, enabled: Boolean = true, icon: ImageVector? = null) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.Button(text, onClick, modifier, isLoading, enabled, icon); return }
    Button(onClick = onClick, modifier = modifier.height(48.dp), enabled = enabled && !isLoading, elevation = ButtonDefaults.elevation(defaultElevation = 2.dp, pressedElevation = 4.dp, disabledElevation = 0.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (isLoading) {
                CircularProgressIndicator(modifier = Modifier.size(20.dp), color = LocalContentColor.current, strokeWidth = 2.dp)
                Spacer(Modifier.width(8.dp))
                Text("Processing...")
            } else {
                icon?.let {
                    Icon(imageVector = it, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                }
                Text(text, fontWeight = FontWeight.Medium)
            }
        }
    }
}
