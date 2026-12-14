package io.cryptocalc.tools

/**
 * The date forms payment messages use: ordinal ("Julian") dates YDDD, YYDDD
 * and YYYYDDD, the ISO 8583 date fields (MMDD, YYMM, YYMMDD, MMDDhhmmss) and
 * plain calendar dates. Pure arithmetic on the proleptic Gregorian calendar,
 * no platform date library.
 */
object DateCodes {

    internal fun floorDiv(a: Long, b: Long): Long { val q = a / b; return if ((a % b != 0L) && ((a < 0) != (b < 0))) q - 1 else q }
    internal fun floorMod(a: Long, b: Long): Long = a - floorDiv(a, b) * b

    class Civil(val year: Int, val month: Int, val day: Int) {
        override fun toString() = "${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}"
    }

    fun isLeap(y: Int) = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
    private val CUM = intArrayOf(0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)
    fun daysInMonth(y: Int, m: Int) = when (m) { 2 -> if (isLeap(y)) 29 else 28; 4, 6, 9, 11 -> 30; else -> 31 }
    fun daysInYear(y: Int) = if (isLeap(y)) 366 else 365

    /** Day of year, 1 to 366. */
    fun ordinal(d: Civil): Int = CUM[d.month - 1] + d.day + (if (d.month > 2 && isLeap(d.year)) 1 else 0)

    fun fromOrdinal(year: Int, ordinal: Int): Civil {
        require(ordinal in 1..daysInYear(year)) { "Day $ordinal is outside year $year (1 to ${daysInYear(year)})" }
        var m = 1; var left = ordinal
        while (left > daysInMonth(year, m)) { left -= daysInMonth(year, m); m++ }
        return Civil(year, m, left)
    }

    /** Days since 1970-01-01 (Howard Hinnant's days_from_civil). */
    fun daysFromCivil(d: Civil): Long {
        val y = (if (d.month <= 2) d.year - 1 else d.year).toLong()
        val era = (if (y >= 0) y else y - 399) / 400
        val yoe = y - era * 400
        val mp = (d.month + 9) % 12
        val doy = (153 * mp + 2) / 5 + d.day - 1
        val doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
        return era * 146097 + doe - 719468
    }

    fun civilFromDays(z0: Long): Civil {
        val z = z0 + 719468
        val era = (if (z >= 0) z else z - 146096) / 146097
        val doe = z - era * 146097
        val yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365
        val y = yoe + era * 400
        val doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
        val mp = (5 * doy + 2) / 153
        val d = (doy - (153 * mp + 2) / 5 + 1).toInt()
        val m = (if (mp < 10) mp + 3 else mp - 9).toInt()
        return Civil((if (m <= 2) y + 1 else y).toInt(), m, d)
    }

    fun civilFromEpochMillis(ms: Long): Civil = civilFromDays(floorDiv(ms, 86_400_000L))

    val WEEKDAYS = listOf("Thursday", "Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday")
    fun weekday(d: Civil): String = WEEKDAYS[floorMod(daysFromCivil(d), 7L).toInt()]

    fun parseCivil(s: String): Civil {
        val m = Regex("""^(\d{4})-?(\d{2})-?(\d{2})$""").find(s.trim()) ?: throw IllegalArgumentException("Enter a date as YYYY-MM-DD or YYYYMMDD")
        val (y, mo, d) = m.destructured
        val c = Civil(y.toInt(), mo.toInt(), d.toInt())
        require(c.month in 1..12 && c.day in 1..daysInMonth(c.year, c.month)) { "Not a calendar date" }
        return c
    }

    /** YDDD (century and decade from [reference]), YYDDD (century from [reference]) or YYYYDDD. */
    fun parseOrdinal(s: String, reference: Civil): Civil {
        val t = s.trim()
        require(t.all { it.isDigit() }) { "Ordinal dates are digits only: YDDD, YYDDD or YYYYDDD" }
        return when (t.length) {
            4 -> { val y = (reference.year / 10) * 10 + t.substring(0, 1).toInt(); fromOrdinal(y, t.substring(1).toInt()) }
            5 -> { val y = (reference.year / 100) * 100 + t.substring(0, 2).toInt(); fromOrdinal(y, t.substring(2).toInt()) }
            7 -> fromOrdinal(t.substring(0, 4).toInt(), t.substring(4).toInt())
            else -> throw IllegalArgumentException("Ordinal dates are YDDD, YYDDD or YYYYDDD")
        }
    }

    /** Every form of one date, for the result panel. */
    fun forms(d: Civil): List<Pair<String, String>> {
        val ddd = ordinal(d).toString().padStart(3, '0')
        val yy = (d.year % 100).toString().padStart(2, '0')
        val mm = d.month.toString().padStart(2, '0'); val dd = d.day.toString().padStart(2, '0')
        return listOf(
            "Calendar date" to "$d (${weekday(d)})",
            "YDDD (Visa / Mastercard clearing)" to "${d.year % 10}$ddd",
            "YYDDD" to "$yy$ddd",
            "YYYYDDD (ISO 8601 ordinal)" to "${d.year}$ddd",
            "Day of year" to "${ordinal(d)} of ${daysInYear(d.year)}",
            "ISO 8583 DE 13 / DE 15 (MMDD)" to "$mm$dd",
            "ISO 8583 DE 14 expiry (YYMM)" to "$yy$mm",
            "ISO 8583 DE 73 action date (YYMMDD)" to "$yy$mm$dd",
            "EMV tag 9A (YYMMDD)" to "$yy$mm$dd",
            "Days since 1970-01-01" to daysFromCivil(d).toString(),
        )
    }
}
