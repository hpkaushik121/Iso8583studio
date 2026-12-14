package `in`.aicortex.iso8583studio.ui.screens.generic

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Calculate
import androidx.compose.material.icons.filled.Functions
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import ai.cortex.core.ValidationState
import `in`.aicortex.iso8583studio.ui.chrome.toolScroll
import io.cryptocalc.tools.BitOps

private val log = ToolLogManager()

/** AND, OR, XOR, NOT, shifts and rotates on hex strings of any length. */
@Composable
fun BitwiseCalculatorScreen(onBack: () -> Unit) {
    ToolShell(title = "Bitwise Calculator", onBack = onBack, log = log) { BitwiseCard() }
}

@Composable
private fun BitwiseCard() {
    val ops = remember { BitOps.OPERATIONS }
    var op by remember { mutableStateOf(ops[2]) }
    var a by remember { mutableStateOf("0123456789ABCDEF") }
    var b by remember { mutableStateOf("FFFFFFFF00000000") }
    var count by remember { mutableStateOf("1") }
    var result by remember { mutableStateOf("") }
    var showInfo by remember { mutableStateOf(false) }

    if (showInfo) {
        TkInfoDialog("Bitwise operations", { showInfo = false }) {
            TkInfoPara("Where they appear", "Key variants are an XOR of a key with a variant constant; LMK variants, DUKPT key masks (C0C0C0C000000000…), parity adjustment and the PIN block itself (PIN field XOR PAN field) are all bitwise work on hex strings.")
            TkInfoPara("Width", "Operands keep their width: a shorter operand is zero-extended on the left, shifts drop bits off the end, rotates wrap. Results are shown in hex and binary with the bit count.")
        }
    }

    val binary = op in listOf("AND", "OR", "XOR")
    val shifty = op.contains("shift") || op.contains("rotate")
    val av = hexValidation(a, evenLength = false); val bv = if (binary) hexValidation(b, evenLength = false) else VALID
    val cv = if (shifty) digitsValidation(count, 1, 4) else VALID
    val ok = av.state == ValidationState.VALID && bv.state == ValidationState.VALID && cv.state == ValidationState.VALID

    TkCard("Bitwise Calculator", "AND, OR, XOR, NOT, shift and rotate on hex", Icons.Default.Functions, { showInfo = true }) {
        Column(modifier = Modifier.fillMaxSize().toolScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            TkTextField(a, { a = it }, "Operand A (hex)", validation = av)
            TkDropdown("Operation", op, ops) { op = ops[it] }
            if (binary) TkTextField(b, { b = it }, "Operand B (hex)", validation = bv)
            if (shifty) TkTextField(count, { count = it }, "Bits", validation = cv)
            TkButton("Calculate", enabled = ok, icon = Icons.Default.Calculate, modifier = Modifier.fillMaxWidth(), onClick = {
                val inputs = mapOf("Operation" to op, "A" to a, "B" to (if (binary) b else "-"), "Bits" to (if (shifty) count else "-"))
                try {
                    val r = BitOps.apply(op, a, b, if (shifty) count.toInt() else 0)
                    result = "Hex:    ${BitOps.hex(r)}\nBinary: ${BitOps.binary(r)}\nBits set: ${BitOps.popCount(r)} of ${r.size * 8}"
                    log.log("Bitwise $op", inputs, result = result)
                } catch (e: Exception) { result = ""; log.log("Bitwise $op", inputs, error = e.message) }
            })
            TkResult(result)
        }
    }
}
