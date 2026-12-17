package `in`.aicortex.iso8583studio.samples

import kotlin.io.encoding.Base64
import kotlin.io.encoding.ExperimentalEncodingApi

/**
 * Example inputs for the browser tools, and the contract of a share link.
 *
 * ## Where the values go
 * The browser shell opens a tool with the example already filled in ("Example data, replace
 * with yours"), and a share link overrides any of the same fields. The desktop app provides
 * no [LocalToolInputs], so its screens keep their own defaults and none of this reaches it.
 *
 * ## Share link
 * ```
 * https://iso8583.studio/tools/app/<tool-id>#/<tool-id>?s=<payload>
 * /app/#/<tool-id>?s=<payload>                       (the frame's own URL)
 * ```
 * `<payload>` is base64url (RFC 4648 §5, `-` and `_`, padding optional) of a UTF-8 JSON object
 * whose keys are the field keys below and whose values are strings (numbers and booleans are
 * read as their text). It lives in the URL fragment, so it is never sent to a server.
 * A field the payload leaves out keeps the tool's example value, so a payload may be as small
 * as `{"format":"ISO-0"}`. Unknown keys are ignored. Limits: [ToolShare.MAX_PAYLOAD_CHARS]
 * characters, [ToolShare.MAX_FIELDS] fields.
 *
 * A drop-down field takes the option's label, matched without regard to case; a label that
 * ends in a bracketed short name also answers to that name (`"ISO-0"` selects
 * `"Format 0 (ISO-0)"`). A value that matches no option leaves the field at its example.
 * `tab` is the zero-based index of the tab to open. Check boxes take `true` or `false`.
 *
 * `"_example":"true"` marks a payload as the site's own example (the PIN block format pages use
 * it): the form then keeps the "Example data, replace with yours" label and counts as an example
 * load. Without it a payload is somebody's shared inputs. The app never writes it into a link.
 *
 * A key named `pan`, or ending in `.pan`, holds a card number: the "Copy share link" button
 * refuses to build a link unless it starts with one of [TestPans.PREFIXES].
 *
 * ## Field keys per tool
 * - `bitmap-calculator`: `bitmap` (16 or 32 hex digits).
 * - `emv-data-parser`: `type` (`TLV`, `TVR (95)`, `TSI (9B)`, `AIP (82)`, `CVR - Visa (4 bytes from 9F10)`,
 *   `CVR - Mastercard (6 bytes from 9F10)`, `IAD - Visa (9F10)`, `IAD - Mastercard (9F10)`), `data` (hex).
 * - `emv-tag-decoder`, `tvr-decoder`, `tsi-decoder`, `aip-decoder`, `terminal-capabilities-decoder`,
 *   `cvm-list-decoder`, `ttq-decoder`: `tag` (`95`, `9B`, `82`, `9F33`, `9F40`, `9F07`, `9F34`, `8E`,
 *   `9F66`, `9F6C`), `value` (hex).
 * - `emv-4-1-crypto`: `tab` (0 UDK, 1 session key, 2 cryptogram, 3 ARPC, 4 utilities);
 *   `udk.mdk`, `udk.pan`, `udk.panSeq`, `udk.option` (`OPTION_A`, `OPTION_B`), `udk.parity`;
 *   `sk.masterKey`, `sk.iv`, `sk.atc`, `sk.branchFactor`, `sk.height`, `sk.parity`;
 *   `ac.sessionKey`, `ac.terminalData`, `ac.iccData`, `ac.type` (`ARQC`, `TC`, `AAC`),
 *   `ac.padding` (`METHOD_1_ISO_9797`, `METHOD_2_ISO_9797`), `ac.dataFormat`;
 *   `arpc.sessionKey`, `arpc.cryptogram`, `arpc.responseCode`; `util.key`.
 *   Only the open tab's fields are in a link the app builds.
 * - `pin-block-calculator`: `format` (`Format 0 (ISO-0)` … `Format 4 (ISO-4)`, `ANSI X9.8`, `ECI-1`, …
 *   or the short `ISO-0` … `ISO-4`), `tab` (0 encode, 1 decode); encode: `pan`, `pin`, `pad`, `seqNum`;
 *   decode: `decode.pinBlock`, `decode.pan`, `decode.panBlock`.
 * - `dukpt-aes`: `tab` (0 derivation, 1 PIN, 2 MAC, 3 data); `designation` (`BDK`, `IK`),
 *   `initialKeyType`, `workingKeyType`, `bdk`, `ksn`; `pin.pek`, `pin.pinBlock`; `mac.key`, `mac.data`;
 *   `data.dek`, `data.type` (`ASCII`, `Hexadecimal`), `data.data`.
 * - `tr31-key-blocks`: `tab` (0 encode, 1 decode); encode: `kbpk`, `plainKey`, `header`, `versionId`,
 *   `keyUsage`, `algorithm`, `modeOfUse`, `keyVersion`, `exportability`, `optKeyBlocks`, `reserved`,
 *   `optionalHeaders` (drop-downs also take their one- or two-letter code, e.g. `D`, `P0`);
 *   decode: `decode.kbpk`, `decode.keyBlock`.
 * - `cvv-calculator`: `tab` (0 generate, 1 validate); `cvk`, `pan`, `expDate`, `serviceCode`, `atc`,
 *   `type` (`CVV/CVC`, `iCVV`, `CVV2/CVC2`, `dCVV`); the validate tab repeats them as `v.cvk`, `v.pan`,
 *   `v.expDate`, `v.serviceCode`, `v.atc`, `v.type`, plus `v.value`.
 * - `cmac`: `algorithm` (`3DES`, `AES`), `keyInput` and `dataInput` (`ASCII`, `Hexadecimal`), `key`,
 *   `data`, `aes96` (`true`, `false`).
 * - `emv-4-2-crypto`: `tab` (0 UDK, 1 session key, 2 cryptogram, 3 ARPC, 4 utilities);
 *   `udk.mdk`, `udk.pan`, `udk.panSeq`, `udk.option` (`Option A`, `Option B`), `udk.parity` (`Odd`, `None`);
 *   `sk.masterKey`, `sk.atc`, `sk.parity`; `ac.sessionKey`, `ac.terminalData`, `ac.iccData`,
 *   `ac.padding` (`Method 1 (00 00..)`, `Method 2 (80 00..)`); `arpc.sessionKey`, `arpc.cryptogram`,
 *   `arpc.method` (`Method 1`, `Method 2`), `arpc.responseCode` (`00: Approved`, …, `Custom...`),
 *   `arpc.customCode`, `arpc.csu`, `arpc.propData`; `util.key`.
 * - `thales-keys`: `tab` (0 encrypt/decrypt, 1 lookup); `key`, `scheme` (`Z`, `U`, `T`, `X`, `Y` or the
 *   full label), `lmkPair` (`14-15: E0E0010101010101F1F1010101010101`, the full label), `customLmk`,
 *   `variant` (`0: 00` … `9: FA`); `lookup.key`, `lookup.checkKcv`, `lookup.kcv`,
 *   `lookup.parity` (`Any`, `Odd`, `Even`), `lookup.scan`.
 * - `iso-9797-1-mac`: `algorithm` (`Algorithm 1` … `Algorithm 6`), `cipher` (`DES`, `TDES`, `AES`),
 *   `padding` (`Method 1` … `Method 3`), `k`, `kPrime`, `kDoublePrime`, `k2`, `k2Prime`, `k2DoublePrime`,
 *   `data` (hex), `truncation` (hex characters).
 * - `base64`: `tab` (0 encode, 1 decode); `inputType` (`ASCII`, `Hexadecimal`), `data`; `decode.data`.
 * - `cavv-aav-decoder`: `value` (base64 or hex), `format` (`Detect from the control byte`,
 *   `Visa CAVV (version 7 layout)`, `Mastercard SPA AAV`).
 * - `thales-key-blocks`: `tab` (0 encode, 1 decode); encode: `version` (`0` 3DES, `1` AES), `kbpk`,
 *   `plainKey`, `keyUsage`, `algorithm`, `modeOfUse`, `keyVersion`, `exportability`, `optBlocks`, `lmkId`
 *   (header codes as typed, e.g. `21`, `A`, `B`); decode: `decode.desKbpk`, `decode.aesKbpk`, `decode.keyBlock`.
 * - `thales-rsa`: `tab` (0 generate, 1 key block, 2 LMK variant); `gen.n`, `gen.e`, `gen.d`, `gen.p`, `gen.q`,
 *   `gen.dP`, `gen.dQ`, `gen.qInv`, `gen.keyLength`; `kb.desKbpk`, `kb.aesKbpk`, `kb.publicHeader`,
 *   `kb.privateHeader`, `kb.encryption` (`AES`, `DES`), `kb.inputFormat` (`PEM`, `Hexadecimal`),
 *   `kb.publicKey`, `kb.privateKey` (PEM or DER hex); `lmk.lmk3435`, `lmk.lmk3637`, `lmk.authData`,
 *   `lmk.encoding` (`Encoding 01: …`, `Encoding 02: …`), `lmk.publicKey`, `lmk.privateKey`.
 * - `aes-calculator`: `type` (`AES-128`, `AES-192`, `AES-256`), `mode` (`ECB`, `CBC`, `CFB`, `OFB`, `CTR`,
 *   `KCV`), `inputType` (`ASCII`, `Hexadecimal`), `padding` (`None`, `PKCS#7`, `ISO 9797-1 M2 (80 00..)`,
 *   `Zeros`), `data`, `key`, `iv`.
 * - `ansi-x9-9-x9-19-mac`: `algorithm` (`ANSI MAC X9.9 (Wholesale MAC)`, `ANSI MAC X9.19 (Retail MAC)`),
 *   `k`, `kPrime`, `data` (hex), `truncation` (hex characters).
 * - `hmac`: `hash` (`MD5`, `SHA-1`, `SHA-224`, `SHA-256`, `SHA-384`, `SHA-512`, `RIPEMD-160`),
 *   `keyInput` and `dataInput` (`ASCII`, `Hexadecimal`), `key`, `data`.
 *
 * Every value here is test data: published test keys and card numbers from the test ranges.
 */
