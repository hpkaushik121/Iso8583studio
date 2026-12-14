package io.cryptocalc.tools

/**
 * Point-of-sale data fields decoded position by position: ISO 8583 DE 22
 * (POS entry mode, 3 digits), Mastercard IPM DE 22 (point-of-service data,
 * 12 positions, clearing) and Mastercard CIS DE 61 (point-of-service data,
 * 26 positions, authorization).
 *
 * Values follow the ISO 8583:1987 standard and the Mastercard Customer
 * Interface Specification and IPM Clearing Formats as published; a value the
 * table does not know is reported as such rather than guessed.
 */
object PosData {

    class Line(val position: String, val name: String, val value: String, val meaning: String)

    private fun Map<String, String>.at(v: String, fallback: String = "Not in the published table; check the specification") = this[v] ?: fallback

    // ---- ISO 8583 DE 22 ----

    private val ISO_PAN_ENTRY = mapOf(
        "00" to "Unknown / unspecified", "01" to "Manual (key entry)", "02" to "Magnetic stripe read", "03" to "Bar code", "04" to "OCR",
        "05" to "Integrated circuit card (contact chip)", "06" to "Manual key entry (no terminal)", "07" to "Contactless chip (scheme-defined)",
        "79" to "Chip read, CVV unreliable (scheme-defined)", "80" to "Magnetic stripe read, chip fallback (scheme-defined)", "81" to "Electronic commerce (scheme-defined)",
        "90" to "Magnetic stripe read, full track data (scheme-defined)", "91" to "Contactless magnetic stripe (scheme-defined)", "95" to "Contact chip, CVV may be unreliable (scheme-defined)",
    )
    private val ISO_PIN_CAP = mapOf("0" to "Unknown", "1" to "Terminal can accept PINs", "2" to "Terminal cannot accept PINs", "8" to "PIN pad inoperative (scheme-defined)")

    fun decodeIsoDe22(value: String): List<Line> {
        val v = value.filter { !it.isWhitespace() }
        require(v.length in 3..4 && v.all { it.isDigit() }) { "ISO 8583 DE 22 is 3 digits (4 in some dialects with a leading zero)" }
        val s = if (v.length == 4) v.substring(1) else v
        return listOf(
            Line("1-2", "PAN entry mode", s.substring(0, 2), ISO_PAN_ENTRY.at(s.substring(0, 2))),
            Line("3", "PIN entry capability", s.substring(2, 3), ISO_PIN_CAP.at(s.substring(2, 3))),
        )
    }

    // ---- Mastercard IPM DE 22 (12 positions) ----

    private val MC_CARD_INPUT_CAP = mapOf(
        "0" to "Unknown", "1" to "No terminal used (voice / audio response unit)", "2" to "Magnetic stripe reader only", "3" to "Contactless EMV/chip (proximity chip)",
        "4" to "Contactless magnetic stripe (proximity)", "5" to "EMV chip, magnetic stripe reader and key entry", "6" to "Key entry only", "7" to "Magnetic stripe reader and key entry",
        "8" to "EMV chip and magnetic stripe reader", "9" to "EMV chip only", "A" to "PAN auto-entry via server (QR or similar)", "B" to "Magnetic stripe reader and contactless",
    )
    private val MC_AUTH_CAP = mapOf("0" to "No electronic authentication", "1" to "PIN", "2" to "Electronic signature analysis", "3" to "Biometrics", "4" to "Biographic", "5" to "Electronic authentication inoperative", "6" to "Other")
    private val MC_CAPTURE_CAP = mapOf("0" to "No capture capability", "1" to "Card capture capability")
    private val MC_OPER_ENV = mapOf("0" to "No terminal used", "1" to "On card acceptor premises, attended", "2" to "On card acceptor premises, unattended", "3" to "Off card acceptor premises, attended", "4" to "Off card acceptor premises, unattended", "5" to "On cardholder premises, unattended (home PC, phone)")
    private val MC_CH_PRESENT = mapOf("0" to "Cardholder present", "1" to "Cardholder not present, unspecified", "2" to "Not present, mail or facsimile order", "3" to "Not present, telephone or ARU order", "4" to "Not present, standing order / recurring", "5" to "Not present, electronic order")
    private val MC_CARD_PRESENT = mapOf("0" to "Card not present", "1" to "Card present")
    private val MC_INPUT_MODE = mapOf(
        "0" to "Unknown", "1" to "Manual input, no terminal", "2" to "Magnetic stripe reader input", "3" to "Contactless EMV/chip input", "4" to "Contactless magnetic stripe input",
        "5" to "Contact EMV/chip input", "6" to "Key entry by card acceptor", "7" to "Magnetic stripe read, track data unreliable (fallback)", "8" to "Contact EMV chip, fallback to magnetic stripe", "9" to "PAN auto-entry via electronic commerce",
    )
    private val MC_AUTH_METHOD = mapOf("0" to "Not authenticated", "1" to "PIN", "2" to "Electronic signature analysis", "3" to "Biometrics", "4" to "Biographic", "5" to "Manual signature verification", "6" to "Other manual verification (passport, driver licence)", "9" to "Unknown")
    private val MC_AUTH_ENTITY = mapOf("0" to "Not authenticated", "1" to "ICC", "2" to "Card acceptance device (CAD)", "3" to "Authorizing agent (online PIN)", "4" to "Merchant / card acceptor (signature)", "5" to "Other", "9" to "Unknown")
    private val MC_OUT_CAP = mapOf("0" to "Unknown", "1" to "None", "2" to "Magnetic stripe write", "3" to "ICC")
    private val MC_TERM_OUT = mapOf("0" to "Unknown", "1" to "None", "2" to "Printing", "3" to "Display", "4" to "Printing and display")

