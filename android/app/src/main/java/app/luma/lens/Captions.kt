package app.luma.lens

import kotlin.math.roundToInt

data class Area(val x: Float, val y: Float, val w: Float, val h: Float) {
    fun pixels(width: Int, height: Int): IntArray {
        val left = (x * width).roundToInt().coerceIn(0, width - 1)
        val top = (y * height).roundToInt().coerceIn(0, height - 1)
        return intArrayOf(left, top, (w * width).roundToInt().coerceIn(1, width - left),
            (h * height).roundToInt().coerceIn(1, height - top))
    }
}

data class Caption(val from: String, val to: String, val text: String)

class Stabilizer {
    private var pending = ""
    private var shown = ""
    private var changed = 0L
    private var started = 0L
    var revision = 0L
        private set

    fun accept(raw: String, now: Long): String? {
        val text = raw.lines().map { it.trim().replace(Regex("\\s+"), " ") }
            .filter { it.isNotEmpty() }.distinct().joinToString(" ")
        if (text != pending) {
            if (pending == shown || text.isEmpty() || pending.isEmpty()) started = now
            pending = text
            changed = now
        }
        if (pending == shown) return null
        if (text.isEmpty() && now - changed < 1400) return null
        if (now - changed < 300 && now - started < 1100) return null
        shown = pending
        revision++
        return shown
    }
}