object ToolSamples {
    private const val TEST_PAN = "4111111111111111"

    /** The X9.24-3 sample BDK and KSN; the keys on the other tabs are what the tool derives from them. */
    private const val AES_BDK = "FEDCBA9876543210F1F1F1F1F1F1F1F1"
    private const val AES_KSN = "123456789012345600000001"

    /** ASC X9.143 sample: an AES-256 key block protection key wrapping an AES-128 PIN key. */
    private const val TR31_KBPK = "88E1AB2A2E3DD38C1FA039A536500CC8A87AB9D62DC92C01058FA79F44657DE6"
    private const val TR31_KEY = "3F419E1CB7079442AA37474C2EFBF8B8"

    /** A chip-data field (DE 55 style) without a card number in it. */
    const val EMV_TLV = "9F2608A5091304C0517CF5" + "9F270180" + "9F100706010A03A0A800" + "9F3704DE6B9E5F" + "9F36020003" +
        "95058000048000" + "9A03261217" + "9C0100" + "9F0206000000001000" + "5F2A020356" + "82023900" + "9F1A020356" +
        "9F0306000000000000" + "9F3303E0F8C8" + "9F3403420300" + "8407A0000000031010"

    /** EMV 4.2 chain from a test MDK and the Visa chip test card: each tab's input is the previous tab's output. */
    private const val EMV42_UDK = "8A6DCE9DC429B00BCDEF8A29DF7FE346"
    private const val EMV42_SK = "DF70AD02915B579EF42C76E92A5EBA08"

