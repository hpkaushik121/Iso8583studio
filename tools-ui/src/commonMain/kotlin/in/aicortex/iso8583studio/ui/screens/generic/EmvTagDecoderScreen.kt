package `in`.aicortex.iso8583studio.ui.screens.generic

import `in`.aicortex.iso8583studio.samples.BindToolFields
import `in`.aicortex.iso8583studio.samples.LocalToolInputs

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DataObject
import androidx.compose.material.icons.filled.Search
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.EmvBitFields

private val log = ToolLogManager()

private val SAMPLES = mapOf("95" to "8000048000", "9B" to "E800", "82" to "3900", "9F33" to "E0F8C8", "9F40" to "F000F0A001", "9F07" to "FF00", "9F66" to "36C04000", "9F6C" to "3600", "9F34" to "420302", "8E" to "000003E8000000004203410344035E031F00")

/**
 * Decodes the bit-field EMV tags (TVR, TSI, AIP, terminal capabilities, CVM
 * results and list, AUC, TTQ, CTQ) bit by bit. [presetTag] opens the screen on
 * one tag, which is how the per-tag web pages (tvr-decoder, aip-decoder, ...)
 * share this screen.
 */
@Composable
fun EmvTagDecoderScreen(onBack: () -> Unit, presetTag: String? = null) {
    val title = presetTag?.let { t -> EmvBitFields.SUPPORTED_TAGS.firstOrNull { it.first == t }?.let { "${it.second} Decoder" } } ?: "EMV Tag Decoder"
    ToolShell(title = title, onBack = onBack, log = log) { EmvTagCard(presetTag) }
}

@Composable
private fun EmvTagCard(presetTag: String?) {
    val tags = remember { EmvBitFields.SUPPORTED_TAGS }
    val labels = remember { tags.map { "${it.first}  ${it.second}" } }
    val inputs = LocalToolInputs.current
    var index by remember { mutableStateOf(tags.indexOfFirst { it.first.equals(inputs?.initial("tag"), ignoreCase = true) }.takeIf { it >= 0 } ?: tags.indexOfFirst { it.first == presetTag }.coerceAtLeast(0)) }
    var value by remember { mutableStateOf(inputs?.initial("value") ?: SAMPLES[tags[index].first] ?: "") }
    BindToolFields("tag" to { tags[index].first }, "value" to { value })
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("Bit-field EMV tags", { showInfo = false }) {
            TkInfoPara("Bit fields", "TVR (95), TSI (9B), AIP (82), terminal capabilities (9F33), additional terminal capabilities (9F40) and AUC (9F07) are bit maps: each bit of each byte has a fixed meaning in EMV Book 3 Annex C and Book 4 Annex A. Bits are numbered b8 (most significant) to b1.")
            TkInfoPara("CVM", "The CVM list (8E) is two 4-byte amounts followed by 2-byte rules (method, condition); the CVM results (9F34) are the rule the terminal applied and whether it succeeded.")
            TkInfoPara("Contactless", "TTQ (9F66) and CTQ (9F6C) are Visa's terminal and card transaction qualifiers from EMV Contactless Book C-3. Kernel 2 (Mastercard) bits in the TVR and AIP are marked.")
            TkInfoPara("Unset bits", "Every bit is listed so a missing capability is as visible as a present one; RFU bits that are set are a sign of a misconfigured terminal or a kernel-proprietary meaning.")
        }
    }

    val tag = tags[index].first
    val field = EmvBitFields.byTag(tag)
    val expected = field?.length
    val hv = hexValidation(value).let { v -> if (v.state == ValidationState.VALID && expected != null && value.filter { !it.isWhitespace() }.length != expected * 2) ai.cortex.core.ValidationResult(ValidationState.ERROR, "Tag $tag is $expected bytes (${expected * 2} hex digits)") else v }

    TkCard("EMV Tag Decoder", "TVR, TSI, AIP, capabilities, CVM, TTQ and CTQ, bit by bit", Icons.Default.DataObject, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkDropdown("Tag", labels[index], labels) { i -> index = i; value = SAMPLES[tags[i].first] ?: "" }
            TkTextField(value, { value = it }, "Value (hex)", validation = hv)
            TkButton("Decode", enabled = hv.state == ValidationState.VALID, icon = Icons.Default.Search, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Tag" to tag, "Value" to value)
                try {
                    result = when (tag) {
                        "9F34" -> EmvBitFields.decodeCvmResults(value).joinToString("\n") { "${it.first}: ${it.second}" }
                        "8E" -> EmvBitFields.decodeCvmList(value).joinToString("\n") { "${it.first}: ${it.second}" }
                        else -> {
                            val lines = EmvBitFields.decode(field!!, value)
                            val set = lines.filter { it.set }
                            buildString {
                                append("${field.name} (${field.tag}) = ${value.uppercase()}\n\nSet bits (${set.size}):\n")
                                if (set.isEmpty()) append("  none\n")
                                set.forEach { append("  byte ${it.byte} b${it.bit}: ${it.meaning}\n") }
                                append("\nAll bits:\n")
                                lines.forEach { append("  ${if (it.set) "1" else "0"}  byte ${it.byte} b${it.bit}  ${it.meaning}\n") }
                            }.trimEnd()
                        }
                    }
                    log.log("EMV tag decode", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("EMV tag decode", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
