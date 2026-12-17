package `in`.aicortex.iso8583studio.ui.screens.payments.cardValidation

import `in`.aicortex.iso8583studio.samples.rememberToolChoice
import `in`.aicortex.iso8583studio.samples.rememberToolField
import `in`.aicortex.iso8583studio.samples.rememberToolTab

import `in`.aicortex.iso8583studio.ui.chrome.toolScroll

import `in`.aicortex.iso8583studio.ui.chrome.ToolTab

import `in`.aicortex.iso8583studio.ui.chrome.ToolScreenSpec

import `in`.aicortex.iso8583studio.ui.chrome.ToolLog

import `in`.aicortex.iso8583studio.ui.chrome.LocalToolChrome

import io.cryptocalc.card.CardVerification

import ai.cortex.core.hexToBytes

import `in`.aicortex.iso8583studio.platform.nowLogTimestamp

import `in`.aicortex.iso8583studio.analytics.Analytics
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalAnimationApi
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.with
import `in`.aicortex.iso8583studio.ui.screens.components.PersistentTabContent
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
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.logging.LogEntry
import `in`.aicortex.iso8583studio.logging.LogType
import `in`.aicortex.iso8583studio.ui.screens.components.AppBarWithBack
import `in`.aicortex.iso8583studio.ui.screens.components.Panel
import `in`.aicortex.iso8583studio.ui.screens.components.LogPanelWithAutoScroll
import kotlin.random.Random



private object CvvValidationUtils {
    fun validateHex(value: String, friendlyName: String, expectedLength: Int? = null): ValidationResult {
        if (value.isEmpty()) return ValidationResult(ValidationState.EMPTY, "$friendlyName cannot be empty.")
        if (value.any { it !in '0'..'9' && it !in 'a'..'f' && it !in 'A'..'F' }) {
            return ValidationResult(ValidationState.ERROR, "Only hex characters (0-9, A-F) allowed.")
        }
        if (value.length % 2 != 0) {
            return ValidationResult(ValidationState.ERROR, "Hex string must have an even number of characters.")
        }
        expectedLength?.let {
            if (value.length != it) return ValidationResult(ValidationState.ERROR, "$friendlyName must be exactly $it hex characters.")
        }
        return ValidationResult(ValidationState.VALID)
    }
}

// --- CVV SCREEN ---

private enum class CvvTabs(val title: String, val icon: ImageVector) {
    GENERATE("Generate", Icons.Default.Add),
    VALIDATE("Validate", Icons.Default.Check)
}

private object CvvLogManager {
    private val _logEntries = mutableStateListOf<LogEntry>()
    val logEntries: SnapshotStateList<LogEntry> get() = _logEntries

    fun clearLogs() {
        _logEntries.clear()
        addLog(LogEntry(nowLogTimestamp(), LogType.INFO, "Log history cleared", ""))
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
                val displayValue = if (key.contains("Key", ignoreCase = true)) "${value.take(16)}..." else value
                append("  $key: $displayValue\n")
            }
            result?.let { append("\nResult:\n  $it") }
            error?.let { append("\nError:\n  Message: $it") }
            if (executionTime > 0) append("\n\nExecution time: ${executionTime}ms")
        }

        val (logType, message) = if (result != null) (LogType.TRANSACTION to "$operation Result") else (LogType.ERROR to "$operation Failed")
        addLog(LogEntry(timestamp, logType, message, details))
    }
}

private object CvvCryptoService {
    /**
     * CVV/CVC1 (and CVV2/iCVV, which only change the service code) under the CVK A‖B; dCVV uses the
     * ATC in place of the service code and treats the key field as the card's unique key.
     */
    fun generateCvv(cvk: String, pan: String, expiry: String, serviceCode: String, atc: String, type: String): String {
        val key = cvk.hexToBytes()
        return when (type) {
            "dCVV" -> CardVerification.dcvv(key, pan, expiry, atc, keyIsIssuerMaster = false)
            "iCVV" -> CardVerification.cvv(key, pan, expiry, serviceCode, CardVerification.CvvKind.ICVV)
            "CVV2/CVC2" -> CardVerification.cvv(key, pan, expiry, serviceCode, CardVerification.CvvKind.CVV2)
            else -> CardVerification.cvv(key, pan, expiry, serviceCode, CardVerification.CvvKind.CVV)
        }
    }