    /** payShield 10K test LMKs and published examples (Host Command Examples v1.9, A0, M0 and CA). */
    private const val THALES_AES_KB_LMK = "9B71333A13F9FAE72F9D0E2DAB4AD6784718012F9244033F3F26A2DE0C8AA11A"
    private const val THALES_3DES_KB_LMK = "0123456789ABCDEF8080808080808080FEDCBA9876543210"

    /** A 512-bit RSA key generated for this example (openssl genpkey), never used for anything else. */
    private const val RSA_P = "F16F437E5FED120F3182BF1B564C56A0067A13B6C0F39E62283CB4A45D6A7C27"
    private const val RSA_Q = "D0F07B8FF883378E8A06F16FA59B818CB13DAACBBF431388EC4FEF329F377D27"
    private const val RSA_PUBLIC_DER = "305C300D06092A864886F70D0101010500034B003048024100C50D33AE315E82530F8FE654B25BBE3A66EADBD0C75EB18E889E4F5D189C647170336432502168C2CA6E424572FF37BDF4B55D7143DCFB2F9786A4421F38F4F10203010001"
    private const val RSA_PRIVATE_DER = "3082013A020100024100C50D33AE315E82530F8FE654B25BBE3A66EADBD0C75EB18E889E4F5D189C647170336432502168C2CA6E424572FF37BDF4B55D7143DCFB2F9786A4421F38F4F1020301000102410095035EC9A3DBEC82138AA68BF6351AADDF964B949EB02565BC3ABB99933AF158E302E22748F050B51D860C0E0E71467BF6BB74ACEA979D608A0BB4B54FFB0D61022100F16F437E5FED120F3182BF1B564C56A0067A13B6C0F39E62283CB4A45D6A7C27022100D0F07B8FF883378E8A06F16FA59B818CB13DAACBBF431388EC4FEF329F377D270220121E1D5C806A53EE9BF289D0CD5B112D150F582760B7676D4A43B3F299A802050220371CE80AEEEB75D12479766013D7F4112F836BB4F8CB71B0B15CD8648AF8F10B022005948490A6E4431543029E719D5D23560C9E3E4F9280C5F9757F47A6848FB2A4"

