package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.PointOfSale
import androidx.compose.material.icons.filled.Search
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.PosData

private val log = ToolLogManager()

private val FIELDS = listOf("ISO 8583 DE 22 (POS entry mode, 3 digits)", "Mastercard IPM DE 22 (point-of-service data, 12 positions)", "Mastercard CIS DE 61 (point-of-service data, 26 positions)")
private val SAMPLES = listOf("051", "810105100201", "10010060000008400000000000")

/** Decodes the point-of-sale data fields position by position. [preset] picks the field (0, 1 or 2). */
@Composable
fun PosDataDecoderScreen(onBack: () -> Unit, preset: Int = 0) {
    val title = when (preset) { 1 -> "Mastercard IPM DE 22 Decoder"; 2 -> "Mastercard DE 61 Decoder"; else -> "POS Entry Mode Decoder" }
    ToolShell(title = title, onBack = onBack, log = log) { PosDataCard(preset) }
}

@Composable
private fun PosDataCard(preset: Int) {
    var index by remember { mutableStateOf(preset.coerceIn(0, 2)) }
    var value by remember { mutableStateOf(SAMPLES[index]) }
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("Point-of-sale data fields", { showInfo = false }) {
            TkInfoPara("ISO 8583 DE 22", "Three digits: how the PAN was read (01 manual, 02 stripe, 05 chip, 07 contactless, 80 fallback, 81 e-commerce in most dialects) and whether the terminal can take a PIN.")
            TkInfoPara("Mastercard IPM DE 22", "The clearing (IPM) point-of-service data element: ten subfields over twelve positions describing the terminal's capabilities and what actually happened in the transaction (input mode, cardholder authentication, outputs, PIN capture).")
            TkInfoPara("Mastercard CIS DE 61", "The authorization (CIS) point-of-service data element: 26 positions covering attendance, location, cardholder and card presence, transaction status (normal, preauthorized, final), security, CAT level, input capability, the preauthorization life cycle, country and postal code.")
            TkInfoPara("Unknown values", "A value the published tables do not list is reported as such rather than guessed; the specification for your release is authoritative.")
        }
    }

    val lengths = listOf(3..4, 12..12, 26..26)
    val v = if (index == 2) value else value.filter { !it.isWhitespace() }
    val valid = when {
        v.isEmpty() -> ValidationResult(ValidationState.EMPTY)
        v.length !in lengths[index] -> ValidationResult(ValidationState.ERROR, "${lengths[index].first}${if (lengths[index].first != lengths[index].last) " to ${lengths[index].last}" else ""} characters")
        else -> VALID
    }

    TkCard("POS Data Decoder", "ISO 8583 DE 22, Mastercard IPM DE 22 and CIS DE 61", Icons.Default.PointOfSale, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkDropdown("Field", FIELDS[index], FIELDS) { i -> index = i; value = SAMPLES[i] }
            TkTextField(value, { value = it }, "Value", validation = valid)
            TkButton("Decode", enabled = valid.state == ValidationState.VALID, icon = Icons.Default.Search, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Field" to FIELDS[index], "Value" to v)
                try {
                    val lines = when (index) { 0 -> PosData.decodeIsoDe22(v); 1 -> PosData.decodeIpmDe22(v); else -> PosData.decodeCisDe61(v) }
                    result = lines.joinToString("\n") { "pos ${it.position.padEnd(5)} ${it.value.padEnd(10)} ${it.name}\n           ${it.meaning}" }
                    log.log("POS data decode", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("POS data decode", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
