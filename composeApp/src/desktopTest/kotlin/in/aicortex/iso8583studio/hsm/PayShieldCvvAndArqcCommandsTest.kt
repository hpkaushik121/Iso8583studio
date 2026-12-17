package `in`.aicortex.iso8583studio.hsm

import `in`.aicortex.iso8583studio.hsm.payshield10k.HsmLogsListener
import `in`.aicortex.iso8583studio.hsm.payshield10k.PayShield10KCommandProcessor
import `in`.aicortex.iso8583studio.hsm.payshield10k.PayShield10KFeatures
import `in`.aicortex.iso8583studio.hsm.payshield10k.PayShieldStringCommandProcessor
import `in`.aicortex.iso8583studio.hsm.payshield10k.data.AuditEntry
import `in`.aicortex.iso8583studio.hsm.payshield10k.data.LmkPair
import `in`.aicortex.iso8583studio.hsm.payshield10k.data.LmkSet
import `in`.aicortex.iso8583studio.hsm.payshield10k.data.LmkStorage
import io.cryptocalc.hsm.ThalesLmk
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * payShield host commands CW (generate CVV), CY (verify CVV) and KQ (ARQC verification / ARPC
 * generation) on the simulator.
 *
 * The payShield manuals in the repository have no worked examples for these three commands, so
 * the expected values were computed independently in Python (pycryptodome, cross-checked against
 * pyemv for the EMV derivations) rather than taken from Thales. The CVV case `561` is also the
 * widely published Visa CVV test vector (CVK 0123456789ABCDEF / FEDCBA9876543210, PAN
 * 4123456789012345, expiry 8701, service code 101).
 *
 * The simulator encrypts every key under LMK pair index 14 with no variant, so the cryptograms
 * below are the clear keys under 3DES(A1A1A1A1A1A1A1A1 ‖ 0101010101010101) — the value this test
 * loads in that pair — and not cryptograms a real payShield with the Thales test LMK would accept.
 */
class PayShieldCvvAndArqcCommandsTest {

    private val listener = object : HsmLogsListener {
        override fun onAuditLog(auditLog: AuditEntry) {}
        override fun log(auditLog: String) {}
        override fun onFormattedRequest(log: String) {}
        override fun onFormattedResponse(log: String) {}
    }

    private val lmk = LmkSet(identifier = "00", scheme = "VARIANT").also { set ->
        ThalesLmk.TEST_LMK_PAIRS.values.forEachIndexed { i, hex ->
            set.pairs[i] = LmkPair(hex.substring(0, 16).hexToBytes(), hex.substring(16).hexToBytes())
        }
    }

    private val features = PayShield10KFeatures(
        HsmConfig(lmkStorage = LmkStorage(liveLmks = mutableMapOf("00" to lmk))),
        listener
    ).also { it.getSlotManager().allocateLmkSlot("00", lmk, isDefault = true) }

    private val processor = PayShieldStringCommandProcessor(features, listener)

    private fun send(command: String): String = runBlocking { processor.processCommand(command) }

    /** Raw bytes for the binary ('B') fields of KQ, carried as ISO-8859-1 characters. */
    private fun bin(hex: String) = String(hex.hexToBytes(), Charsets.ISO_8859_1)

    private fun String.hexToBytes(): ByteArray = chunked(2).map { it.toInt(16).toByte() }.toByteArray()

    // ── CW / CY ──────────────────────────────────────────────────────────────

    /** CVK A ‖ CVK B = 0123456789ABCDEF ‖ FEDCBA9876543210 under the simulator LMK. */
    private val cvkU = "UBB8BE93478D77FE3B37E4272C9CEB2AE"
    private val cvkPair = "BB8BE93478D77FE3B37E4272C9CEB2AE"   // the same keys as two single-length cryptograms

    @Test
    fun `CW generates the published Visa CVV test vector`() {
        assertEquals("0000CX00561", send("0000CW${cvkU}4123456789012345;8701101"))
    }

    @Test
    fun `CW accepts CVK A and CVK B as two single-length keys and an LMK identifier`() {
        assertEquals("0000CX00636", send("0000CW${cvkPair}4123456789012345;8701000"))
        assertEquals("0000CX00636", send("0000CW${cvkPair}4123456789012345;8701000%00"))
    }

    @Test
    fun `CW handles 16 and 19 digit PANs`() {
        assertEquals("0000CX00699", send("0000CW${cvkU}5413330089010434;2512201"))
        assertEquals("0000CX00757", send("0000CW${cvkU}4999988887777000033;2612101"))
    }

    @Test
    fun `CW accepts a CVK in a key block`() = runBlocking {
        val block = features.buildKeyBlockForKeyType(
            "0123456789ABCDEFFEDCBA9876543210".hexToBytes(), "00", PayShield10KCommandProcessor.LMK_PAIR_CVK, "402"
        )
        assertTrue(block.startsWith("S"), "expected a key block, got $block")
        assertEquals("0000CX00561", processor.processCommand("0000CW${block}4123456789012345;8701101"))
        assertEquals("0000CZ00", processor.processCommand("0000CY${block}5614123456789012345;8701101"))
    }

    @Test
    fun `CY verifies the right CVV and rejects a wrong one with 01`() {
        assertEquals("0000CZ00", send("0000CY${cvkU}5614123456789012345;8701101"))
        assertEquals("0000CZ01", send("0000CY${cvkU}5624123456789012345;8701101"))
        // Right CVV, CVV2 service code: a different value, so it fails.
        assertEquals("0000CZ01", send("0000CY${cvkU}5614123456789012345;8701000"))
        assertEquals("0000CZ00", send("0000CY${cvkPair}6364123456789012345;8701000"))
    }