    private fun tag(tag: String, value: String) = mapOf("tag" to tag, "value" to value)

    val all: Map<String, Map<String, String>> = mapOf(
        "bitmap-calculator" to mapOf("bitmap" to "E070180028000A006000000000000001"),
        "emv-data-parser" to mapOf("type" to "TLV", "data" to EMV_TLV),
        "emv-tag-decoder" to tag("95", "8000048000"),
        "tvr-decoder" to tag("95", "8000048000"),
        "tsi-decoder" to tag("9B", "E800"),
        "aip-decoder" to tag("82", "3900"),
        "terminal-capabilities-decoder" to tag("9F33", "E0F8C8"),
        "cvm-list-decoder" to tag("8E", "000003E8000000004203410344035E031F00"),
        "ttq-decoder" to tag("9F66", "36C04000"),
        "emv-4-1-crypto" to mapOf(
            "tab" to "2",
            "udk.mdk" to "8A7A9ED9A4E379EAF46A820CBD06CC4C", "udk.pan" to "4761730000000011", "udk.panSeq" to "00",
            "sk.masterKey" to "A8BC2D57A964BA9AC37E6073B03062E3", "sk.iv" to "00000000000000000000000000000000", "sk.atc" to "001C", "sk.branchFactor" to "50", "sk.height" to "8",
            "ac.sessionKey" to "BF38CC4988C08B3F0F18884CF9FA594D",
            "ac.terminalData" to "1052D94A2665CBB64B7AB4D045FE988175F87B1276588EFEA5F62A2261",
            "ac.iccData" to "84FB820141E6F778C953226736D4D8A923FBE1AB1771FA",
            "ac.type" to "ARQC", "ac.padding" to "METHOD_1_ISO_9797",
            "arpc.sessionKey" to "BF38CC4988C08B3F0F18884CF9FA594D", "arpc.cryptogram" to "256E1910EDF91562", "arpc.responseCode" to "Y3",
            "util.key" to "4D64AA87925831C1BF2109ED08B44845",
        ),
        "pin-block-calculator" to mapOf(
            "format" to "Format 0 (ISO-0)", "tab" to "0",
            "pan" to TEST_PAN, "pin" to "1234",
            "decode.pinBlock" to "041225EEEEEEEEEE", "decode.pan" to TEST_PAN,
        ),
        "dukpt-aes" to mapOf(
            "tab" to "0", "designation" to "BDK", "initialKeyType" to "AES-128", "workingKeyType" to "AES-128",
            "bdk" to AES_BDK, "ksn" to AES_KSN,
            "pin.pek" to "AF8CB133A78F8DC2D1359F18527593FB", "pin.pinBlock" to "441234AAAAAAAAAA0123456789ABCDEF",
            "mac.key" to "A2DC23DE6FDE0824A2BC321E08E4B8B7", "mac.data" to "8C9ED6C8616BF534B77D339BE0C2CB5C",
            "data.dek" to "A308E080DD15A1B741F1721BF67DE11C", "data.type" to "ASCII", "data.data" to "Hello, World!",
        ),
        "tr31-key-blocks" to mapOf(
            "tab" to "0", "kbpk" to TR31_KBPK, "plainKey" to TR31_KEY,
            "versionId" to "D", "keyUsage" to "P0", "algorithm" to "A", "modeOfUse" to "E", "keyVersion" to "00", "exportability" to "E",
            "decode.kbpk" to TR31_KBPK,
            "decode.keyBlock" to "D0112P0AE00E0000B82679114F470F540165EDFBF7E250FCEA43F810D215F8D207E2E417C07156A27E8E31DA05F7425509593D03A457DC34",
        ),
        "cvv-calculator" to mapOf(
            "tab" to "0",
            "cvk" to "0123456789ABCDEFFEDCBA9876543210", "pan" to TEST_PAN, "expDate" to "2812", "serviceCode" to "101", "type" to "CVV/CVC",
            "v.cvk" to "0123456789ABCDEFFEDCBA9876543210", "v.pan" to TEST_PAN, "v.expDate" to "2812", "v.serviceCode" to "101", "v.type" to "CVV/CVC",
            "v.value" to "247",
        ),
        "cmac" to mapOf(
            "algorithm" to "AES", "keyInput" to "Hexadecimal", "dataInput" to "Hexadecimal",
            "key" to "2B7E151628AED2A6ABF7158809CF4F3C", "data" to "6BC1BEE22E409F96E93D7E117393172A", "aes96" to "false",
        ),
        "emv-4-2-crypto" to mapOf(
            "tab" to "2",
            "udk.mdk" to "0123456789ABCDEFFEDCBA9876543210", "udk.pan" to "4761730000000011", "udk.panSeq" to "01", "udk.option" to "Option A", "udk.parity" to "Odd",
            "sk.masterKey" to EMV42_UDK, "sk.atc" to "0001", "sk.parity" to "Odd",
            "ac.sessionKey" to EMV42_SK, "ac.terminalData" to "000000010000000000000000084000000080000840250611001A2B3C4D", "ac.iccData" to "7C000001",
            "ac.padding" to "Method 2 (80 00..)",
            "arpc.sessionKey" to EMV42_SK, "arpc.cryptogram" to "FD7767AB7599EEDA", "arpc.method" to "Method 1", "arpc.responseCode" to "00: Approved",
            "util.key" to EMV42_UDK,
        ),
        "thales-keys" to mapOf(
            // The TPK of the payShield A0 example under test LMK 14-15 (published KCV DD60A7), and its clear value.
            "tab" to "0", "key" to "F4395AE377FA12297721AB182E96C552", "scheme" to "U - double length (A6/5A)",
            "lmkPair" to "14-15: E0E0010101010101F1F1010101010101", "variant" to "0: 00",
            "lookup.key" to "3D2C7F70E02A294A040185E33E439D04", "lookup.checkKcv" to "true", "lookup.kcv" to "DD60A7", "lookup.parity" to "Odd", "lookup.scan" to "false",
        ),
        "iso-9797-1-mac" to mapOf(
            // ISO/IEC 9797-1 Annex B: "Now is the time for all " under K and K'.
            "algorithm" to "Algorithm 3", "cipher" to "DES", "padding" to "Method 1",
            "k" to "0123456789ABCDEF", "kPrime" to "FEDCBA9876543210",
            "data" to "4E6F77206973207468652074696D6520666F7220616C6C20", "truncation" to "16",
        ),
        "base64" to mapOf("tab" to "0", "inputType" to "ASCII", "data" to "foobar", "decode.data" to "Zm9vYmFy"),
        "cavv-aav-decoder" to mapOf("value" to "jI3JBkkaQ1p8CBAAAAAABAAAAAA=", "format" to "Detect from the control byte"),
        "thales-key-blocks" to mapOf(
            // The AES DEK of the payShield M0 example, under the AES key block test LMK.
            "tab" to "1",
            "version" to "1", "kbpk" to THALES_AES_KB_LMK, "plainKey" to "183DDF9C1D3A3258A9A39C5E91E600B0",
            "keyUsage" to "21", "algorithm" to "A", "modeOfUse" to "B", "keyVersion" to "00", "exportability" to "N", "optBlocks" to "00", "lmkId" to "02",
            "decode.desKbpk" to THALES_3DES_KB_LMK, "decode.aesKbpk" to THALES_AES_KB_LMK,
            "decode.keyBlock" to "S1009621AB00N00021E96DD97D8B0F388B525E93F522952F7A394F29D6E8C20D8F2775DF5654BDCAFCA96DD6F427AA8630",
        ),
        "thales-rsa" to mapOf(
            "tab" to "0",
            "gen.n" to "C50D33AE315E82530F8FE654B25BBE3A66EADBD0C75EB18E889E4F5D189C647170336432502168C2CA6E424572FF37BDF4B55D7143DCFB2F9786A4421F38F4F1",
            "gen.e" to "010001",
            "gen.d" to "048238E37FA7AF11F7100EB4403617B63EC7EEA62E9DE774AD603D221AC8414B4167AD512CE5E488DF66F68550B577DE4178EF0EE3A63472906570227AE1AA2D",
            "gen.p" to RSA_P, "gen.q" to RSA_Q,
            "gen.dP" to "121E1D5C806A53EE9BF289D0CD5B112D150F582760B7676D4A43B3F299A80205",
            "gen.dQ" to "371CE80AEEEB75D12479766013D7F4112F836BB4F8CB71B0B15CD8648AF8F10B",
            "gen.qInv" to "05948490A6E4431543029E719D5D23560C9E3E4F9280C5F9757F47A6848FB2A4",
            "gen.keyLength" to "2048",
            "kb.aesKbpk" to TR31_KBPK, "kb.encryption" to "AES", "kb.inputFormat" to "Hexadecimal",
            "kb.publicKey" to RSA_PUBLIC_DER, "kb.privateKey" to RSA_PRIVATE_DER,
        ),
        "aes-calculator" to mapOf(
            // FIPS-197 Appendix C.1 (AES-128); the IV is the SP 800-38A one, for CBC and the other modes.
            "type" to "AES-128", "mode" to "ECB", "inputType" to "Hexadecimal", "padding" to "None",
            "key" to "000102030405060708090A0B0C0D0E0F", "data" to "00112233445566778899AABBCCDDEEFF", "iv" to "000102030405060708090A0B0C0D0E0F",
        ),
        "ansi-x9-9-x9-19-mac" to mapOf(
            // The FIPS 113 / X9.9 example: "7654321 Now is the time for " under 0123456789ABCDEF.
            "algorithm" to "ANSI MAC X9.9 (Wholesale MAC)", "k" to "0123456789ABCDEF", "kPrime" to "FEDCBA9876543210",
            "data" to "37363534333231204E6F77206973207468652074696D6520666F7220", "truncation" to "8",
        ),
        "hmac" to mapOf(
            // RFC 4231 test case 2.
            "hash" to "SHA-256", "keyInput" to "ASCII", "dataInput" to "ASCII", "key" to "Jefe", "data" to "what do ya want for nothing?",
        ),
    )

