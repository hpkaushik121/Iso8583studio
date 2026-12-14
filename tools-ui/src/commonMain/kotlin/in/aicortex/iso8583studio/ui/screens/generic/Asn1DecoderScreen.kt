package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountTree
import androidx.compose.material.icons.filled.Search
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationResult
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.Asn1Dump

private val log = ToolLogManager()

/** Dumps any DER or PEM structure as a tree, the way openssl asn1parse does. */
@Composable
fun Asn1DecoderScreen(onBack: () -> Unit) {
    ToolShell(title = "ASN.1 / DER Decoder", onBack = onBack, log = log) { Asn1Card() }
}

@Composable
private fun Asn1Card() {
    var value by remember { mutableStateOf("30 0D 06 09 2A 86 48 86 F7 0D 01 01 01 05 00") }
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("ASN.1 and DER", { showInfo = false }) {
            TkInfoPara("What it decodes", "Any DER-encoded structure: certificates, CSRs, PKCS#1 and PKCS#8 keys, SubjectPublicKeyInfo, signatures, and the ASN.1 wrappers EMV CA public key files and HSM key exports use. Paste PEM (with the -----BEGIN line) or hex.")
            TkInfoPara("The dump", "One line per element: byte offset, depth, header length, content length, the tag name and a preview of the value. OBJECT IDENTIFIERs are named where known, INTEGERs shown in decimal, strings and times as text, everything else as hex.")
            TkInfoPara("Limits", "Multi-byte tags and indefinite lengths (BER) are not supported; DER forbids both.")
        }
    }

    val t = value.trim()
    val valid = when {
        t.isEmpty() -> ValidationResult(ValidationState.EMPTY)
        t.startsWith("-----") -> VALID
        else -> hexValidation(t)
    }

    TkCard("ASN.1 / DER Decoder", "Certificates, keys and any DER structure as a tree", Icons.Default.AccountTree, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkTextField(value, { value = it }, "DER (hex) or PEM", maxLines = 8, validation = valid)
            TkButton("Decode", enabled = valid.state == ValidationState.VALID, icon = Icons.Default.Search, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Input" to (if (t.length > 120) t.take(120) + "…" else t))
                try {
                    result = Asn1Dump.render(Asn1Dump.dump(t))
                    log.log("ASN.1 decode", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("ASN.1 decode", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
