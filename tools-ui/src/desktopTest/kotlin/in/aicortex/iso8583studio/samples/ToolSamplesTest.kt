package `in`.aicortex.iso8583studio.samples

import ai.cortex.core.EMVTagParser
import ai.cortex.core.IsoUtil
import ai.cortex.core.types.CryptogramType
import ai.cortex.core.types.OperationType
import ai.cortex.core.types.PaddingMethods
import `in`.aicortex.iso8583studio.tools.ToolCatalog
import `in`.aicortex.iso8583studio.ui.screens.generic.PinBlockService
import `in`.aicortex.iso8583studio.ui.screens.payments.dukpt.DUKPTAESService
import `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms.CMACService
import `in`.aicortex.iso8583studio.ui.screens.tr31keyblock.Tr31CryptoService
import io.cryptocalc.card.CardVerification
import io.cryptocalc.emv.calculators.acCalculator.AcCalculator
import io.cryptocalc.emv.calculators.acCalculator.AcCalculatorInput
import io.cryptocalc.tools.EmvBitFields
import kotlinx.coroutines.runBlocking
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * The examples the browser tools open with: each one must be shareable, and must give the
 * result that was checked outside the app (openssl, RFC 4493, the X9.143 sample block) when it
 * is run through the engine call its screen makes.
 */
class ToolSamplesTest {
    private fun sample(id: String) = assertNotNull(ToolSamples.forTool(id), "no example for $id")
    private fun hex(s: String) = IsoUtil.hexStringToBytes(s)

    @Test
    fun `every example belongs to a catalogued tool and fits a share link`() {
        ToolSamples.all.forEach { (id, fields) ->
            assertNotNull(ToolCatalog.byId(id), "example for unknown tool $id")
            fields.keys.forEach { assertTrue(ToolShare.isKey(it), "$id: bad key $it") }
            assertTrue(TestPans.offending(fields).isEmpty(), "$id: example PAN outside the test ranges")
            assertEquals(fields, ToolShare.decode(assertNotNull(ToolShare.encode(fields), "$id does not encode")), "$id round trip")
        }
    }

    @Test
    fun `the first ten tools have an example`() {
        listOf("bitmap-calculator", "emv-data-parser", "emv-tag-decoder", "emv-4-1-crypto", "pin-block-calculator", "dukpt-aes", "tr31-key-blocks", "cvv-calculator", "cmac", "tvr-decoder")
            .forEach { sample(it) }
    }

    @Test
    fun `share payload is unpadded base64url of a flat JSON object`() {
        val payload = assertNotNull(ToolShare.encode(mapOf("format" to "ISO-0")))
        assertEquals("eyJmb3JtYXQiOiJJU08tMCJ9", payload)
        assertEquals(mapOf("format" to "ISO-0"), ToolShare.decode(payload))
        // What a page gets from btoa(JSON.stringify(...)) with the URL-safe alphabet, padded or not, spaced or not.
        assertEquals(mapOf("a" to "1", "b" to "x y", "c" to "true"), ToolShare.decode("eyAiYSI6IDEsICJiIjogInggeSIsICJjIjogdHJ1ZSwgImQiOiBudWxsIH0="))
        assertEquals(mapOf("k" to "\"\\/\né"), ToolShare.decode(assertNotNull(ToolShare.encode(mapOf("k" to "\"\\/\né")))))
        assertEquals("https://iso8583.studio/tools/app/cmac#/cmac?s=eyJrZXkiOiIwMCJ9", ToolShare.link("https://iso8583.studio/", "cmac", mapOf("key" to "00")))
        listOf("", "!!!", "bm90IGpzb24", "W10", "eyJhIjp7fX0", "eyJhIjpbMV19", "A".repeat(ToolShare.MAX_PAYLOAD_CHARS + 1)).forEach { assertNull(ToolShare.decode(it), "accepted '$it'") }
        assertNull(ToolShare.encode(emptyMap()))
        // Keys outside the contract's alphabet are dropped, not passed to a screen.
        assertEquals(emptyMap(), ToolShare.decode("eyJiYWQga2V5IjoiMSJ9"))
        assertNull(ToolShare.encode(mapOf("bad key" to "1")))
    }

    @Test
    fun `only test card numbers may be shared`() {
        listOf("", "4111111111111111", "4111 1111 1111 1111", "5555555555554444", "4000-0000-0000-0002", "5105105105105100", "378282246310005", "4761730000000011")
            .forEach { assertTrue(TestPans.isTestPan(it), it) }
        listOf("4539578763621486", "5425233430109903", "43219876543210987", "371111111111114", "4").forEach { assertFalse(TestPans.isTestPan(it), it) }
        assertEquals(listOf("pan", "v.pan"), TestPans.offending(mapOf("pan" to "4539578763621486", "v.pan" to "5425233430109903", "decode.pan" to "4111111111111111", "panSeq" to "99", "data" to "4539578763621486")))
    }

    @Test
    fun `drop-down values match by label, bracketed short name or leading code`() {
        val formats = listOf("Format 0 (ISO-0)", "Format 1 (ISO-1)", "Format 3 (ISO-3)", "Format 4 (ISO-4)", "ANSI X9.8")
        fun pick(value: String) = ToolInputs("t", mapOf("format" to value)).choice("format", formats, formats.first())
        assertEquals("Format 4 (ISO-4)", pick("Format 4 (ISO-4)"))
        assertEquals("Format 1 (ISO-1)", pick("iso-1"))
        assertEquals("Format 3 (ISO-3)", pick("ISO-3"))
        assertEquals("ANSI X9.8", pick("ansi x9.8"))
        assertEquals("Format 0 (ISO-0)", pick("no such format"))
        assertEquals("P0 - PIN Encryption Key", ToolInputs("t", mapOf("u" to "P0")).choice("u", listOf("B0 - BDK Base Derivation Key", "P0 - PIN Encryption Key"), "B0 - BDK Base Derivation Key"))
        assertEquals(1, ToolInputs("t", mapOf("tab" to "1")).index("tab", 2))
        assertEquals(0, ToolInputs("t", mapOf("tab" to "7")).index("tab", 2))
        assertTrue(ToolInputs("t", mapOf("f" to "true")).flag("f", false))
    }

    @Test
    fun `an untouched example is labelled until a field changes`() {
        var pin = "1234"
        var tab = "0"
        val inputs = ToolInputs.open("pin-block-calculator")
        assertTrue(inputs.example)
        inputs.bind("pin") { pin }
        inputs.bind("tab") { tab }
        assertTrue(inputs.showsExample)
        assertEquals(mapOf("pin" to "1234", "tab" to "0"), inputs.snapshot())
        tab = "1"
        assertTrue(inputs.showsExample, "changing tab is not an edit")
        pin = "9999"
        assertFalse(inputs.showsExample)

        // Somebody's shared inputs are not an example, but the fields the link leaves out still come from it.
        val shared = ToolInputs.open("pin-block-calculator", mapOf("pin" to "987654"))
        assertFalse(shared.example)
        assertEquals("987654", shared.initial("pin"))
        assertEquals("4111111111111111", shared.initial("pan"))
        // The site's preset links say they are examples; the marker itself is not a field.
        val preset = ToolInputs.open("pin-block-calculator", PinBlockPresets.all.getValue("iso-4"))
        assertTrue(preset.example)
        assertNull(preset.initial(ToolShare.EXAMPLE_KEY))
        assertEquals("ISO-4", preset.initial("format"))
        // A tool without an example opens empty, or with exactly what a link carries.
        assertFalse(ToolInputs.open("hmac").example)
        assertEquals("00", ToolInputs.open("hmac", mapOf("key" to "00")).initial("key"))
    }

    @Test
    fun `bitmap example sets the documented fields`() {
        val bits = sample("bitmap-calculator").getValue("bitmap").flatMap { c -> (3 downTo 0).map { c.digitToInt(16) shr it and 1 == 1 } }
        assertEquals(listOf(1, 2, 3, 10, 11, 12, 20, 21, 35, 37, 53, 55, 66, 67, 128), bits.indices.filter { bits[it] }.map { it + 1 })
    }

    @Test
    fun `EMV examples decode`() {
        val parsed = EMVTagParser.parseEMVTags(hex(sample("emv-data-parser").getValue("data")))
        assertEquals(emptyList(), parsed.errors)
        assertEquals(listOf("9F26", "9F27", "9F10", "9F37", "9F36", "95", "9A", "9C", "9F02", "5F2A", "82", "9F1A", "9F03", "9F33", "9F34", "84"), parsed.tags.map { it.tag.uppercase() })
        // No card number in the example: neither the PAN tag nor a track 2 equivalent.
        assertTrue(parsed.tags.none { it.tag.uppercase() in setOf("5A", "57") })

        val tvr = sample("tvr-decoder")
        assertEquals(sample("emv-tag-decoder"), tvr)
        val set = EmvBitFields.decode(assertNotNull(EmvBitFields.byTag(tvr.getValue("tag"))), tvr.getValue("value")).filter { it.set }
        assertEquals(listOf(1 to 8, 3 to 3, 4 to 8), set.map { it.byte to it.bit })
        listOf("tsi-decoder", "aip-decoder", "terminal-capabilities-decoder", "ttq-decoder").forEach { id ->
            val s = sample(id)
            assertTrue(EmvBitFields.decode(assertNotNull(EmvBitFields.byTag(s.getValue("tag")), id), s.getValue("value")).any { it.set }, id)
        }
        assertTrue(EmvBitFields.decodeCvmList(sample("cvm-list-decoder").getValue("value")).isNotEmpty())
    }

    @Test
    fun `EMV 4_1 example gives the ARQC openssl gives`() = runBlocking {
        val s = sample("emv-4-1-crypto")
        assertEquals("2", s["tab"])
        val result = AcCalculator().execute(
            AcCalculatorInput(
                sessionKey = hex(s.getValue("ac.sessionKey")), terminalData = hex(s.getValue("ac.terminalData")), iccData = hex(s.getValue("ac.iccData")),
                cryptogramType = CryptogramType.valueOf(s.getValue("ac.type")), paddingMethods = PaddingMethods.valueOf(s.getValue("ac.padding")),
                operation = OperationType.GENERATE, dataIsTlv = false,
            )
        )
        // ISO 9797-1 algorithm 3 over terminal data + ICC data, method 1 padding, checked with openssl des-cbc / des-ecb.
        assertEquals("A5091304C0517CF5", IsoUtil.bytesToHex(assertNotNull(result.ac, result.error)).uppercase())
    }

    @Test
    fun `PIN block example and the per-format presets encode and decode`() {
        val s = sample("pin-block-calculator")
        val pan = s.getValue("pan")
        val pin = s.getValue("pin")
        assertEquals("041225EEEEEEEEEE", PinBlockService.encode(format = "Format 0 (ISO-0)", pan = pan, pin = pin).clearPinBlock)
        assertEquals(pin, PinBlockService.decode(format = "Format 0 (ISO-0)", pan = s.getValue("decode.pan"), pinBlock = s.getValue("decode.pinBlock")).pin)

        assertEquals(setOf("iso-0", "iso-1", "iso-3", "iso-4"), PinBlockPresets.all.keys)
        val formats = listOf("Format 0 (ISO-0)", "Format 1 (ISO-1)", "Format 2 (ISO-2)", "Format 3 (ISO-3)", "Format 4 (ISO-4)")
        PinBlockPresets.all.forEach { (slug, preset) ->
            // A preset is laid over the example, exactly as the browser shell does it.
            val inputs = ToolInputs.open("pin-block-calculator", preset)
            val format = inputs.choice("format", formats, formats.first())
            assertTrue(format.endsWith("(${slug.uppercase()})"), "$slug selects $format")
            val encoded = PinBlockService.encode(format = format, pan = pan, pin = pin, pad = "F", seqNum = "0000")
            assertEquals(pin, PinBlockService.decode(format = format, pan = pan, pinBlock = encoded.clearPinBlock, panBlock = encoded.clearPanBlock.orEmpty()).pin, "$slug round trip")
            val decoded = PinBlockService.decode(format = format, pan = inputs.initial("decode.pan").orEmpty(), pinBlock = inputs.initial("decode.pinBlock").orEmpty(), panBlock = inputs.initial("decode.panBlock").orEmpty())
            assertEquals(pin, decoded.pin, "$slug decode tab")
            println("pin-block preset $slug: ${preset} -> ?s=${ToolShare.encode(preset)}")
        }
    }

    @Test
    fun `DUKPT AES example fills every tab with the keys the tool derives`() {
        val s = sample("dukpt-aes")
        val keys = DUKPTAESService.deriveKeys(s.getValue("bdk"), s.getValue("ksn"), s.getValue("designation"), s.getValue("initialKeyType"), s.getValue("workingKeyType"))
        assertEquals(keys["PIN Encryption Key (PEK)"], s["pin.pek"])
        assertEquals(keys["MAC Key"], s["mac.key"])
        assertEquals(keys["Data Encryption Key (DEK)"], s["data.dek"])
        val encrypted = DUKPTAESService.encryptPinBlock(s.getValue("pin.pek"), s.getValue("pin.pinBlock"))
        assertEquals(s["pin.pinBlock"], DUKPTAESService.decryptPinBlock(s.getValue("pin.pek"), encrypted))
        assertEquals(32, DUKPTAESService.generateMac(s.getValue("mac.key"), s.getValue("mac.data")).length)
        assertTrue(DUKPTAESService.encryptData(s.getValue("data.dek"), s.getValue("data.data"), s.getValue("data.type")).isNotEmpty())
    }

    @Test
    fun `DUKPT AES reproduces the ANSI X9_24-3 test vectors`() {
        val bdk = "FEDCBA9876543210F1F1F1F1F1F1F1F1"
        fun keys(k: String, ksn: String, designation: String = "BDK", working: String = "AES-128") =
            DUKPTAESService.deriveKeys(k, ksn, designation, "AES-128", working)

        val one = keys(bdk, "123456789012345600000001")
        assertEquals("1273671EA26AC29AFA4D1084127652A1", one["Initial Key (IK)"])
        assertEquals("4F21B565BAD9835E112B6465635EAE44", one["Transaction Key"])
        assertEquals("AF8CB133A78F8DC2D1359F18527593FB", one["PIN Encryption Key (PEK)"])
        assertEquals("A2DC23DE6FDE0824A2BC321E08E4B8B7", one["MAC Key"])
        assertEquals("A308E080DD15A1B741F1721BF67DE11C", one["Data Encryption Key (DEK)"])

        val two = keys(bdk, "123456789012345600000002")
        assertEquals("2F34D68DE10F68D38091A73B9E7C437C", two["Transaction Key"])
        assertEquals("D30BDC73EC9714B000BEC66BDB7B6D09", two["PIN Encryption Key (PEK)"])

        // Starting from the initial key gives the same transaction keys.
        assertEquals(one["Transaction Key"], keys("1273671EA26AC29AFA4D1084127652A1", "123456789012345600000001", "IK")["Transaction Key"])

        // A multi-bit counter walks one step per set bit; 3 = 2 then 3.
        val three = keys(bdk, "123456789012345600000003")
        assertEquals("031504E530365CF81264238540518318", three["Transaction Key"])

        // AES-256 BDK: the initial key takes two derivation blocks.
        val big = DUKPTAESService.deriveKeys(bdk + bdk, "123456789012345600000001", "BDK", "AES-256", "AES-256")
        assertEquals("CE9CE0C101D1138F97FB6CAD4DF045A7083D4EAE2D35A31789D01CCF0949550F", big["Initial Key (IK)"])

        // A TDEA working key changes the algorithm indicator, so the key differs from the AES one.
        assertEquals("630C706D9546E47D4449313F61C4D4AB", keys(bdk, "123456789012345600000001", working = "2TDEA")["PIN Encryption Key (PEK)"])
    }

    @Test
    fun `TR-31 example unwraps the X9_143 sample block and wraps a block that unwraps`() {
        val s = sample("tr31-key-blocks")
        val decoded = Tr31CryptoService.decode(s.getValue("decode.kbpk"), s.getValue("decode.keyBlock"))
        assertTrue(decoded.macValid)
        assertEquals("3F419E1CB7079442AA37474C2EFBF8B8", decoded.plainKey)
        assertEquals("P0" to "A", decoded.keyUsage to decoded.algorithm)
        // The header the Encode tab builds from the example's drop-downs.
        val header = s.getValue("versionId") + "0000" + s.getValue("keyUsage") + s.getValue("algorithm") + s.getValue("modeOfUse") + s.getValue("keyVersion") + s.getValue("exportability") + "0000"
        val encoded = Tr31CryptoService.encode(s.getValue("kbpk"), s.getValue("plainKey"), header)
        assertEquals("D0112P0AE00E0000", encoded.header)
        val again = Tr31CryptoService.decode(s.getValue("kbpk"), encoded.keyBlock)
        assertTrue(again.macValid)
        assertEquals(s["plainKey"], again.plainKey)
    }

    @Test
    fun `CVV example gives the value openssl gives`() {
        val s = sample("cvv-calculator")
        // DES(KA) / XOR / 3DES over PAN + expiry + service code, decimalised; checked with openssl des-ecb.
        assertEquals("247", CardVerification.cvv(hex(s.getValue("cvk")), s.getValue("pan"), s.getValue("expDate"), s.getValue("serviceCode"), CardVerification.CvvKind.CVV))
        assertEquals("247", s["v.value"])
        assertEquals(s.filterKeys { !it.startsWith("v.") && it != "tab" }, s.filterKeys { it.startsWith("v.") && it != "v.value" }.mapKeys { it.key.removePrefix("v.") })
    }

    @Test
    fun `CMAC example is RFC 4493 example 2`() {
        val s = sample("cmac")
        assertEquals("070A16B46B4D4144F79BDD9DD04A287C", CMACService.generateCmac(s.getValue("algorithm"), s.getValue("key"), s.getValue("keyInput"), s.getValue("data"), s.getValue("dataInput"), s.getValue("aes96").toBoolean()))
    }
}
