package `in`.aicortex.iso8583studio.logging

import androidx.compose.material.MaterialTheme
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.runDesktopComposeUiTest
import `in`.aicortex.iso8583studio.ui.screens.hostSimulator.LogPanelWithAutoScroll
import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue

/**
 * Composes the real log panel over a real on-disk history.
 *
 * The panel shows the bounded live tail, not the on-disk history: text selection needs every
 * visible line resident at once, so the windowed disk reader is not what it renders. The history
 * is only what the truncation notice points at. This test pins that contract down: the tail is on
 * screen and followed to its newest row, older entries that exist only on disk are not rendered,
 * and the cut is announced rather than silent.
 */
@OptIn(ExperimentalTestApi::class)
class LogPanelUiTest {

    private fun entry(i: Int) = LogEntry(
        timestamp = "12:00:00.000",
        type = LogType.TRANSACTION,
        message = "row marker $i",
        details = "detail for $i",
        source = "Test"
    )

    private fun rendered(test: androidx.compose.ui.test.ComposeUiTest, text: String) =
        test.onAllNodesWithText(text, substring = true).fetchSemanticsNodes().isNotEmpty()

    @Test
    fun `panel shows the live tail and leaves older entries to the on-disk history`() {
        val dir = Files.createTempDirectory("logpanel").toFile()
        val file = File(dir, "logs.txt")
        val total = 2_000
        val cap = 200
        try {
            // Everything goes to disk; only the last [cap] entries are in the live buffer.
            val history = LogHistory.of(file.path, 10)!!
            history.start()
            repeat(total) { history.append(entry(it)) }
            history.refresh()
            val live = mutableStateListOf<LogEntry>().apply {
                addAll((total - cap until total).map(::entry))
            }

            runDesktopComposeUiTest(width = 1400, height = 900) {
                setContent {
                    MaterialTheme {
                        LogPanelWithAutoScroll(
                            label = "Logs",
                            onClearClick = {},
                            logEntries = live,
                            history = history,
                            liveEntryCap = cap
                        )
                    }
                }
                waitForIdle()

                // The newest and the oldest entry of the tail are both part of what is shown.
                waitUntil(timeoutMillis = 30_000) { rendered(this, "row marker ${total - 1}") }
                assertTrue(rendered(this, "row marker ${total - cap}"), "the start of the live tail is missing")

                // Entries that are only on disk are not rendered.
                assertFalse(rendered(this, "row marker ${total - cap - 1}"), "an entry older than the live tail was rendered")

                // The cut is announced, and says the older entries still exist.
                assertTrue(rendered(this, "Showing the most recent $cap entries"), "no truncation notice")
                assertTrue(rendered(this, "older entries are kept in the log file"), "the notice does not mention the log file")
            }
        } finally {
            dir.deleteRecursively()
        }
    }
}