    fun validateCvv(cvk: String, pan: String, expiry: String, serviceCode: String, atc: String, type: String, value: String): Boolean =
        generateCvv(cvk, pan, expiry, serviceCode, atc, type) == value.trim()
}


@Composable
fun CvvCalculatorScreen( onBack: () -> Unit) {
    val tabList = CvvTabs.values().toList()
    var selectedTabIndex by rememberToolTab(tabList.size)
    val selectedTab = tabList[selectedTabIndex]

    val body: @Composable () -> Unit = {
                    PersistentTabContent(
                        selectedTab = selectedTab,
                        tabs = tabList
                    ) { tab ->
                        when (tab) {
                            CvvTabs.GENERATE -> CvvGeneratorTab(isValidation = false)
                            CvvTabs.VALIDATE -> CvvGeneratorTab(isValidation = true)
                        }
                    }
                
    }
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) {
        chrome.Screen(ToolScreenSpec(title = "Card Validation Values (CVV)", onBack = onBack, tabs = tabList.map { ToolTab(it.title, it.icon) }, selectedTab = selectedTabIndex, onTabSelected = { selectedTabIndex = it }, log = ToolLog(CvvLogManager.logEntries, onClear = { CvvLogManager.clearLogs() })), content = body)
        return
    }
    Scaffold(
        topBar = { AppBarWithBack(title = "Card Validation Values (CVV)", onBackClick = onBack) },
        backgroundColor = MaterialTheme.colors.background
    ) { paddingValues ->
        Column(modifier = Modifier.fillMaxSize().padding(paddingValues)) {
            TabRow(
                selectedTabIndex = selectedTabIndex,
                backgroundColor = MaterialTheme.colors.surface,
                contentColor = MaterialTheme.colors.primary,
                indicator = { tabPositions -> TabRowDefaults.Indicator(modifier = Modifier.customTabIndicatorOffset(tabPositions[selectedTabIndex]), height = 3.dp, color = MaterialTheme.colors.primary) }
            ) {
                tabList.forEachIndexed { index, tab ->
                    Tab(
                        selected = selectedTabIndex == index,
                        onClick = { selectedTabIndex = index },
                        text = {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                                Icon(imageVector = tab.icon, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(tab.title, fontWeight = if (selectedTabIndex == index) FontWeight.Bold else FontWeight.Normal)
                            }
                        }
                    )
                }
            }
            Row(modifier = Modifier.fillMaxSize().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
            body()
        }
                Column(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    Panel {
                        LogPanelWithAutoScroll(
                            onClearClick = { CvvLogManager.clearLogs() },
                            logEntries = CvvLogManager.logEntries
                        )
                    }
                }
            }
        }
    }
}