    private fun pinCapture(v: String): String = when (v) {
        "0" -> "No PIN capture capability"; "1" -> "Device PIN capture capability unknown"
        "4", "5", "6", "7", "8", "9", "A", "B", "C" -> "PIN capture: maximum PIN length ${v.toInt(16)}"
        else -> "Not in the published table; check the specification"
    }

    fun decodeIpmDe22(value: String): List<Line> {
        val v = value.filter { !it.isWhitespace() }.uppercase()
        require(v.length == 12) { "Mastercard IPM DE 22 is 12 positions (subfields 1 to 10)" }
        return listOf(
            Line("1", "SF1 terminal data: card data input capability", v.substring(0, 1), MC_CARD_INPUT_CAP.at(v.substring(0, 1))),
            Line("2", "SF1 terminal data: cardholder authentication capability", v.substring(1, 2), MC_AUTH_CAP.at(v.substring(1, 2))),
            Line("3", "SF1 terminal data: card capture capability", v.substring(2, 3), MC_CAPTURE_CAP.at(v.substring(2, 3))),
            Line("4", "SF2 terminal operating environment", v.substring(3, 4), MC_OPER_ENV.at(v.substring(3, 4))),
            Line("5", "SF3 cardholder present data", v.substring(4, 5), MC_CH_PRESENT.at(v.substring(4, 5))),
            Line("6", "SF4 card present data", v.substring(5, 6), MC_CARD_PRESENT.at(v.substring(5, 6))),
            Line("7", "SF5 card data input mode", v.substring(6, 7), MC_INPUT_MODE.at(v.substring(6, 7))),
            Line("8", "SF6 cardholder authentication method", v.substring(7, 8), MC_AUTH_METHOD.at(v.substring(7, 8))),
            Line("9", "SF7 cardholder authentication entity", v.substring(8, 9), MC_AUTH_ENTITY.at(v.substring(8, 9))),
            Line("10", "SF8 card data output capability", v.substring(9, 10), MC_OUT_CAP.at(v.substring(9, 10))),
            Line("11", "SF9 terminal output capability", v.substring(10, 11), MC_TERM_OUT.at(v.substring(10, 11))),
            Line("12", "SF10 PIN capture capability", v.substring(11, 12), pinCapture(v.substring(11, 12))),
        )
    }

    // ---- Mastercard CIS DE 61 (26 positions) ----

