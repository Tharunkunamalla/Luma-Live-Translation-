package app.luma.lens

import android.content.*
import android.media.projection.MediaProjectionManager
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.*
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.*
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import com.google.mlkit.nl.translate.TranslateLanguage
import java.util.Locale

private val Context.preferences by preferencesDataStore("lens")
private val targetKey = stringPreferencesKey("target")
private val gold = Color(0xFFFFDA9C)
private val orchid = Color(0xFFE4BCDB)
private val ink = Color(0xFF161216)
private fun name(code: String) = if (code == "auto") "Auto detect" else
    Locale.forLanguageTag(code).let { it.getDisplayLanguage(it).replaceFirstChar { c -> c.titlecase() } }

class MainActivity : ComponentActivity() {
    private var source by mutableStateOf("auto")
    private var target by mutableStateOf("en")
    private var notice by mutableStateOf("")
    private val capture = registerForActivityResult(StartActivityForResult()) {
        val data = it.data
        if (it.resultCode != RESULT_OK || data == null) notice = "Screen sharing cancelled."
        else {
            startForegroundService(Intent(this, LensService::class.java)
                .putExtra("grant", data).putExtra("from", source).putExtra("to", target))
            moveTaskToBack(true)
        }
    }
    private fun requestScreen() {
        val manager = getSystemService(MediaProjectionManager::class.java)
        if (manager == null) notice = "Screen sharing unavailable."
        else capture.launch(manager.createScreenCaptureIntent())
    }
    private val overlay = registerForActivityResult(StartActivityForResult()) {
        if (Settings.canDrawOverlays(this)) requestScreen()
        else notice = "Allow display over other apps to use the floating lens."
    }

    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        source = savedInstanceState?.getString("from") ?: source
        target = savedInstanceState?.getString("to") ?: target
        setContent {
            val scope = rememberCoroutineScope()
            var picker by remember { mutableStateOf("") }
            var sample by rememberSaveable { mutableStateOf(false) }
            var motion by rememberSaveable { mutableStateOf(true) }
            LaunchedEffect(Unit) {
                if (savedInstanceState == null) target = preferences.data.first()[targetKey] ?: "en"
            }
            MaterialTheme(colorScheme = darkColorScheme(primary = gold, background = ink,
                surface = Color(0xFF211921), onPrimary = ink, onSurface = Color(0xFFF6F0E6))) {
                Column(Modifier.fillMaxSize().background(ink).safeDrawingPadding()
                    .verticalScroll(rememberScrollState()).padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(15.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Text("luma", fontFamily = FontFamily.Serif, fontSize = 32.sp, modifier = Modifier.weight(1f))
                        TextButton({ motion = !motion }) { Text(if (motion) "Motion on" else "Motion off") }
                    }
                    val phase = if (motion) rememberInfiniteTransition(label = "orbit")
                        .animateFloat(0f, 360f, infiniteRepeatable(tween(30000, easing = LinearEasing)), label = "lens").value else 0f
                    Canvas(Modifier.size(204.dp)) {
                        repeat(45) { i ->
                            rotate(phase + i * 4f) {
                                drawOval(if (i < 23) orchid else gold,
                                    Offset(size.width*.04f, size.height*.26f),
                                    Size(size.width*.92f, size.height*.48f), alpha=.58f, style=Stroke(1.3f))
                            }
                        }
                        drawCircle(gold, 7.dp.toPx(), style = Stroke(2.dp.toPx()))
                    }
                    Text("S C R E E N   T E X T", color = orchid, fontFamily = FontFamily.Monospace)
                    Text("Caption lens", fontFamily = FontFamily.Serif, fontSize = 39.sp)
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        TextButton({ picker = "Source" }, Modifier.weight(1f)) { Text(name(source)) }
                        TextButton({
                            val old = source
                            source = target
                            target = old
                            scope.launch { preferences.edit { it[targetKey] = target } }
                        }, enabled = source != "auto" && target in sources) { Text("⇄") }
                        TextButton({ picker = "Target" }, Modifier.weight(1f)) { Text(name(target)) }
                    }
                    Text("Choose an app with visible Latin-script captions. Open your content, tap Select area and draw on the preview. Only the selected area goes to on-device OCR. Stop anytime in the overlay or notification.", color = orchid)
                    if (notice.isNotEmpty()) Text(notice, color = gold)
                    Button({
                        notice = ""
                        if (Settings.canDrawOverlays(this@MainActivity)) requestScreen()
                        else overlay.launch(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
                    }, Modifier.fillMaxWidth().heightIn(min = 58.dp)) { Text("Select caption area") }
                    TextButton({ sample = true }) { Text("Try a sample") }
                    Models(source,target) {
                        source="auto"
                        target="en"
                        motion=true
                        scope.launch { preferences.edit { it.clear() } }
                    }
                    Inputs(source,target)
                    Text("The lens downloads models on first use. It uses no microphone and saves no caption history.", fontSize = 13.sp)
                }
                if (sample) AlertDialog(onDismissRequest = { sample = false },
                    title = { Text("Sample · French → English") },
                    text = { Column {
                        Text("Le dernier train part à minuit.", Modifier.border(1.dp, gold).padding(14.dp))
                        Text("The last train leaves at midnight.", Modifier.padding(14.dp), color = gold)
                    } }, confirmButton = { TextButton({ sample = false }) { Text("Done") } })
                if (picker.isNotEmpty()) ModalBottomSheet(onDismissRequest = { picker = "" }) {
                    var query by remember { mutableStateOf("") }
                    OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth().padding(16.dp),
                        label = { Text("$picker language") })
                    Column(Modifier.verticalScroll(rememberScrollState()).padding(16.dp)) {
                        val codes = if (picker == "Source") listOf("auto") + sources
                            else (listOf(target, "en","te","hi") + TranslateLanguage.getAllLanguages()).distinct()
                        codes.filter { (name(it) + " " + Locale.forLanguageTag(it).getDisplayLanguage(Locale.ENGLISH)).contains(query,true) }
                            .forEach { code ->
                                TextButton({
                                    if (picker == "Source") source = code else {
                                        target = code
                                        scope.launch { preferences.edit { it[targetKey] = code } }
                                    }
                                    picker = ""
                                }, Modifier.fillMaxWidth()) { Text(name(code)) }
                            }
                    }
                }
            }
        }
    }
    private val sources = listOf("fr","en","es","it","de","pt","nl","tr","pl","id","vi")
    override fun onSaveInstanceState(outState: Bundle) {
        outState.putString("from", source)
        outState.putString("to", target)
        super.onSaveInstanceState(outState)
    }
}
