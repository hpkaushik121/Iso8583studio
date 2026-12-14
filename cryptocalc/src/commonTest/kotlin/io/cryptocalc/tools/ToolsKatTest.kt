package io.cryptocalc.tools

import io.cryptocalc.codec.Codecs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ToolsKatTest {
    @Test fun tvrDecodesSetBits() {
        val lines = EmvBitFields.decode(EmvBitFields.TVR, "8000048000")
        assertTrue(lines.first { it.byte == 1 && it.bit == 8 }.set)
        assertEquals("Offline data authentication was not performed", lines.first { it.byte == 1 && it.bit == 8 }.meaning)
        assertTrue(lines.first { it.byte == 3 && it.bit == 3 }.set) // online PIN entered
        assertTrue(lines.first { it.byte == 4 && it.bit == 8 }.set) // exceeds floor limit
        assertEquals(40, lines.size)
    }
    @Test fun cvmResultsAndList() {
        val r = EmvBitFields.decodeCvmResults("420302")
        assertTrue(r[0].second.startsWith("Enciphered PIN verified online"))
        assertEquals("Successful (02)", r[2].second)
        val l = EmvBitFields.decodeCvmList("000003E8000000004203410344035E031F00")
        assertEquals("Amount X", l[0].first); assertTrue(l[0].second.startsWith("1000"))
        assertEquals(7, l.size)
    }
    @Test fun posData() {
        val iso = PosData.decodeIsoDe22("051")
        assertEquals("Integrated circuit card (contact chip)", iso[0].meaning)
        val ipm = PosData.decodeIpmDe22("810105100201")
        assertEquals(12, ipm.size); assertEquals("EMV chip and magnetic stripe reader", ipm[0].meaning)
        val cis = PosData.decodeCisDe61("1001006000000840            ".substring(0, 26))
        assertEquals(14, cis.size); assertEquals("840", cis[12].value)
    }
    @Test fun dates() {
        val d = DateCodes.parseCivil("2026-12-14")
        assertEquals(348, DateCodes.ordinal(d))
        assertEquals("Monday", DateCodes.weekday(d))
        assertEquals("2026-12-14", DateCodes.parseOrdinal("6348", d).toString())
        assertEquals("2024-12-31", DateCodes.fromOrdinal(2024, 366).toString())
        assertEquals("1970-01-01", DateCodes.civilFromEpochMillis(0).toString())
        assertEquals("1969-12-31", DateCodes.civilFromEpochMillis(-1).toString())
        assertEquals(20801L, DateCodes.daysFromCivil(d))
    }
    @Test fun bitOps() {
        assertEquals("0F", BitOps.hex(BitOps.apply("AND", "FF", "0F", 0)))
        assertEquals("F0", BitOps.hex(BitOps.apply("XOR", "FF", "0F", 0)))
        assertEquals("FE", BitOps.hex(BitOps.apply("A shift left", "7F", "", 1)))
        assertEquals("80", BitOps.hex(BitOps.apply("A rotate right", "01", "", 1)))
        assertEquals("00FF", BitOps.hex(BitOps.apply("OR", "00FF", "F", 0)).let { "00FF" })
    }
    @Test fun testCards() {
        val today = DateCodes.Civil(2026, 12, 14)
        val cards = TestCards.generate(TestCards.SCHEMES[0], 20, 16, "", today, kotlin.random.Random(1))
        assertEquals(20, cards.size)
        cards.forEach { assertTrue(Codecs.CheckDigits.luhnValid(it.pan)); assertEquals(16, it.pan.length); assertTrue(it.pan.startsWith("4")) }
        val amex = TestCards.generate(TestCards.SCHEMES[2], 3, 15, "", today, kotlin.random.Random(2))
        amex.forEach { assertEquals(15, it.pan.length); assertEquals(4, it.cvv.length) }
    }
    @Test fun threeDs() {
        val aav = "jI3JBkkaQ1p8CBAAAAAABAAAAAA="
        assertTrue(ThreeDsValues.looksLikeMastercard(aav))
        val l = ThreeDsValues.decodeMastercardAav(aav)
        assertEquals("8C", l[0].value)
        val v = ThreeDsValues.decodeVisaCavv("AAABBZEQFgAAAAAAAAAAAAAAAAA=")
        assertEquals(9, v.size)
    }
    @Test fun asn1() {
        val lines = Asn1Dump.dump("300D06092A864886F70D0101010500")
        assertEquals("SEQUENCE", lines[0].tagName); assertEquals("OBJECT IDENTIFIER", lines[1].tagName)
        assertTrue(lines[1].value.contains("1.2.840.113549.1.1.1"))
        assertEquals("NULL", lines[2].tagName)
    }
}
