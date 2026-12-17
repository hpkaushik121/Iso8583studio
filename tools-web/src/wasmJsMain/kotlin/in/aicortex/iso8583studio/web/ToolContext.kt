package `in`.aicortex.iso8583studio.web

import androidx.compose.runtime.staticCompositionLocalOf
import `in`.aicortex.iso8583studio.samples.ToolInputs
import `in`.aicortex.iso8583studio.tools.ToolCategory
import `in`.aicortex.iso8583studio.tools.WebTool

/** The tool being shown, for the chrome's title row, badge and banner. Null on the home screen. */
val LocalToolContext = staticCompositionLocalOf<WebTool?> { null }

/** The category tree control: shows or hides the tree beside the content, or opens it as a drawer when the shell is narrow. */
data class BrowseTools(val shown: Boolean, val toggle: () -> Unit)

/** Provided by the shell; null only outside it (tests). */
val LocalBrowseTools = staticCompositionLocalOf<BrowseTools?> { null }

/**
 * The inputs of the open tool and what the chrome's example row can do with them. Null on the
 * home screen and for a tool that has no example yet.
 */
class ToolSession(val inputs: ToolInputs, val loadExample: () -> Unit)

val LocalToolSession = staticCompositionLocalOf<ToolSession?> { null }

/** Short badge for a category, as the site's panels show it. */
fun ToolCategory.badge(): String = when (this) {
    ToolCategory.EMV -> "EMV"
    ToolCategory.CIPHER -> "CRYPTO"
    ToolCategory.KEYS -> "KEYS"
    ToolCategory.PIN -> "PIN"
    ToolCategory.CARD_VALIDATION -> "CARD"
    ToolCategory.DUKPT -> "DUKPT"
    ToolCategory.MAC -> "MAC"
    ToolCategory.CONVERTERS -> "CONVERT"
}
