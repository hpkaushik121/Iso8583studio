package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.MaterialTheme
import androidx.compose.material.Text
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CreditCard
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.platform.epochMillis
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.DateCodes
import io.cryptocalc.tools.TestCards

private val log = ToolLogManager()

/** Luhn-valid test card numbers by scheme or BIN, with random expiry and CVV. */
@Composable
fun TestCardGeneratorScreen(onBack: () -> Unit) {
    ToolShell(title = "Test Card Number Generator", onBack = onBack, log = log) { TestCardCard() }
}

@Composable
private fun TestCardCard() {
    val schemes = remember { TestCards.SCHEMES }
    var scheme by remember { mutableStateOf(schemes.first()) }
    var length by remember { mutableStateOf(scheme.lengths.first().toString()) }
    var count by remember { mutableStateOf("10") }
    var bin by remember { mutableStateOf("412345") }
    var withExtras by remember { mutableStateOf("PAN, expiry and CVV") }
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("Test card numbers", { showInfo = false }) {
            TkInfoPara("What you get", "Random PANs behind the scheme's real prefix ranges (or your own BIN) with a correct Luhn check digit, plus a random future expiry (YYMM) and CVV. They pass format checks and nothing else: no issuer, no account, no money.")
            TkInfoPara("Lengths", "Visa 16 (also 13 and 19), Mastercard 16, American Express 15 with a 4-digit CVV, Discover, JCB and UnionPay 16 or 19, Diners 14 or 16, Maestro 13 to 19.")
            TkInfoPara("Use", "Seed a host simulator's card file, drive a parser or a terminal UI, or build fixtures. Never put a generated number into a live acquirer.")
        }
    }

    val custom = scheme.prefixes.isEmpty()
    val lenV = digitsValidation(length, 2, 2).let { if (it.state.name == "VALID" && length.toInt() !in 12..19) ai.cortex.core.ValidationResult(ai.cortex.core.ValidationState.ERROR, "12 to 19") else it }
    val cntV = digitsValidation(count, 1, 4)
    val binV = if (custom) digitsValidation(bin, 1, 11) else VALID
    val ok = lenV.state.name == "VALID" && cntV.state.name == "VALID" && binV.state.name == "VALID"

    TkCard("Test Card Number Generator", "Luhn-valid PANs per scheme or BIN, with expiry and CVV", Icons.Default.CreditCard, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkDropdown("Scheme", scheme.name, schemes.map { it.name }) { i -> scheme = schemes[i]; length = scheme.lengths.first().toString() }
            if (custom) TkTextField(bin, { bin = it }, "BIN / prefix (1 to 11 digits)", validation = binV)
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                TkTextField(length, { length = it }, "PAN length (12-19)", modifier = Modifier.weight(1f), validation = lenV)
                TkTextField(count, { count = it }, "How many (1-1000)", modifier = Modifier.weight(1f), validation = cntV)
            }
            TkDropdown("Output", withExtras, listOf("PAN, expiry and CVV", "PAN only")) { i -> withExtras = if (i == 0) "PAN, expiry and CVV" else "PAN only" }
            TkButton("Generate", enabled = ok, icon = Icons.Default.Refresh, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Scheme" to scheme.name, "Length" to length, "Count" to count, "BIN" to (if (custom) bin else "-"))
                try {
                    val today = DateCodes.civilFromEpochMillis(epochMillis())
                    val cards = TestCards.generate(scheme, count.toInt(), length.toInt(), bin, today)
                    result = if (withExtras == "PAN only") cards.joinToString("\n") { it.pan } else "PAN              Expiry  CVV\n" + cards.joinToString("\n") { "${it.pan.padEnd(19)} ${it.expiry}    ${it.cvv}" }
                    log.log("Test card generation", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("Test card generation", inputs, error = e.message) }
            })
            TkResult(result)
            Text("Test values only: Luhn-valid, otherwise random. Not real accounts.", style = MaterialTheme.typography.caption, color = MaterialTheme.colors.onSurface.copy(alpha = 0.6f))
        }
    }
}
