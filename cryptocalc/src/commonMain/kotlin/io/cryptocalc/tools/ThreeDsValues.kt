package io.cryptocalc.tools

import kotlin.io.encoding.Base64
import kotlin.io.encoding.ExperimentalEncodingApi

/**
 * The 3-D Secure authentication values: Visa CAVV and Mastercard SPA AAV,
 * 20 bytes each, carried base64-encoded (28 characters) in the authorization.
 *
 * This decodes the structure; it does not generate values, which needs the
 * issuer's CAVV keys or AAV MAC key inside an ACS.
 *
 * Layouts: the Mastercard SPA AAV layout is from the SecureCode / Identity
 * Check specifications. The Visa CAVV layout is the commonly documented
 * "CAVV version 7" structure; earlier CAVV versions arrange bytes 6 onward
 * differently, so those bytes are shown raw as well as interpreted.
 */
@OptIn(ExperimentalEncodingApi::class)
object ThreeDsValues {

    class Line(val bytes: String, val name: String, val value: String, val meaning: String)

    /** Accepts base64 (28 chars, 20 bytes) or 40 hex digits. */
    fun bytesOf(input: String): ByteArray {
        val s = input.filter { !it.isWhitespace() }
        val hexLike = s.length == 40 && s.all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }
        val b = if (hexLike) EmvBitFields.hexBytes(s) else try { Base64.decode(s) } catch (e: Exception) { throw IllegalArgumentException("Not valid base64 (28 characters for a 20-byte value)") }
        require(b.size == 20) { "A CAVV or AAV is 20 bytes; got ${b.size}" }
        return b
    }

    private fun hex(b: ByteArray, from: Int, to: Int) = b.copyOfRange(from, to).joinToString("") { ((it.toInt() and 0xFF) or 0x100).toString(16).substring(1).uppercase() }
    private fun bcd(b: ByteArray, from: Int, to: Int) = hex(b, from, to)

    private val CAVV_RESULT = mapOf(
        0 to "CAVV could not be verified / attempts (Visa result code 0)", 1 to "CAVV failed validation", 2 to "CAVV passed validation",
        3 to "CAVV passed validation, attempts (issuer ACS not available)", 4 to "CAVV failed validation, attempts", 5 to "Issuer ACS not available, attempts",
        6 to "CAVV not validated, issuer does not participate", 7 to "CAVV failed validation, attempts (Visa)", 8 to "CAVV passed validation, attempts, no ACS",
        9 to "CAVV failed, attempts, no ACS", 10 to "CAVV passed, data-only authentication", 11 to "CAVV failed, data-only",
    )

    /** Visa CAVV, version 7 layout. */
    fun decodeVisaCavv(input: String): List<Line> {
        val b = bytesOf(input)
        val v = b.map { it.toInt() and 0xFF }
        return listOf(
            Line("1", "Authentication results code", v[0].toString(), CAVV_RESULT[v[0]] ?: "Code ${v[0]} (see the Visa CAVV guide)"),
            Line("2", "Second factor authentication code", v[1].toString(), when (v[1]) { 0 -> "No second factor"; 1 -> "Password / static"; 2 -> "Dynamic one-time password / token"; 3 -> "Chip (EMV CAP)"; 4 -> "Biometric"; 5 -> "Out-of-band"; else -> "Code ${v[1]}" }),
            Line("3", "CAVV key indicator", v[2].toString(), "Selects the CAVV key pair (CVK A/B) used by the issuer"),
            Line("4-5", "CAVV output", bcd(b, 3, 5), "The CVV-algorithm output over PAN and ATN digits, BCD, leading digits significant"),
            Line("6-9", "Unpredictable number", bcd(b, 5, 9), "Four-byte BCD value the ACS generated"),
            Line("10-17", "Authentication tracking number (ATN)", bcd(b, 9, 17), "16-digit BCD; the ACS's transaction identifier, also sent as the XID / DS transaction reference"),
            Line("18", "Version and authentication action", hex(b, 17, 18), "High nibble: CAVV version (7); low nibble: authentication action"),
            Line("19-20", "IP address (partial) / reserved", hex(b, 18, 20), "Reserved in most issuances"),
            Line("1-20", "Raw hex", hex(b, 0, 20), "The full 20 bytes"),
        )
    }

    private val AAV_CONTROL = mapOf(0x8C to "Fully authenticated (SPA AAV, HMAC-SHA1)", 0x86 to "Attempted authentication (SPA AAV, HMAC-SHA1)", 0x8E to "Authenticated, SPA 2 AAV (HMAC-SHA256)", 0x8A to "Attempted, SPA 2 AAV")
    private val AAV_METHOD = mapOf(0 to "No authentication", 1 to "Password", 2 to "Secret / shared key", 3 to "PKI", 4 to "Chip (EMV CAP) or biometric", 5 to "Dynamic / out-of-band", 6 to "Risk-based (frictionless)", 7 to "Other")

    /** Mastercard SPA AAV. */
    fun decodeMastercardAav(input: String): List<Line> {
        val b = bytesOf(input)
        val v = b.map { it.toInt() and 0xFF }
        val seq = b.copyOfRange(12, 16).fold(0L) { a, x -> (a shl 8) or (x.toLong() and 0xFF) }
        return listOf(
            Line("1", "Control byte", hex(b, 0, 1), AAV_CONTROL[v[0]] ?: "Control byte 0x${hex(b, 0, 1)} (see the Identity Check specification)"),
            Line("2-9", "Merchant name hash", hex(b, 1, 9), "Leftmost 8 bytes of SHA-1 over the merchant name"),
            Line("10", "ACS identifier", v[9].toString(), "Which ACS of the issuer produced the value"),
            Line("11", "Authentication method", v[10].toString(), AAV_METHOD[v[10]] ?: "Method ${v[10]}"),
            Line("12", "BIN key identifier", v[11].toString(), "Selects the issuer's AAV MAC key"),
            Line("13-16", "Transaction sequence number", seq.toString(), "Binary counter from the ACS (hex ${hex(b, 12, 16)})"),
            Line("17-20", "MAC", hex(b, 16, 20), "Truncated HMAC over bytes 1-16 under the BIN key; verifiable only by the issuer"),
            Line("1-20", "Raw hex", hex(b, 0, 20), "The full 20 bytes"),
        )
    }

    /** Guesses the scheme from the control byte: 0x8x with the Mastercard pattern, else Visa. */
    fun looksLikeMastercard(input: String): Boolean = (bytesOf(input)[0].toInt() and 0xF0) == 0x80
}