    @Test
    fun `CW and CY answer 10 for a CVK without odd parity`() {
        // CVK A with its low bit flipped (0023456789ABCDEF), encrypted under the same LMK.
        val badParity = "UE431058F012CA5E3B37E4272C9CEB2AE"
        assertEquals("0000CX10", send("0000CW${badParity}4123456789012345;8701101"))
        assertEquals("0000CZ10", send("0000CY${badParity}5614123456789012345;8701101"))
    }

    @Test
    fun `CW and CY answer 27 for a CVK that is not double length`() {
        val triple = "TBB8BE93478D77FE3B37E4272C9CEB2AEBB8BE93478D77FE3"
        assertEquals("0000CX27", send("0000CW${triple}4123456789012345;8701101"))
        assertEquals("0000CZ27", send("0000CY${triple}5614123456789012345;8701101"))
        assertEquals("0000CX27", send("0000CWZBB8BE93478D77FE34123456789012345;8701101"))
    }

    @Test
    fun `CW and CY answer 15 for malformed input`() {
        assertEquals("0000CX15", send("0000CW${cvkU}41234567890123458701101"))        // no ';'
        assertEquals("0000CX15", send("0000CW${cvkU}4123456789012345;87A1101"))       // expiry not numeric
        assertEquals("0000CX15", send("0000CW${cvkU}4123456789012345;8701"))          // no service code
        assertEquals("0000CX15", send("0000CWUBB8BE93478D77FE3B37E4272C9CEB2"))       // short key
        assertEquals("0000CZ15", send("0000CY${cvkU}5X14123456789012345;8701101"))    // CVV not numeric
    }

    // ── KQ ───────────────────────────────────────────────────────────────────

    /** MK-AC 9E15204313F7318ACB79B90BD986AD29 under the simulator LMK. */
    private val mkAc = "U361DC6FA936969B6DE5FE4123840347F"
    /** Rightmost 16 digits of PAN 4761739001010010 ‖ PSN 01. */
    private val panPsn = bin("6173900101001001")
    private val txnHex = "000000001000000000000000084000000000000840251217003B1234AB5800001C03A4A000"
    private val txn = bin(txnHex)
    private val txnLen = "25"  // 37 bytes; the data holds a ';' byte, so the HSM must go by the length

    private fun kq(mode: String, scheme: String, un: String, arqc: String, arc: String = "", key: String = mkAc, len: String = txnLen) =
        "0000KQ$mode$scheme$key$panPsn${bin("001C")}${bin(un)}$len$txn;${bin(arqc)}$arc"

    @Test
    fun `KQ scheme 0 verifies the ARQC and returns the ARPC`() {
        // UDK = 73DCFEB6F80486EF454A9D6B20DABFD9; ARQC = retail MAC(UDK, data ‖ 00 padding)
        assertEquals("0000KR00", send(kq("0", "0", "1234AB59", "2A3A032E0210ED5D")))
        assertEquals("0000KR00${bin("203BA44EA102F24C")}", send(kq("1", "0", "1234AB59", "2A3A032E0210ED5D", "00")))
    }

    @Test
    fun `KQ scheme 1 uses the Mastercard session key and survives binary delimiter bytes`() {
        // The UN holds '%' (25), ';' (3B) and 0x19 bytes, and the command ends with an LMK identifier.
        val un = "253B1900"
        assertEquals("0000KR00", send(kq("0", "1", un, "C181B85F1C41D38D") + "%00"))
        assertEquals("0000KR00${bin("A998B3B0BDC1B841")}", send(kq("1", "1", un, "C181B85F1C41D38D", "00") + "%00"))
        assertEquals("0000KR00${bin("9EE415E82E20EC7C")}", send(kq("1", "1", un, "C181B85F1C41D38D", "Z3")))
    }

    @Test
    fun `KQ answers 01 when the ARQC does not verify, and mode 2 skips verification`() {
        // Scheme 0 ARQC presented under scheme 1: it does not verify.
        assertEquals("0000KR01", send(kq("0", "1", "1234AB59", "2A3A032E0210ED5D")))
        assertEquals("0000KR01", send(kq("1", "0", "1234AB59", "2A3A032E0210ED5E", "00")))
        // Mode 2 only generates: the same ARQC gives the same ARPC whatever the transaction data says.
        assertEquals("0000KR00${bin("203BA44EA102F24C")}", send(kq("2", "0", "00000000", "2A3A032E0210ED5D", "00")))
    }

    @Test
    fun `KQ rejects a bad mode flag, scheme ID, key parity and data length`() {
        assertEquals("0000KR04", send(kq("3", "0", "1234AB59", "2A3A032E0210ED5D", "00")))
        assertEquals("0000KR05", send(kq("0", "2", "1234AB59", "2A3A032E0210ED5D")))
        // MK-AC with its low bit flipped (9F15…), encrypted under the same LMK.
        assertEquals("0000KR10", send(kq("0", "0", "1234AB59", "2A3A032E0210ED5D", key = "U241B69333FD9BA16DE5FE4123840347F")))
        assertEquals("0000KR80", send(kq("0", "0", "1234AB59", "2A3A032E0210ED5D", len = "FF")))
        assertEquals("0000KR80", send(kq("0", "0", "1234AB59", "2A3A032E0210ED5D", len = "G1")))
        // Declared one byte short, so the byte after the data is not the ';' delimiter.
        assertEquals("0000KR15", send(kq("0", "0", "1234AB59", "2A3A032E0210ED5D", len = "24")))
        assertEquals("0000KR15", send("0000KQ10$mkAc$panPsn"))
    }
}