// --- Reusable Tab for Generate & Validate ---
@Composable
private fun CvvGeneratorTab(isValidation: Boolean) {
    val verificationTypes = remember { listOf("CVV/CVC", "iCVV", "CVV2/CVC2", "dCVV") }

    // Share keys: the validate tab repeats the generate tab's under "v." (see ToolSamples).
    val p = if (isValidation) "v." else ""
    var cvkAB by rememberToolField("${p}cvk")
    var pan by rememberToolField("${p}pan")
    var expDate by rememberToolField("${p}expDate")
    var serviceCode by rememberToolField("${p}serviceCode")
    var atc by rememberToolField("${p}atc")
    var verificationValue by if (isValidation) rememberToolField("v.value") else remember { mutableStateOf("") } // Only used in validation tab
    var selectedVerificationType by rememberToolChoice("${p}type", verificationTypes)

    val isFormValid = listOf(cvkAB, pan, expDate).all { it.isNotBlank() } &&
            (selectedVerificationType == "dCVV" || serviceCode.isNotBlank()) &&
            (selectedVerificationType != "dCVV" || atc.isNotBlank()) &&
            (if (isValidation) verificationValue.isNotBlank() else true)

    ModernCryptoCard(
        title = if (isValidation) "Validate CVV" else "Generate CVV",
        subtitle = "Generate or validate a card verification value",
        icon = if (isValidation) Icons.Default.VerifiedUser else Icons.Default.CreditCard
    ) {
        Column(modifier = Modifier.toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            EnhancedTextField(value = cvkAB, onValueChange = { cvkAB = it.uppercase() }, label = if (selectedVerificationType == "dCVV") "Card unique key (32 Hex)" else "CVK A/B (32 Hex)", validation = CvvValidationUtils.validateHex(cvkAB, "CVK A/B", 32))
            EnhancedTextField(value = pan, onValueChange = { pan = it }, label = "PAN", validation = ValidationResult(ValidationState.VALID))
            EnhancedTextField(value = expDate, onValueChange = { expDate = it }, label = "Expiration Date (YYMM)", validation = ValidationResult(ValidationState.VALID))
            EnhancedTextField(value = serviceCode, onValueChange = { serviceCode = it }, label = "Service Code", validation = ValidationResult(ValidationState.VALID))
            if (selectedVerificationType == "dCVV") {
                EnhancedTextField(value = atc, onValueChange = { atc = it }, label = "ATC (Hex)", validation = CvvValidationUtils.validateHex(atc, "ATC", 4))
            }
            ModernDropdownField("Verification Value Type", selectedVerificationType, verificationTypes, { selectedVerificationType = verificationTypes[it] })

            if (isValidation) {
                EnhancedTextField(value = verificationValue, onValueChange = { verificationValue = it }, label = "Verification Value", validation = ValidationResult(ValidationState.VALID))
            }

            Spacer(Modifier.height(8.dp))
            ModernButton(
                text = if (isValidation) "Validate" else "Generate",
                onClick = {
                    val inputs = mapOf(
                        "CVK A/B" to cvkAB, "PAN" to pan, "Expiry" to expDate, "Service Code" to serviceCode, "ATC" to atc, "Type" to selectedVerificationType
                    )
                    try {
                        if (isValidation) {
                            val isValid = CvvCryptoService.validateCvv(cvkAB, pan, expDate, serviceCode, atc, selectedVerificationType, verificationValue)
                            val result = if (isValid) "Validation SUCCESSFUL" else "Validation FAILED"
                            CvvLogManager.logOperation("Validate CVV", inputs + ("Verification Value" to verificationValue), result)
                        } else {
                            val result = CvvCryptoService.generateCvv(cvkAB, pan, expDate, serviceCode, atc, selectedVerificationType)
                            CvvLogManager.logOperation("Generate CVV", inputs, "Generated Value: $result")
                        }
                    } catch (e: Exception) {
                        CvvLogManager.logOperation(if (isValidation) "Validate CVV" else "Generate CVV", inputs, "ERROR: ${e.message}")
                    }
                },
                enabled = isFormValid,
                icon = if (isValidation) Icons.Default.Check else Icons.Default.GeneratingTokens,
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}


// --- SHARED UI COMPONENTS (PRIVATE TO THIS FILE) ---

@Composable
private fun EnhancedTextField(value: String, onValueChange: (String) -> Unit, label: String, modifier: Modifier = Modifier, maxLines: Int = 1, validation: ValidationResult? = null) {
    val chrome = LocalToolChrome.current
    if (!chrome.isDesktop) { chrome.TextField(value, onValueChange, label, modifier, maxLines, validation, ""); return }
    Column(modifier = modifier) {
        FixedOutlinedTextField(
            value = value, onValueChange = onValueChange, label = { Text(label) }, modifier = Modifier.fillMaxWidth(), maxLines = maxLines,
            isError = validation?.state == ValidationState.ERROR,
        )
        if (validation?.message?.isNotEmpty() == true) {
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
                    Text(text = subtitle, style = MaterialTheme.typography.caption, color = MaterialTheme.colors.onSurface.copy(alpha = 0.7f))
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
        AnimatedContent(targetState = isLoading, transitionSpec = { fadeIn() with fadeOut() }, label = "CvvButtonAnimation") { loading ->
            if (loading) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
                    CircularProgressIndicator(modifier = Modifier.size(20.dp), color = LocalContentColor.current, strokeWidth = 2.dp)
                    Spacer(Modifier.width(8.dp))
                    Text("Processing...")
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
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

private fun Modifier.customTabIndicatorOffset(currentTabPosition: TabPosition): Modifier = composed {
    val indicatorWidth = 40.dp
    val currentTabWidth = currentTabPosition.width
    val indicatorOffset = currentTabPosition.left + (currentTabWidth - indicatorWidth) / 2
    fillMaxWidth().wrapContentSize(Alignment.BottomStart).offset(x = indicatorOffset).width(indicatorWidth)
}