    fun forTool(toolId: String): Map<String, String>? = all[toolId]
}

/**
 * Share-link fields for the PIN block format pages (`/tools/app/pin-block-calculator/iso-0` and so on),
 * by the page's last path segment. Each is laid over the tool's example, so the PAN and PIN stay
 * filled in; the decode values are a block of that format for the same PAN and PIN (1234).
 * `{"format":"ISO-n"}` on its own is enough to select the format; `_example` keeps the example label.
 */
object PinBlockPresets {
    val all: Map<String, Map<String, String>> = mapOf(
        "iso-0" to mapOf("_example" to "true", "format" to "ISO-0", "decode.pinBlock" to "041225EEEEEEEEEE"),
        "iso-1" to mapOf("_example" to "true", "format" to "ISO-1", "decode.pinBlock" to "141234A1B2C3D4E5"),
        "iso-3" to mapOf("_example" to "true", "format" to "ISO-3", "decode.pinBlock" to "341225BADCFEBADC"),
        "iso-4" to mapOf("_example" to "true", "format" to "ISO-4", "decode.pinBlock" to "441234AAAAAAAAAA0123456789ABCDEF", "decode.panBlock" to "44111111111111111000000000000000"),
    )
}

/** The card-number ranges a share link may carry. */
object TestPans {
    /**
     * Prefixes of the card numbers the schemes and gateways publish for testing (Visa 4111 1111…,
     * 4000 00…, 4012 8888…, 4242 42…, the Visa chip test card range 4761 73…; Mastercard 5555 55…,
     * 5105 10…, 5200 82…, 5500 00…, 2223 00…; Amex 3782 8224…, 3714 4963…; Discover 6011 11…;
     * JCB 3530 11…; Diners 3056 93…; UnionPay 6200 00…). Anything else is treated as a real card.
     */
    val PREFIXES: List<String> = listOf(
        "411111", "400000", "401288", "424242", "476173",
        "555555", "510510", "520082", "550000", "222300",
        "37828224", "37144963",
        "601111", "353011", "305693", "620000",
    )

