package io.cryptocalc.tools

import io.cryptocalc.codec.Codecs
import kotlin.random.Random

/**
 * Luhn-valid test card numbers. The numbers are random behind a scheme prefix
 * or a BIN you give; they pass the check-digit test and nothing else, which is
 * what a test host, a parser or a UI needs. They are not real accounts.
 */
object TestCards {

    class Scheme(val name: String, val prefixes: List<String>, val lengths: List<Int>, val cvvLength: Int = 3)

    val SCHEMES = listOf(
        Scheme("Visa", listOf("4"), listOf(16, 13, 19)),
        Scheme("Mastercard", listOf("51", "52", "53", "54", "55", "2221", "2320", "2420", "2520", "2620", "2720"), listOf(16)),
        Scheme("American Express", listOf("34", "37"), listOf(15), cvvLength = 4),
        Scheme("Discover", listOf("6011", "644", "645", "646", "647", "648", "649", "65"), listOf(16, 19)),
        Scheme("Diners Club", listOf("36", "38", "300", "301", "302", "303", "304", "305"), listOf(14, 16)),
        Scheme("JCB", listOf("3528", "3529", "353", "354", "355", "356", "357", "358"), listOf(16, 19)),
        Scheme("UnionPay", listOf("62"), listOf(16, 19)),
        Scheme("RuPay", listOf("60", "65", "81", "82", "508"), listOf(16)),
        Scheme("Maestro", listOf("5018", "5020", "5038", "6304", "6759", "6761", "6762", "6763"), listOf(16, 19, 13)),
        Scheme("Custom BIN", emptyList(), listOf(16)),
    )

    class Card(val pan: String, val expiry: String, val cvv: String, val scheme: String)

    /** One PAN: [prefix] then random digits to [length] minus one, then the Luhn digit. */
    fun pan(prefix: String, length: Int, random: Random = Random.Default): String {
        require(prefix.all { it.isDigit() }) { "The BIN or prefix must be digits" }
        require(length in 12..19) { "PAN length is 12 to 19 digits" }
        require(prefix.length < length) { "The prefix is longer than the PAN" }
        val body = StringBuilder(prefix)
        while (body.length < length - 1) body.append(random.nextInt(10))
        return body.toString() + Codecs.CheckDigits.luhn(body.toString())
    }

    /**
     * [count] cards for [scheme] (or [customPrefix] when the scheme is "Custom BIN"),
     * each with a random expiry 1 to 4 years after [today] (YYMM) and a random CVV.
     */
    fun generate(scheme: Scheme, count: Int, length: Int, customPrefix: String, today: DateCodes.Civil, random: Random = Random.Default): List<Card> {
        require(count in 1..1000) { "Generate between 1 and 1000 cards" }
        return List(count) {
            val prefix = if (scheme.prefixes.isEmpty()) customPrefix else scheme.prefixes[random.nextInt(scheme.prefixes.size)]
            val months = 12 + random.nextInt(37)
            var y = today.year; var m = today.month + months
            while (m > 12) { m -= 12; y++ }
            val expiry = (y % 100).toString().padStart(2, '0') + m.toString().padStart(2, '0')
            val cvv = (1..scheme.cvvLength).joinToString("") { random.nextInt(10).toString() }
            Card(pan(prefix, length, random), expiry, cvv, scheme.name)
        }
    }

    fun schemeOf(pan: String): String? = SCHEMES.firstOrNull { s -> s.prefixes.any { pan.startsWith(it) } }?.name
}
