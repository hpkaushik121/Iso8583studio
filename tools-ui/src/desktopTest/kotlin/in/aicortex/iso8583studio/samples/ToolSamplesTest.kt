package `in`.aicortex.iso8583studio.samples

import ai.cortex.core.EMVTagParser
import ai.cortex.core.IsoUtil
import ai.cortex.core.types.CipherMode
import ai.cortex.core.types.CryptogramType
import ai.cortex.core.types.OperationType
import ai.cortex.core.types.PaddingMethods
import `in`.aicortex.iso8583studio.tools.ToolCatalog
import `in`.aicortex.iso8583studio.ui.screens.generic.Base64ConversionService
import `in`.aicortex.iso8583studio.ui.screens.generic.PinBlockService
import `in`.aicortex.iso8583studio.ui.screens.keys.keyBlocks.ThalesKbCryptoService
import `in`.aicortex.iso8583studio.ui.screens.payments.dukpt.DUKPTAESService
import `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms.ANSIMACService
import `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms.CMACService
import `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms.HMACService
import `in`.aicortex.iso8583studio.ui.screens.payments.macAlgorithms.ISO9797Service
import `in`.aicortex.iso8583studio.ui.screens.tr31keyblock.Tr31CryptoService
import io.cryptocalc.asn1.Pkcs
import io.cryptocalc.asn1.PublicKeyInfo
import io.cryptocalc.card.CardVerification
import io.cryptocalc.crypto.engines.encryption.AesCalculatorEngine
import io.cryptocalc.crypto.primitives.Mac
import io.cryptocalc.emv.EmvAc
import io.cryptocalc.emv.EmvKeys
import io.cryptocalc.hsm.ThalesLmk
import io.cryptocalc.hsm.Tr31KeyBlock
import io.cryptocalc.math.BigInt
import io.cryptocalc.rsa.Rsa
import io.cryptocalc.tools.ThreeDsValues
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
    fun `the next ten tools have an example`() {
        listOf("emv-4-2-crypto", "thales-keys", "iso-9797-1-mac", "base64", "cavv-aav-decoder", "thales-key-blocks", "thales-rsa", "aes-calculator", "ansi-x9-9-x9-19-mac", "hmac")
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
        assertFalse(ToolInputs.open("retail-mac").example)
        assertEquals("00", ToolInputs.open("retail-mac", mapOf("key" to "00")).initial("key"))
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

    @Test
    fun `EMV 4_2 example chains UDK, session key, ARQC and ARPC as openssl gives them`() {
        val s = sample("emv-4-2-crypto")
        assertEquals("2", s["tab"])
        // Option A over PAN ‖ PSN, the common session key at ATC 0001, ISO 9797-1 algorithm 3 and ARPC method 1,
        // each recomputed with openssl des-ede3 / des-cbc outside the app.
        val udk = EmvKeys.deriveUdkOptionA(hex(s.getValue("udk.mdk")), s.getValue("udk.pan"), s.getValue("udk.panSeq"), s["udk.parity"] == "Odd")
        assertEquals("8A6DCE9DC429B00BCDEF8A29DF7FE346", IsoUtil.bytesToHex(udk).uppercase())
        assertEquals(s["sk.masterKey"], IsoUtil.bytesToHex(udk).uppercase())
        val sk = EmvKeys.deriveCommonSessionKey(hex(s.getValue("sk.masterKey")), hex(s.getValue("sk.atc")), s["sk.parity"] == "Odd")
        assertEquals("DF70AD02915B579EF42C76E92A5EBA08", IsoUtil.bytesToHex(sk).uppercase())
        assertEquals(s["ac.sessionKey"], IsoUtil.bytesToHex(sk).uppercase())
        // ATC in the ICC data matches the one the session key was derived for.
        assertEquals(s["sk.atc"], s.getValue("ac.iccData").takeLast(4))
        val ac = EmvAc.generateAc(hex(s.getValue("ac.sessionKey")), hex(s.getValue("ac.terminalData") + s.getValue("ac.iccData")), Mac.Padding.METHOD_2)
        assertEquals("FD7767AB7599EEDA", IsoUtil.bytesToHex(ac).uppercase())
        assertEquals(s["arpc.cryptogram"], IsoUtil.bytesToHex(ac).uppercase())
        assertEquals("37C9C25967576125", IsoUtil.bytesToHex(EmvAc.generateAc(sk, hex(s.getValue("ac.terminalData") + s.getValue("ac.iccData")), Mac.Padding.METHOD_1)).uppercase())
        val arpc = EmvAc.arpcMethod1(hex(s.getValue("arpc.sessionKey")), hex(s.getValue("arpc.cryptogram")), EmvAc.arcBytes(s.getValue("arpc.responseCode").substringBefore(":")))
        assertEquals("11DF3EE984632345", IsoUtil.bytesToHex(arpc).uppercase())
        assertEquals("0C3CB8", ThalesLmk.kcv(hex(s.getValue("util.key"))))
    }

    @Test
    fun `Thales keys example deciphers the payShield A0 examples to their published check values`() {
        val s = sample("thales-keys")
        val lmk = hex(s.getValue("lmkPair").substringAfter(": "))
        assertEquals(ThalesLmk.testLmk("14-15").toList(), lmk.toList())
        val variant = s.getValue("variant").substringBefore(":").toInt()
        val scheme = ThalesLmk.Scheme.of(s.getValue("scheme"))
        assertEquals(ThalesLmk.Scheme.U, scheme)
        // Host Command Examples 3.2: TPK UF4395AE… under LMK 14-15 variant 0, KCV DD60A7 (checked with openssl too).
        val tpk = ThalesLmk.decryptUnderLmk(hex(s.getValue("key")), lmk, variant, scheme)
        assertEquals("3D2C7F70E02A294A040185E33E439D04", IsoUtil.bytesToHex(tpk).uppercase())
        assertEquals("DD60A7", ThalesLmk.kcv(tpk).take(6))
        assertEquals(s["key"], IsoUtil.bytesToHex(ThalesLmk.encryptUnderLmk(tpk, lmk, variant, scheme)).uppercase())
        // Host Command Examples 3.3: IKEY U4D374057… under LMK 14-15 variant 3, KCV 75CA90.
        val ikey = ThalesLmk.decryptUnderLmk(hex("4D374057BB0CB56246B0417CE2319C81"), lmk, 3, ThalesLmk.Scheme.U)
        assertEquals("75CA90", ThalesLmk.kcv(ikey).take(6))
        // The lookup tab holds the clear TPK.
        assertEquals(IsoUtil.bytesToHex(tpk).uppercase(), s["lookup.key"])
        assertTrue(ThalesLmk.kcv(hex(s.getValue("lookup.key"))).startsWith(s.getValue("lookup.kcv")))
        assertTrue(ThalesLmk.hasOddParity(tpk))
    }

    @Test
    fun `ISO 9797-1 example is the Annex B MAC openssl gives`() {
        val s = sample("iso-9797-1-mac")
        val keys = mapOf("K" to s.getValue("k"), "K'" to s.getValue("kPrime"))
        fun mac(algorithm: Int, padding: Int) = ISO9797Service.generateMac(algorithm, padding, s.getValue("cipher"), keys, s.getValue("data"), 16)
        assertEquals("A1C72E74EA3FA9B6", ISO9797Service.generateMac(3, s.getValue("padding").substringAfter(" ").toInt(), s.getValue("cipher"), keys, s.getValue("data"), s.getValue("truncation").toInt()))
        assertEquals("70A30640CC76DD8B", mac(1, 1))
        assertEquals("10E1F0F108341B6D", mac(1, 2))
        assertEquals("E9086230CA3BE796", mac(3, 2))
    }

    @Test
    fun `Base64 example is the RFC 4648 test vector`() {
        val s = sample("base64")
        assertEquals("Zm9vYmFy", Base64ConversionService.encode(s.getValue("data"), s.getValue("inputType")))
        assertEquals("666F6F626172", Base64ConversionService.decode(s.getValue("decode.data")))
        // RFC 4648 section 10.
        listOf("f" to "Zg==", "fo" to "Zm8=", "foo" to "Zm9v", "foob" to "Zm9vYg==", "fooba" to "Zm9vYmE=", "foobar" to "Zm9vYmFy")
            .forEach { (plain, b64) -> assertEquals(b64, Base64ConversionService.encode(plain, "ASCII")) }
        assertEquals("Zm9vYmFy", Base64ConversionService.encode("666F6F626172", "Hexadecimal"))
    }

    @Test
    fun `CAVV example decodes as a Mastercard SPA AAV`() {
        val s = sample("cavv-aav-decoder")
        val v = s.getValue("value")
        // python3 base64: 8C 8DC906491A435A7C 08 10 00 00000004 00000000
        assertEquals("8C8DC906491A435A7C0810000000000400000000", IsoUtil.bytesToHex(ThreeDsValues.bytesOf(v)).uppercase())
        assertTrue(ThreeDsValues.looksLikeMastercard(v))
        val lines = ThreeDsValues.decodeMastercardAav(v).associateBy { it.name }
        assertEquals("8C", lines.getValue("Control byte").value)
        assertEquals("8DC906491A435A7C", lines.getValue("Merchant name hash").value)
        assertEquals("4", lines.getValue("Transaction sequence number").value)
        assertEquals("00000000", lines.getValue("MAC").value)
    }

    @Test
    fun `Thales key block example unwraps the payShield M0 key and the CA key blocks`() {
        val s = sample("thales-key-blocks")
        assertEquals("1", s["tab"])
        // Host Command Examples 3.29: the AES DEK under the AES key block test LMK. The MAC, the clear key and the
        // M0 ciphertext it gives were all reproduced with openssl (CMAC-KDF, AES-CBC, AES-ECB).
        val aes = ThalesKbCryptoService.decode(s.getValue("decode.aesKbpk"), s.getValue("decode.keyBlock"))
        assertEquals("183DDF9C1D3A3258A9A39C5E91E600B0", aes.plainKeyHex)
        assertTrue(aes.log.contains("MAC Verify:\t\tOK"), aes.log)
        val message = "8D56A1282943E097423A6FA8A951BD127D94F16088FEE8DD1BFC506B22CCE4F022BDB3F63A2E6C531F29EFB59130274827CDCE094BD84295B68EE4227B610738"
        assertEquals(
            "82DA2F20A0121F58EA006E47AB6321BD09A592AC3C11032069E34C1011261F4128BD73CF3BDBE5C91515FF65928FB812380F58B722DA1149A464E77679CD60F0",
            IsoUtil.bytesToHex(AesCalculatorEngine.encrypt(hex(message), hex(aes.plainKeyHex), CipherMode.ECB)).uppercase(),
        )
        // Host Command Examples 3.6: the TPK and ZPK under the 3DES key block test LMK (MACs 74032139 / EF702A70 checked with openssl).
        assertEquals("0123456789ABCDEF", ThalesKbCryptoService.decode(s.getValue("decode.desKbpk"), "S0005671DN00N00026C2A641FEA15E950310D601D7E274B4C74032139").plainKeyHex)
        assertEquals("FEDCBA9876543210", ThalesKbCryptoService.decode(s.getValue("decode.desKbpk"), "S0005672DN00N00022BA44D32EE85E5BCEF74AA3C376D8C18EF702A70").plainKeyHex)
        // The Encode tab wraps the same key with the same header; the padding is random, so check the round trip.
        val block = ThalesKbCryptoService.encode(
            kbpkHex = s.getValue("kbpk"), plainKeyHex = s.getValue("plainKey"), versionId = s.getValue("version").toInt(),
            keyUsage = s.getValue("keyUsage"), algorithm = s.getValue("algorithm"), modeOfUse = s.getValue("modeOfUse"),
            keyVersion = s.getValue("keyVersion"), exportability = s.getValue("exportability"), numOptBlocks = s.getValue("optBlocks"), lmkId = s.getValue("lmkId"),
        )
        assertEquals(s.getValue("decode.keyBlock").take(17), block.take(17))
        val again = ThalesKbCryptoService.decode(s.getValue("kbpk"), block)
        assertEquals(s["plainKey"], again.plainKeyHex)
        assertTrue(again.log.contains("MAC Verify:\t\tOK"))
    }

    @Test
    fun `Thales RSA example derives the components openssl gives and wraps keys that unwrap`() {
        val s = sample("thales-rsa")
        val k = Rsa.fromPrimes(BigInt.fromHex(s.getValue("gen.p")), BigInt.fromHex(s.getValue("gen.q")), BigInt.fromHex(s.getValue("gen.e")))
        fun h(v: com.ionspin.kotlin.bignum.integer.BigInteger?) = BigInt.toHexEven(assertNotNull(v)).uppercase()
        // n, dP, dQ and qInv as openssl pkey -text prints them; d is e^-1 mod lcm(p-1, q-1) (python pow), where
        // openssl stores the phi-based exponent 95035EC9…; both decrypt alike.
        assertEquals(s["gen.n"], h(k.n))
        assertEquals(s["gen.d"], h(k.d))
        assertEquals(s["gen.dP"], h(k.dP))
        assertEquals(s["gen.dQ"], h(k.dQ))
        assertEquals(s["gen.qInv"], h(k.qInv))

        val pub = Pkcs.parsePublicKey(s.getValue("kb.publicKey"))
        assertTrue(pub is PublicKeyInfo.Rsa)
        assertEquals(s["gen.n"], h(pub.key.n))
        // openssl rsa -RSAPublicKey_out -outform DER
        val pubDer = Pkcs.rsaPublicKeyDer(pub.key)
        assertEquals("3048024100" + s.getValue("gen.n") + "0203010001", IsoUtil.bytesToHex(pubDer).uppercase())
        val priv = Pkcs.parsePrivateKey(s.getValue("kb.privateKey"))
        assertTrue(priv is Pkcs.PrivateKeyInfo.Rsa)
        val privDer = Pkcs.rsaPrivateKeyDer(priv.key)
        assertEquals(s["kb.privateKey"], IsoUtil.bytesToHex(privDer).uppercase())
        val kbpk = hex(s.getValue("kb.aesKbpk"))
        listOf(pubDer, privDer).forEach { der ->
            val wrapped = Tr31KeyBlock.wrap(kbpk, "D0000S0TN00N0000", der, true).keyBlock
            val u = Tr31KeyBlock.unwrap(kbpk, wrapped, true)
            assertTrue(u.macValid)
            assertEquals(der.toList(), u.key.toList())
        }
    }

    @Test
    fun `AES example is FIPS-197 appendix C_1`() {
        val s = sample("aes-calculator")
        assertEquals(listOf("AES-128", "ECB", "None"), listOf(s["type"], s["mode"], s["padding"]))
        assertEquals("69C4E0D86A7B0430D8CDB78070B4C55A", IsoUtil.bytesToHex(AesCalculatorEngine.encrypt(hex(s.getValue("data")), hex(s.getValue("key")), CipherMode.ECB)).uppercase())
        assertEquals(s["data"], IsoUtil.bytesToHex(AesCalculatorEngine.decrypt(hex("69C4E0D86A7B0430D8CDB78070B4C55A"), hex(s.getValue("key")), CipherMode.ECB)).uppercase())
    }

    @Test
    fun `ANSI X9_9 example is the FIPS 113 MAC`() {
        val s = sample("ansi-x9-9-x9-19-mac")
        assertEquals("F1D30F68", ANSIMACService.generateMac(s.getValue("k"), s.getValue("kPrime"), s.getValue("data"), s.getValue("algorithm"), s.getValue("truncation").toInt()))
        // X9.19 over the same data, K' for the final step; openssl des-cbc then des-ecb decrypt/encrypt.
        assertEquals("AE4B45B1B527642F", ANSIMACService.generateMac(s.getValue("k"), s.getValue("kPrime"), s.getValue("data"), "ANSI MAC X9.19 (Retail MAC)", 16))
    }

    @Test
    fun `HMAC example is RFC 4231 test case 2`() {
        val s = sample("hmac")
        fun mac(hash: String) = HMACService.generateHmac(hash, s.getValue("key"), s.getValue("keyInput"), s.getValue("data"), s.getValue("dataInput"))
        assertEquals("5BDCC146BF60754E6A042426089575C75A003F089D2739839DEC58B964EC3843", mac(s.getValue("hash")))
        assertEquals("A30E01098BC6DBBF45690F3A7E9E6D0F8BBEA2A39E6148008FD05E44", mac("SHA-224"))
        assertEquals("AF45D2E376484031617F78D2B58A6B1B9C7EF464F5A01B47E42EC3736322445E8E2240CA5E69E2C78B3239ECFAB21649", mac("SHA-384"))
        assertEquals("164B7A7BFCF819E2E395FBE73B56E0A387BD64222E831FD610270CD7EA2505549758BF75C05A994A6D034F65F8F0E6FDCAEAB1A34D4A6B4B636E070A38BCE737", mac("SHA-512"))
    }
}