    /** True for an empty value or a number from a test range; spaces and dashes are ignored. */
    fun isTestPan(value: String): Boolean {
        val digits = value.filter { !it.isWhitespace() && it != '-' }
        return digits.isEmpty() || PREFIXES.any { digits.startsWith(it) }
    }

    /** True when [key] names a card-number field of the share contract. */
    fun isPanKey(key: String): Boolean = key == "pan" || key.endsWith(".pan")

    /** The keys of [fields] that hold a card number outside the test ranges. */
    fun offending(fields: Map<String, String>): List<String> = fields.filter { (k, v) -> isPanKey(k) && !isTestPan(v) }.keys.toList()
}

/** The `?s=` payload of a share link: base64url of a flat JSON object. See [ToolSamples] for the contract. */
@OptIn(ExperimentalEncodingApi::class)
object ToolShare {
    const val MAX_PAYLOAD_CHARS = 8000
    const val MAX_FIELDS = 64

    /** The reserved field that marks a payload as example data rather than shared inputs. */
    const val EXAMPLE_KEY = "_example"
    private const val MAX_KEY_CHARS = 40
    private const val MAX_VALUE_CHARS = 4096

    private val codec = Base64.UrlSafe.withPadding(Base64.PaddingOption.ABSENT_OPTIONAL)