    private val DE61_ATTENDANCE = mapOf("0" to "Attended terminal", "1" to "Unattended terminal (CAT, home device, mobile, PC)", "2" to "No terminal used (voice / ARU)")
    private val DE61_LOCATION = mapOf("0" to "On premises of card acceptor facility", "1" to "Off premises of card acceptor facility (merchant terminal, remote location)", "2" to "Off premises of card acceptor facility (cardholder terminal: home PC, mobile phone, PDA)", "3" to "No terminal used (voice / ARU)", "4" to "On premises of card acceptor facility (cardholder terminal)")
    private val DE61_CH_PRESENCE = MC_CH_PRESENT
    private val DE61_CARD_PRESENCE = mapOf("0" to "Card present", "1" to "Card not present")
    private val DE61_CAPTURE = mapOf("0" to "Terminal / operator has no card capture capability", "1" to "Terminal / operator has card capture capability")
    private val DE61_STATUS = mapOf("0" to "Normal request (original presentment)", "2" to "Reserved for future use", "3" to "Reserved for future use", "4" to "Preauthorized request", "6" to "Final authorization", "8" to "Account status inquiry service (ASI)")
    private val DE61_SECURITY = mapOf("0" to "No security concern", "1" to "Suspected fraud (merchant suspicious: code 10)", "2" to "Identification verified")
    private val DE61_CAT = mapOf("0" to "Not a CAT transaction", "1" to "Authorized Level 1 CAT: automated dispensing machine with PIN", "2" to "Authorized Level 2 CAT: self-service terminal", "3" to "Authorized Level 3 CAT: limited-amount terminal", "4" to "Authorized Level 4 CAT: in-flight commerce", "6" to "Authorized Level 6 CAT: electronic commerce", "7" to "Authorized Level 7 CAT: transponder transaction", "9" to "Authorized Level 9 CAT: mobile POS (MPOS) acceptance device")
    private val DE61_INPUT_CAP = mapOf("0" to "Unknown", "1" to "No terminal used (voice / ARU)", "2" to "Magnetic stripe reader only", "3" to "Contactless EMV/chip", "4" to "Contactless magnetic stripe", "5" to "EMV chip, magnetic stripe reader and key entry", "6" to "Key entry only", "7" to "Magnetic stripe reader and key entry", "8" to "EMV chip and magnetic stripe reader", "9" to "EMV chip only")

    fun decodeCisDe61(value: String): List<Line> {
        val v = value.uppercase()
        require(v.length == 26) { "Mastercard CIS DE 61 is 26 positions (subfields 1 to 14)" }
        val life = v.substring(11, 13)
        return listOf(
            Line("1", "SF1 POS terminal attendance", v.substring(0, 1), DE61_ATTENDANCE.at(v.substring(0, 1))),
            Line("2", "SF2 reserved", v.substring(1, 2), "Reserved (0)"),
            Line("3", "SF3 POS terminal location", v.substring(2, 3), DE61_LOCATION.at(v.substring(2, 3))),
            Line("4", "SF4 POS cardholder presence", v.substring(3, 4), DE61_CH_PRESENCE.at(v.substring(3, 4))),
            Line("5", "SF5 POS card presence", v.substring(4, 5), DE61_CARD_PRESENCE.at(v.substring(4, 5))),
            Line("6", "SF6 POS card capture capabilities", v.substring(5, 6), DE61_CAPTURE.at(v.substring(5, 6))),
            Line("7", "SF7 POS transaction status", v.substring(6, 7), DE61_STATUS.at(v.substring(6, 7))),
            Line("8", "SF8 POS transaction security", v.substring(7, 8), DE61_SECURITY.at(v.substring(7, 8))),
            Line("9", "SF9 reserved", v.substring(8, 9), "Reserved (0)"),
            Line("10", "SF10 cardholder-activated terminal level", v.substring(9, 10), DE61_CAT.at(v.substring(9, 10))),
            Line("11", "SF11 POS card data terminal input capability", v.substring(10, 11), DE61_INPUT_CAP.at(v.substring(10, 11))),
            Line("12-13", "SF12 POS authorization life cycle", life, if (life == "00") "Not applicable" else "Preauthorization valid for $life days"),
            Line("14-16", "SF13 POS country code", v.substring(13, 16), "ISO 3166 numeric country code"),
            Line("17-26", "SF14 POS postal code", v.substring(16, 26).trim(), "Postal code of the terminal location"),
        )
    }
}
