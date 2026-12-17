package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.samples.rememberToolChoice
import `in`.aicortex.iso8583studio.samples.rememberToolField
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.ThreeDsValues

private val log = ToolLogManager()

/** Decodes a 3-D Secure CAVV (Visa) or AAV (Mastercard SPA) into its fields. */
@Composable
fun ThreeDsDecoderScreen(onBack: () -> Unit) {
    ToolShell(title = "CAVV / AAV Decoder", onBack = onBack, log = log) { ThreeDsCard() }
}

@Composable
private fun ThreeDsCard() {
    val modes = listOf("Detect from the control byte", "Visa CAVV (version 7 layout)", "Mastercard SPA AAV")
    var mode by rememberToolChoice("format", modes)
    var value by rememberToolField("value", "jI3JBkkaQ1p8CBAAAAAABAAAAAA=")
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("CAVV and AAV", { showInfo = false }) {
            TkInfoPara("What they are", "The 3-D Secure authentication value an ACS returns after cardholder authentication: 20 bytes, carried base64 in the authorization (Visa CAVV in DE 126 / tag, Mastercard AAV in DE 48 SE 43 and the UCAF). The issuer verifies it with its own keys.")
            TkInfoPara("Mastercard SPA AAV", "Control byte, 8-byte SHA-1 of the merchant name, ACS id, authentication method, BIN key id, 4-byte sequence number and a 4-byte truncated HMAC. Layout from the SecureCode and Identity Check specifications.")
            TkInfoPara("Visa CAVV", "Authentication results code, second factor code, key indicator, the CVV-algorithm output, unpredictable number and the 16-digit ATN. The layout shown is the version 7 structure as publicly documented; earlier versions place bytes 6 onward differently, so compare with the Visa CAVV guide for your issuer.")
            TkInfoPara("Generation", "Not offered: it needs the issuer's CAVV keys or AAV MAC key inside the ACS.")
        }
    }

    val v = value.filter { !it.isWhitespace() }
    val valid = when {
        v.isEmpty() -> ValidationResult(ValidationState.EMPTY)
        v.length == 28 || v.length == 40 -> VALID
        else -> ValidationResult(ValidationState.ERROR, "28 base64 characters or 40 hex digits (20 bytes)")
    }

    TkCard("CAVV / AAV Decoder", "3-D Secure authentication values, field by field", Icons.Default.VerifiedUser, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkTextField(value, { value = it }, "CAVV or AAV (base64 or hex)", validation = valid)
            TkDropdown("Format", mode, modes) { mode = modes[it] }
            TkButton("Decode", enabled = valid.state == ValidationState.VALID, icon = Icons.Default.Search, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Value" to v, "Format" to mode)
                try {
                    val mc = when (mode) { modes[1] -> false; modes[2] -> true; else -> ThreeDsValues.looksLikeMastercard(v) }
                    val lines = if (mc) ThreeDsValues.decodeMastercardAav(v) else ThreeDsValues.decodeVisaCavv(v)
                    result = (if (mc) "Mastercard SPA AAV\n" else "Visa CAVV (version 7 layout)\n") + lines.joinToString("\n") { "${it.bytes.padEnd(6)} ${it.name}: ${it.value}\n       ${it.meaning}" }
                    log.log("3-D Secure value decode", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("3-D Secure value decode", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