    fun isKey(key: String): Boolean = key.length in 1..MAX_KEY_CHARS && key.all { it.isLetterOrDigit() && it.code < 128 || it == '.' || it == '_' || it == '-' }

    /** Null when there is nothing to share or the payload would pass [MAX_PAYLOAD_CHARS]. */
    fun encode(fields: Map<String, String>): String? {
        val kept = fields.filter { (k, v) -> isKey(k) && v.length <= MAX_VALUE_CHARS }
        if (kept.isEmpty() || kept.size > MAX_FIELDS) return null
        val json = kept.entries.sortedBy { it.key }.joinToString(",", "{", "}") { (k, v) -> "${quote(k)}:${quote(v)}" }
        return codec.encode(json.encodeToByteArray()).takeIf { it.length <= MAX_PAYLOAD_CHARS }
    }

    /** The fields of a payload; null when it is not base64url of a flat JSON object within the limits. */
    fun decode(payload: String): Map<String, String>? {
        if (payload.isEmpty() || payload.length > MAX_PAYLOAD_CHARS) return null
        return try {
            val fields = FlatJson(codec.decode(payload).decodeToString(throwOnInvalidSequence = true)).readObject()
            fields.filter { (k, v) -> isKey(k) && v.length <= MAX_VALUE_CHARS }.takeIf { it.size <= MAX_FIELDS }
        } catch (e: Exception) {
            null
        }
    }

