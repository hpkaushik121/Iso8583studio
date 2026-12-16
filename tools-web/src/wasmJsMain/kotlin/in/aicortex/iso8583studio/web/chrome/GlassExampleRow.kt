package `in`.aicortex.iso8583studio.web.chrome

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.MaterialTheme
import androidx.compose.material.Text
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Science
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import `in`.aicortex.iso8583studio.samples.TestPans
import `in`.aicortex.iso8583studio.samples.ToolShare
import `in`.aicortex.iso8583studio.web.LocalToolSession
import `in`.aicortex.iso8583studio.web.WebBridge
import `in`.aicortex.iso8583studio.web.theme.Glass

private enum class ShareStatus { NONE, COPIED, REAL_PAN, TOO_LONG }

/**
 * The row above a tool's form in the browser: "Load example", "Copy share link", the label that
 * marks an untouched example, and what a share link does with the inputs. Drawn for the tools
 * that have an example (ToolSamples); the desktop chrome has no counterpart.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun GlassExampleRow() {
    val session = LocalToolSession.current ?: return
    val c = Glass.colors
    val clipboard = LocalClipboardManager.current
    var status by remember(session) { mutableStateOf(ShareStatus.NONE) }
    val caption = MaterialTheme.typography.caption

    Column(modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            GlassButton("Load example", onClick = session.loadExample, icon = Icons.Default.Science, primary = false)
            GlassButton(
                "Copy share link", icon = Icons.Default.Link, primary = false,
                onClick = {
                    val fields = session.inputs.snapshot()
                    val link = ToolShare.link(WebBridge.origin(), session.inputs.toolId, fields)
                    status = when {
                        // A card number outside the published test ranges never goes into a link.
                        TestPans.offending(fields).isNotEmpty() -> ShareStatus.REAL_PAN
                        link == null -> ShareStatus.TOO_LONG
                        else -> {
                            clipboard.setText(AnnotatedString(link))
                            WebBridge.postShareLinkCopy(session.inputs.toolId)
                            ShareStatus.COPIED
                        }
                    }
                },
            )
            if (session.inputs.showsExample) {
                Text("Example data, replace with yours", style = caption, color = c.tealHi, modifier = Modifier.align(Alignment.CenterVertically))
            }
        }
        when (status) {
            ShareStatus.COPIED -> Text("Share link copied. Opening it fills this tool with the same inputs.", style = caption, color = c.greenHi)
            ShareStatus.REAL_PAN -> Text("No link made: the PAN is not a test card number. Use one from a test range, such as 4111 1111 1111 1111.", style = caption, color = c.redHi)
            ShareStatus.TOO_LONG -> Text("No link made: the inputs are too long to fit in a link.", style = caption, color = c.redHi)
            ShareStatus.NONE -> Unit
        }
        Text("A share link holds the inputs in the URL fragment, which never reaches a server.", style = caption, color = c.muted)
        Text("Only share test keys. Never share live keys or real PANs.", style = caption, color = c.amberHi)
    }
}
