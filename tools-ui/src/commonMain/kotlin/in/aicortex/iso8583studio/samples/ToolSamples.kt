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
