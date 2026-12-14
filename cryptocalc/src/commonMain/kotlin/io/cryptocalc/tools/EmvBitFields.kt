package io.cryptocalc.tools

/**
 * Bit-field EMV tags decoded bit by bit: TVR, TSI, AIP, terminal capabilities,
 * additional terminal capabilities, CVM results, CVM list, AUC, and the Visa
 * contactless TTQ, CTQ and form factor indicator.
 *
 * Tables follow EMV 4.3 Book 3 Annex C and Book 4 Annex A; the contactless ones
 * follow EMV Contactless Book C-3 (Visa) and C-2 (Mastercard) where noted.
 * Bits are numbered b8 (most significant) to b1, as the books number them.
 */
object EmvBitFields {

    /** One decodable tag. */
    class Field(val tag: String, val name: String, val length: Int, val bytes: List<List<String?>>)

    /** A decoded line: byte index (1-based), bit (8..1), meaning, whether set. */
    class Line(val byte: Int, val bit: Int, val meaning: String, val set: Boolean)

    private fun b(vararg bits: String?): List<String?> = bits.toList() // b8 .. b1

    val TVR = Field("95", "Terminal Verification Results", 5, listOf(
        b("Offline data authentication was not performed", "SDA failed", "ICC data missing", "Card appears on terminal exception file", "DDA failed", "CDA failed", "SDA selected (EMV 4.2; RFU in 4.3)", null),
        b("ICC and terminal have different application versions", "Expired application", "Application not yet effective", "Requested service not allowed for card product", "New card", null, null, null),
        b("Cardholder verification was not successful", "Unrecognised CVM", "PIN Try Limit exceeded", "PIN entry required and PIN pad not present or not working", "PIN entry required, PIN pad present, but PIN was not entered", "Online PIN entered", null, null),
        b("Transaction exceeds floor limit", "Lower consecutive offline limit exceeded", "Upper consecutive offline limit exceeded", "Transaction selected randomly for online processing", "Merchant forced transaction online", null, null, null),
        b("Default TDOL used", "Issuer authentication failed", "Script processing failed before final GENERATE AC", "Script processing failed after final GENERATE AC", "Relay resistance threshold exceeded (Kernel 2)", "Relay resistance time limits exceeded (Kernel 2)", "Relay resistance protocol performed, b2 (Kernel 2)", "Relay resistance protocol performed, b1 (Kernel 2)"),
    ))

    val TSI = Field("9B", "Transaction Status Information", 2, listOf(
        b("Offline data authentication was performed", "Cardholder verification was performed", "Card risk management was performed", "Issuer authentication was performed", "Terminal risk management was performed", "Script processing was performed", null, null),
        b(null, null, null, null, null, null, null, null),
    ))

    val AIP = Field("82", "Application Interchange Profile", 2, listOf(
        b("XDA supported (EMV 4.4)", "SDA supported", "DDA supported", "Cardholder verification is supported", "Terminal risk management is to be performed", "Issuer authentication is supported", "On-device cardholder verification is supported (contactless)", "CDA supported"),
        b("EMV mode is supported (Mastercard contactless)", null, null, null, null, null, null, "Relay resistance protocol is supported (Kernel 2)"),
    ))

    val TERMINAL_CAPABILITIES = Field("9F33", "Terminal Capabilities", 3, listOf(
        b("Manual key entry", "Magnetic stripe", "IC with contacts", null, null, null, null, null),
        b("Plaintext PIN for ICC verification", "Enciphered PIN for online verification", "Signature (paper)", "Enciphered PIN for offline verification", "No CVM required", null, null, null),
        b("SDA", "DDA", "Card capture", null, "CDA", null, null, null),
    ))

    val ADDITIONAL_TERMINAL_CAPABILITIES = Field("9F40", "Additional Terminal Capabilities", 5, listOf(
        b("Cash", "Goods", "Services", "Cashback", "Inquiry", "Transfer", "Payment", "Administrative"),
        b("Cash deposit", null, null, null, null, null, null, null),
        b("Numeric keys", "Alphabetic and special characters keys", "Command keys", "Function keys", null, null, null, null),
        b("Print, attendant", "Print, cardholder", "Display, attendant", "Display, cardholder", null, null, "Code table 10", "Code table 9"),
        b("Code table 8", "Code table 7", "Code table 6", "Code table 5", "Code table 4", "Code table 3", "Code table 2", "Code table 1"),
    ))

    val AUC = Field("9F07", "Application Usage Control", 2, listOf(
        b("Valid for domestic cash transactions", "Valid for international cash transactions", "Valid for domestic goods", "Valid for international goods", "Valid for domestic services", "Valid for international services", "Valid at ATMs", "Valid at terminals other than ATMs"),
        b("Domestic cashback allowed", "International cashback allowed", null, null, null, null, null, null),
    ))

    /** Visa, EMV Contactless Book C-3. */
    val TTQ = Field("9F66", "Terminal Transaction Qualifiers (Visa)", 4, listOf(
        b("Mag-stripe mode supported", null, "EMV mode supported", "EMV contact chip supported", "Offline-only reader", "Online PIN supported", "Signature supported", "Offline data authentication for online authorizations supported"),
        b("Online cryptogram required", "CVM required", "(Contact chip) offline PIN supported", null, null, null, null, null),
        b("Issuer update processing supported", "Consumer device CVM supported", null, null, null, null, null, null),
        b(null, null, null, null, null, null, null, null),
    ))

