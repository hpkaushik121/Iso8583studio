package `in`.aicortex.iso8583studio.data

import ai.cortex.core.IsoUtil
import `in`.aicortex.iso8583studio.data.model.GatewayConfig
import `in`.aicortex.iso8583studio.data.model.GatewayType
import `in`.aicortex.iso8583studio.data.model.MessageLengthType
import `in`.aicortex.iso8583studio.data.model.ParsingFeature
import kotlin.test.Test
import kotlin.test.assertEquals

class Iso8583BitmapTest {

    /** 0800 sign-on with fields 7, 11 and 70, so bit 1 is on and a secondary bitmap follows. */
    private val signOn = "001C08008220000000000000040000000000000012241540198378090001"

    /** 0800 with fields 7 and 11 only, so bit 1 is off. */
    private val primaryOnly = "0012080002200000000000001224154019837809"

    private fun message(field1Length: Int = 8, asciiBitmap: Boolean = false): Iso8583Data {
        val template = BitTemplate.getTemplate_Standard()
        template[0].maxLength = field1Length
        val config = GatewayConfig(
            id = "test",
            name = "test",
            gatewayType = GatewayType.SERVER,
            doNotUseHeaderSource = true,
            messageLengthTypeSource = MessageLengthType.HEX_HL,
        )
        config.bitTemplateSource = template
        if (asciiBitmap) config.advanceOptions.parsingFeature = ParsingFeature.InASCII
        return Iso8583Data(config)
    }

    private fun Iso8583Data.parse(hex: String) = apply { unpackByteArray(IsoUtil.hexStringToBinary(hex)) }

    private fun Iso8583Data.packHex() = IsoUtil.bcdToString(pack(MessageLengthType.HEX_HL)).uppercase()

    private fun Iso8583Data.activeFields() = (1..128).filter { this[it]!!.isSet }

    private fun Iso8583Data.value(field: Int) = this[field]!!.getValue()

    private fun asciiHex(text: String) = text.map { "%02X".format(it.code) }.joinToString("")

    private fun withLength(body: String) = "%04X".format(body.length / 2) + body

    private fun assertSignOn(message: Iso8583Data) {
        assertEquals(listOf(1, 7, 11, 70), message.activeFields())
        assertEquals("0400000000000000", message.value(1))
        assertEquals("1224154019", message.value(7))
        assertEquals("837809", message.value(11))
        assertEquals("001", message.value(70))
    }

    // ── Binary bitmap ─────────────────────────────────────────────────────

    @Test
    fun `secondary bitmap is read when bit 1 is on`() {
        assertSignOn(message().parse(signOn))
    }

    @Test
    fun `primary only message is read when bit 1 is off`() {
        val message = message().parse(primaryOnly)
        assertEquals(listOf(7, 11), message.activeFields())
        assertEquals("1224154019", message.value(7))
        assertEquals("837809", message.value(11))
    }

    @Test
    fun `binary messages survive a round trip`() {
        assertEquals(signOn, message().parse(signOn).packHex())
        assertEquals(primaryOnly, message().parse(primaryOnly).packHex())
    }

    @Test
    fun `one instance can read both bitmap lengths in turn`() {
        val message = message().parse(signOn).parse(primaryOnly)
        assertEquals(listOf(7, 11), message.activeFields())
        assertEquals(primaryOnly, message.packHex())
    }

    // ── Template override ─────────────────────────────────────────────────

    @Test
    fun `template length 16 still reads a standard secondary bitmap`() {
        val message = message(field1Length = 16).parse(signOn)
        assertSignOn(message)
        assertEquals(signOn, message.packHex())
    }

    @Test
    fun `template length 16 reads 16 bytes even when bit 1 is off`() {
        val message = message(field1Length = 16)
            .parse(withLength("0800" + "0220000000000000" + "0000000000000000" + "1224154019" + "837809"))
        assertEquals(listOf(7, 11), message.activeFields())
        assertEquals("1224154019", message.value(7))
        assertEquals("837809", message.value(11))
    }

    @Test
    fun `template length 16 reads fields above 64 even when bit 1 is off`() {
        val message = message(field1Length = 16)
            .parse(withLength("0800" + "0220000000000000" + "0400000000000000" + "1224154019" + "837809" + "0001"))
        assertEquals(listOf(7, 11, 70), message.activeFields())
        assertEquals("001", message.value(70))
    }

    // ── ASCII bitmap ──────────────────────────────────────────────────────

    @Test
    fun `ascii secondary bitmap is read and survives a round trip`() {
        val hex = withLength("0800" + asciiHex("82200000000000000400000000000000") + "1224154019" + "837809" + "0001")
        val message = message(asciiBitmap = true).parse(hex)
        assertSignOn(message)
        assertEquals(hex, message.packHex())
    }

    @Test
    fun `ascii primary only message is read and survives a round trip`() {
        val hex = withLength("0800" + asciiHex("0220000000000000") + "1224154019" + "837809")
        val message = message(asciiBitmap = true).parse(hex)
        assertEquals(listOf(7, 11), message.activeFields())
        assertEquals(hex, message.packHex())
    }

    // ── Building a message ────────────────────────────────────────────────

    @Test
    fun `packing a field above 64 adds the secondary bitmap and the field data`() {
        val message = message()
        message.messageType = "0800"
        message.packBit(7, "1224154019")
        message.packBit(11, "837809")
        message.packBit(70, "001")
        assertEquals(signOn, message.packHex())
    }

    @Test
    fun `removing a field clears it from the secondary bitmap`() {
        val message = message().parse(signOn)
        message.bitSet(69, false)
        assertEquals(
            withLength("0800" + "8220000000000000" + "0000000000000000" + "1224154019" + "837809"),
            message.packHex(),
        )
    }
}
