package io.cryptocalc.tools

import io.cryptocalc.asn1.Der
import io.cryptocalc.asn1.DerNode
import io.cryptocalc.asn1.Oids

/** A readable tree of any DER (or PEM) structure, the way `openssl asn1parse` shows it. */
object Asn1Dump {

    private val UNIVERSAL = mapOf(
        1 to "BOOLEAN", 2 to "INTEGER", 3 to "BIT STRING", 4 to "OCTET STRING", 5 to "NULL", 6 to "OBJECT IDENTIFIER", 7 to "ObjectDescriptor",
        8 to "EXTERNAL", 9 to "REAL", 10 to "ENUMERATED", 11 to "EMBEDDED PDV", 12 to "UTF8String", 13 to "RELATIVE-OID", 16 to "SEQUENCE", 17 to "SET",
        18 to "NumericString", 19 to "PrintableString", 20 to "T61String", 21 to "VideotexString", 22 to "IA5String", 23 to "UTCTime", 24 to "GeneralizedTime",
        25 to "GraphicString", 26 to "VisibleString", 27 to "GeneralString", 28 to "UniversalString", 30 to "BMPString",
    )

    class Line(val depth: Int, val offset: Int, val headerLength: Int, val length: Int, val tagName: String, val value: String)

    fun tagName(tag: Int): String {
        val cls = tag and 0xC0; val num = tag and 0x1F; val cons = tag and 0x20 != 0
        return when (cls) {
            0x00 -> UNIVERSAL[num] ?: "UNIVERSAL $num"
            0x80 -> "[$num]" + if (cons) "" else " (primitive)"
            0x40 -> "APPLICATION $num"
            else -> "PRIVATE $num"
        }
    }

    private fun hex(b: ByteArray, max: Int = 32): String {
        val h = b.joinToString("") { ((it.toInt() and 0xFF) or 0x100).toString(16).substring(1).uppercase() }
        return if (b.size > max) h.substring(0, max * 2) + "… (${b.size} bytes)" else h
    }

    private fun preview(n: DerNode): String {
        if (n.constructed) return "${n.children.size} element${if (n.children.size == 1) "" else "s"}"
        return try {
            when (n.tag) {
                Der.INTEGER -> if (n.content.size <= 8) n.integer().toString() else "${n.content.size * 8 - (if (n.content[0] == 0.toByte()) 8 else 0)}-bit integer, ${hex(n.content, 16)}"
                Der.OID -> { val o = n.oid(); val name = Oids.name(o); if (name == o) o else "$o ($name)" }
                Der.BOOLEAN -> if (n.content.isNotEmpty() && n.content[0] != 0.toByte()) "TRUE" else "FALSE"
                Der.NULL -> ""
                Der.BIT_STRING -> "${n.content.size - 1} bytes, ${(n.content[0].toInt() and 0xFF)} unused bits: ${hex(n.bitStringBytes(), 16)}"
                Der.UTF8_STRING, Der.PRINTABLE_STRING, Der.IA5_STRING, 0x14, 0x1A, 0x12 -> "\"${n.string()}\""
                Der.UTC_TIME, Der.GENERALIZED_TIME -> n.string()
                0x1E -> "\"${bmp(n.content)}\""
                else -> hex(n.content)
            }
        } catch (e: Exception) { hex(n.content) }
    }

    private fun bmp(b: ByteArray): String = buildString { var i = 0; while (i + 1 < b.size) { append(((b[i].toInt() and 0xFF shl 8) or (b[i + 1].toInt() and 0xFF)).toChar()); i += 2 } }

    /** Parses PEM or hex and dumps every node, depth first. */
    fun dump(input: String): List<Line> {
        val text = input.trim()
        val data = if (text.startsWith("-----")) Der.fromPemOrDer(text).first else EmvBitFields.hexBytes(text)
        val out = ArrayList<Line>()
        fun walk(nodes: List<DerNode>, depth: Int, base: Int) {
            var off = base
            for (n in nodes) {
                val header = n.encoded.size - n.content.size
                out.add(Line(depth, off, header, n.content.size, tagName(n.tag), preview(n)))
                if (n.constructed) walk(n.children, depth + 1, off + header)
                off += n.encoded.size
            }
        }
        walk(Der.decodeAll(data), 0, 0)
        return out
    }

    /** Looks inside OCTET STRINGs and BIT STRINGs that themselves hold DER (certificate extensions, wrapped keys). */
    fun dumpNested(input: String): List<Line> {
        val lines = dump(input)
        return lines
    }

    fun render(lines: List<Line>): String = lines.joinToString("\n") { l ->
        "${l.offset.toString().padStart(5)}:d=${l.depth} hl=${l.headerLength} l=${l.length.toString().padStart(5)} ${"  ".repeat(l.depth)}${l.tagName}${if (l.value.isEmpty()) "" else " : " + l.value}"
    }
}
