package io.cryptocalc.tools

/** Bitwise arithmetic on hex strings of any length, as key-variant and mask work needs it. */
object BitOps {

    val OPERATIONS = listOf("AND", "OR", "XOR", "NOT A", "A shift left", "A shift right", "A rotate left", "A rotate right")

    private fun bytes(hex: String, label: String): ByteArray {
        val h = hex.filter { !it.isWhitespace() }
        require(h.isNotEmpty()) { "$label is empty" }
        return EmvBitFields.hexBytes(if (h.length % 2 == 1) "0$h" else h)
    }

    fun hex(b: ByteArray) = b.joinToString("") { ((it.toInt() and 0xFF) or 0x100).toString(16).substring(1).uppercase() }
    fun binary(b: ByteArray) = b.joinToString(" ") { ((it.toInt() and 0xFF) or 0x100).toString(2).substring(1) }

    private fun pad(a: ByteArray, b: ByteArray): Pair<ByteArray, ByteArray> {
        val n = maxOf(a.size, b.size)
        return ByteArray(n - a.size) + a to ByteArray(n - b.size) + b
    }

    /** Applies [op] to [aHex] and, for the binary operations, [bHex]; [count] is the shift or rotate in bits. */
    fun apply(op: String, aHex: String, bHex: String, count: Int): ByteArray {
        val a = bytes(aHex, "Operand A")
        return when (op) {
            "AND", "OR", "XOR" -> {
                val (x, y) = pad(a, bytes(bHex, "Operand B"))
                ByteArray(x.size) { i -> val p = x[i].toInt() and 0xFF; val q = y[i].toInt() and 0xFF; (when (op) { "AND" -> p and q; "OR" -> p or q; else -> p xor q }).toByte() }
            }
            "NOT A" -> ByteArray(a.size) { (a[it].toInt().inv() and 0xFF).toByte() }
            "A shift left" -> shift(a, count)
            "A shift right" -> shift(a, -count)
            "A rotate left" -> rotate(a, count)
            "A rotate right" -> rotate(a, -count)
            else -> throw IllegalArgumentException("Unknown operation")
        }
    }

    private fun toBits(a: ByteArray) = BooleanArray(a.size * 8) { i -> (a[i / 8].toInt() shr (7 - i % 8)) and 1 == 1 }
    private fun fromBits(bits: BooleanArray) = ByteArray(bits.size / 8) { i -> var v = 0; for (k in 0 until 8) v = (v shl 1) or (if (bits[i * 8 + k]) 1 else 0); v.toByte() }

    /** Positive [n] shifts left, negative shifts right; width is preserved, bits fall off the end. */
    fun shift(a: ByteArray, n: Int): ByteArray {
        val bits = toBits(a); val out = BooleanArray(bits.size)
        for (i in bits.indices) { val src = i + n; if (src in bits.indices) out[i] = bits[src] }
        return fromBits(out)
    }

    fun rotate(a: ByteArray, n: Int): ByteArray {
        val bits = toBits(a); val w = bits.size; val out = BooleanArray(w)
        for (i in bits.indices) out[i] = bits[(((i + n) % w) + w) % w]
        return fromBits(out)
    }

    fun popCount(b: ByteArray) = b.sumOf { (it.toInt() and 0xFF).countOneBits() }
}
