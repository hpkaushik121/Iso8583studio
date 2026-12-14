package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.SwapHoriz
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.platform.epochMillis
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.DateCodes

private val log = ToolLogManager()

/** Ordinal (Julian) dates YDDD / YYDDD / YYYYDDD and the ISO 8583 date fields, both ways. */
@Composable
fun JulianDateScreen(onBack: () -> Unit) {
    ToolShell(title = "Julian Date Converter", onBack = onBack, log = log) { JulianCard() }
}

@Composable
private fun JulianCard() {
    val modes = listOf("Calendar date to Julian and ISO 8583 forms", "Julian date (YDDD, YYDDD, YYYYDDD) to calendar")
    var mode by remember { mutableStateOf(modes[0]) }
    val today = remember { DateCodes.civilFromEpochMillis(epochMillis()) }
    var value by remember { mutableStateOf(today.toString()) }
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("Julian dates in payments", { showInfo = false }) {
            TkInfoPara("YDDD and YYDDD", "The ordinal date: the last digit (or two) of the year and the day of the year, 001 to 366. Visa and Mastercard clearing files, settlement reports and many host logs carry dates this way; the century and decade are taken from today.")
            TkInfoPara("ISO 8583 forms", "DE 13 and DE 15 are MMDD, DE 14 (expiry) is YYMM, DE 73 and EMV tag 9A are YYMMDD, DE 7 is MMDDhhmmss. The converter shows all of them for the date you give.")
            TkInfoPara("Leap years", "The Gregorian rule: every fourth year, except centuries not divisible by 400. 2024 and 2028 have 366 days; 2100 does not.")
        }
    }

    val isCal = mode == modes[0]
    val valid = when {
        value.isBlank() -> ValidationResult(ValidationState.EMPTY)
        isCal -> if (Regex("""^\d{4}-?\d{2}-?\d{2}$""").matches(value.trim())) VALID else ValidationResult(ValidationState.ERROR, "YYYY-MM-DD or YYYYMMDD")
        else -> if (Regex("""^\d{4}$|^\d{5}$|^\d{7}$""").matches(value.trim())) VALID else ValidationResult(ValidationState.ERROR, "YDDD, YYDDD or YYYYDDD")
    }

    TkCard("Julian Date Converter", "Ordinal dates and the ISO 8583 date fields", Icons.Default.CalendarMonth, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkDropdown("Direction", mode, modes) { i -> mode = modes[i]; value = if (i == 0) today.toString() else "${today.year % 100}${DateCodes.ordinal(today).toString().padStart(3, '0')}" }
            TkTextField(value, { value = it }, if (isCal) "Calendar date" else "Julian date", validation = valid)
            TkButton("Convert", enabled = valid.state == ValidationState.VALID, icon = Icons.Default.SwapHoriz, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Mode" to mode, "Value" to value)
                try {
                    val d = if (isCal) DateCodes.parseCivil(value) else DateCodes.parseOrdinal(value, today)
                    result = DateCodes.forms(d).joinToString("\n") { "${it.first.padEnd(38)} ${it.second}" }
                    log.log("Date conversion", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("Date conversion", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