    /** The share link of a tool on the site at [origin] (`https://iso8583.studio`), or null as [encode]. */
    fun link(origin: String, toolId: String, fields: Map<String, String>): String? =
        encode(fields)?.let { "${origin.trimEnd('/')}/tools/app/$toolId#/$toolId?s=$it" }

    private fun quote(s: String): String = buildString {
        append('"')
        for (ch in s) when {
            ch == '"' -> append("\\\"")
            ch == '\\' -> append("\\\\")
            ch == '\n' -> append("\\n")
            ch == '\r' -> append("\\r")
            ch == '\t' -> append("\\t")
            ch.code < 0x20 -> append("\\u").append(ch.code.toString(16).padStart(4, '0'))
            else -> append(ch)
        }
        append('"')
    }

    /** A reader for one JSON object of scalar values; nested objects and arrays are rejected. */
    private class FlatJson(private val s: String) {
        private var i = 0

        fun readObject(): Map<String, String> {
            val out = LinkedHashMap<String, String>()
            ws(); expect('{'); ws()
            if (peek() == '}') { i++ } else while (true) {
                ws(); val key = string(); ws(); expect(':'); ws()
                val value = scalar()
                if (value != null) out[key] = value
                ws()
                if (peek() == ',') { i++; continue }
                expect('}'); break
            }
            ws()
            require(i == s.length) { "trailing data" }
            return out
        }

        private fun peek(): Char = if (i < s.length) s[i] else throw IllegalArgumentException("unexpected end")
        private fun expect(c: Char) { require(peek() == c) { "expected $c" }; i++ }
        private fun ws() { while (i < s.length && (s[i] == ' ' || s[i] == '\n' || s[i] == '\r' || s[i] == '\t')) i++ }

        /** A string, or the text of a number or boolean; null for JSON null. */
        private fun scalar(): String? {
            if (peek() == '"') return string()
            val start = i
            while (i < s.length && s[i] != ',' && s[i] != '}' && !s[i].isWhitespace()) i++
            val word = s.substring(start, i)
            if (word == "null") return null
            require(word == "true" || word == "false" || word.toDoubleOrNull() != null) { "unsupported value" }
            return word
        }

        private fun string(): String {
            expect('"')
            val out = StringBuilder()
            while (true) {
                val c = peek(); i++
                when (c) {
                    '"' -> return out.toString()
                    '\\' -> {
                        val e = peek(); i++
                        when (e) {
                            '"', '\\', '/' -> out.append(e)
                            'b' -> out.append('\b')
                            'f' -> out.append('\u000C')
                            'n' -> out.append('\n')
                            'r' -> out.append('\r')
                            't' -> out.append('\t')
                            'u' -> { require(i + 4 <= s.length) { "bad escape" }; out.append(s.substring(i, i + 4).toInt(16).toChar()); i += 4 }
                            else -> throw IllegalArgumentException("bad escape")
                        }
                    }
                    else -> out.append(c)
                }
            }
        }
    }
}