    /** Visa, EMV Contactless Book C-3. */
    val CTQ = Field("9F6C", "Card Transaction Qualifiers (Visa)", 2, listOf(
        b("Online PIN required", "Signature required", "Go online if offline data authentication fails and reader is online capable", "Switch interface if offline data authentication fails and reader supports contact chip", "Go online if application expired", "Switch interface for cash transactions", "Switch interface for cashback transactions", null),
        b("Consumer device CVM performed", "Card supports issuer update processing at the POS", null, null, null, null, null, null),
    ))

    val ALL = listOf(TVR, TSI, AIP, TERMINAL_CAPABILITIES, ADDITIONAL_TERMINAL_CAPABILITIES, AUC, TTQ, CTQ)

    /** The tags with their own decoder here, plus the two coded (non-bit) ones. */
    val SUPPORTED_TAGS: List<Pair<String, String>> = ALL.map { it.tag to it.name } + listOf("9F34" to "CVM Results", "8E" to "CVM List")

    fun byTag(tag: String): Field? = ALL.firstOrNull { it.tag.equals(tag, ignoreCase = true) }

    /** Decodes a bit field: every bit, set or not, with RFU for unnamed ones. */
    fun decode(field: Field, hex: String): List<Line> {
        val bytes = hexBytes(hex)
        require(bytes.size == field.length) { "${field.name} (tag ${field.tag}) is ${field.length} bytes; got ${bytes.size}" }
        val out = ArrayList<Line>()
        for (i in 0 until field.length) {
            val v = bytes[i].toInt() and 0xFF
            for (bit in 8 downTo 1) {
                val set = (v shr (bit - 1)) and 1 == 1
                out.add(Line(i + 1, bit, field.bytes[i][8 - bit] ?: "RFU", set))
            }
        }
        return out
    }

    // ---- CVM (Book 3 Annex C3) ----

    private val CVM_CODES = mapOf(
        0x00 to "Fail CVM processing", 0x01 to "Plaintext PIN verification performed by ICC", 0x02 to "Enciphered PIN verified online",
        0x03 to "Plaintext PIN verification performed by ICC and signature (paper)", 0x04 to "Enciphered PIN verification performed by ICC",
        0x05 to "Enciphered PIN verification performed by ICC and signature (paper)", 0x1E to "Signature (paper)", 0x1F to "No CVM required",
        0x3F to "No CVM performed",
    )
    private val CVM_CONDITIONS = mapOf(
        0x00 to "Always", 0x01 to "If unattended cash", 0x02 to "If not unattended cash and not manual cash and not purchase with cashback",
        0x03 to "If terminal supports the CVM", 0x04 to "If manual cash", 0x05 to "If purchase with cashback",
        0x06 to "If transaction is in the application currency and is under X value", 0x07 to "If transaction is in the application currency and is over X value",
        0x08 to "If transaction is in the application currency and is under Y value", 0x09 to "If transaction is in the application currency and is over Y value",
    )

    fun cvmCode(b: Int): String {
        val code = b and 0x3F
        val name = CVM_CODES[code] ?: if (code in 0x20..0x2F) "Issuer-proprietary CVM 0x${code.toString(16).uppercase()}" else "RFU 0x${code.toString(16).uppercase()}"
        val fail = if (b and 0x40 != 0) "apply succeeding CV rule if this one fails" else "fail cardholder verification if this one fails"
        return "$name ($fail)"
    }

    fun cvmCondition(b: Int): String = CVM_CONDITIONS[b] ?: if (b in 0x80..0xFF) "Payment-system proprietary condition 0x${b.toString(16).uppercase()}" else "RFU 0x${b.toString(16).uppercase()}"

    /** Tag 9F34: CVM performed, condition, result. */
    fun decodeCvmResults(hex: String): List<Pair<String, String>> {
        val b = hexBytes(hex); require(b.size == 3) { "CVM Results (9F34) is 3 bytes" }
        val result = when (b[2].toInt() and 0xFF) { 0 -> "Unknown (00)"; 1 -> "Failed (01)"; 2 -> "Successful (02)"; else -> "RFU (${b[2].hex()})" }
        return listOf("CVM performed" to cvmCode(b[0].toInt() and 0xFF), "CVM condition" to cvmCondition(b[1].toInt() and 0xFF), "Result" to result)
    }

    /** Tag 8E: amount X, amount Y, then two-byte rules. */
    fun decodeCvmList(hex: String): List<Pair<String, String>> {
        val b = hexBytes(hex); require(b.size >= 8 && (b.size - 8) % 2 == 0) { "CVM List (8E) is 8 bytes of amounts plus 2-byte rules" }
        val x = b.copyOfRange(0, 4).fold(0L) { a, v -> (a shl 8) or (v.toLong() and 0xFF) }
        val y = b.copyOfRange(4, 8).fold(0L) { a, v -> (a shl 8) or (v.toLong() and 0xFF) }
        val out = arrayListOf("Amount X" to "$x (binary, in the application currency's minor units)", "Amount Y" to "$y")
        var i = 8; var n = 1
        while (i + 1 < b.size) {
            out.add("Rule $n" to "${cvmCode(b[i].toInt() and 0xFF)}; condition: ${cvmCondition(b[i + 1].toInt() and 0xFF)}")
            i += 2; n++
        }
        return out
    }

    private fun Byte.hex() = ((toInt() and 0xFF) or 0x100).toString(16).substring(1).uppercase()

    internal fun hexBytes(hex: String): ByteArray {
        val h = hex.filter { !it.isWhitespace() }
        require(h.length % 2 == 0 && h.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) { "Enter hex with an even number of digits" }
        return ByteArray(h.length / 2) { h.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
    }
}
