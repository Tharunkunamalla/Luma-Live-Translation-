package app.luma.lens

import android.content.Intent
import android.net.Uri
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.media3.common.*
import androidx.media3.common.text.CueGroup
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import kotlinx.coroutines.*

@Composable
fun Inputs(source: String, target: String) {
    val context = LocalContext.current
    var mode by remember { mutableStateOf("") }
    var video by remember { mutableStateOf<Uri?>(null) }
    var error by remember { mutableStateOf("") }
    var line by remember { mutableStateOf("") }
    val camera = rememberLauncherForActivityResult(RequestPermission()) {
        if (it) mode="Camera" else error="Camera permission declined"
    }
    val file = rememberLauncherForActivityResult(GetContent()) {
        if (it!=null) { video=it; mode="Video" }
    }
    val speech = rememberLauncherForActivityResult(StartActivityForResult()) {
        line=it.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull().orEmpty()
        if(line.isEmpty()) error="No speech returned"
    }
    Text("Input lab · debug only")
    if(mode.isEmpty()) Row {
        TextButton({ error=""; camera.launch(android.Manifest.permission.CAMERA) }) { Text("Camera") }
        TextButton({ error=""; mode="Voice" }) { Text("Voice") }
        TextButton({ error=""; file.launch("video/*") }) { Text("Video") }
    } else key(mode) {
        val engine=remember { Engine() }
        DisposableEffect(Unit) { onDispose { engine.close() } }
        var translated by remember { mutableStateOf("") }
        LaunchedEffect(line,source,target) {
            translated=""
            if(line.isNotBlank()) {
                try { translated=engine.translate(line,source,target).text }
                catch(e: CancellationException) { throw e }
                catch(_: Exception) { translated="Check language and model download." }
            }
        }
        when(mode) {
            "Camera" -> Scan(engine,{ line=it },{ error=it })
            "Video" -> Movie(requireNotNull(video)) { line=it }
            "Voice" -> {
                Text("Use only with consent. Your system speech provider may send audio online. Auto uses the device language for speech.")
                Button({
                    error=""
                    val intent=Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    if(source!="auto") intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,source)
                    try { speech.launch(intent) }
                    catch(_: android.content.ActivityNotFoundException) { error="No system speech provider" }
                }) { Text("Speak once") }
            }
        }
        SelectionContainer { Column { Text(line); Text(translated,color=MaterialTheme.colorScheme.primary) } }
        TextButton({ line=""; error=""; mode=""; video=null }) { Text("Close $mode") }
    }
    if(error.isNotBlank()) Text(error)
}

@Composable
private fun Scan(engine: Engine, result: (String)->Unit, fail: (String)->Unit) {
    val ctx=LocalContext.current
    val owner=LocalLifecycleOwner.current
    val view=remember { PreviewView(ctx).apply { implementationMode=PreviewView.ImplementationMode.COMPATIBLE } }
    var camera by remember { mutableStateOf<Camera?>(null) }
    var torch by remember { mutableStateOf(false) }
    var frozen by remember { mutableStateOf(false) }
    var zoom by remember { mutableFloatStateOf(0f) }
    DisposableEffect(owner) {
        val future=ProcessCameraProvider.getInstance(ctx)
        val preview=Preview.Builder().build().apply { setSurfaceProvider(view.surfaceProvider) }
        var provider: ProcessCameraProvider?=null
        var disposed=false
        future.addListener({
            if(!disposed) try {
                val client=future.get()
                provider=client
                camera=client.bindToLifecycle(owner,CameraSelector.DEFAULT_BACK_CAMERA,preview)
            } catch(_: Exception) { fail("Camera unavailable") }
        },ctx.mainExecutor)
        onDispose { disposed=true; provider?.unbind(preview) }
    }
    AndroidView({view},Modifier.fillMaxWidth().height(220.dp))
    Slider(zoom,{zoom=it; camera?.cameraControl?.setLinearZoom(it)})
    Row {
        TextButton({torch=!torch; camera?.cameraControl?.enableTorch(torch)},
            enabled=camera?.cameraInfo?.hasFlashUnit()==true) { Text("Torch") }
        TextButton({ frozen=!frozen }) { Text(if(frozen) "Resume" else "Freeze text") }
    }
    LaunchedEffect(frozen) {
        val stable=Stabilizer()
        while(isActive && !frozen) {
            delay(420)
            val picture=view.bitmap ?: continue
            try {
                stable.accept(engine.read(picture),android.os.SystemClock.elapsedRealtime())?.let(result)
            } catch(e: CancellationException) { throw e }
            catch(_: Exception) { fail("Unable to scan frame"); break }
        }
    }
}

@Composable
private fun Movie(uri: Uri, result: (String)->Unit) {
    val context=LocalContext.current
    val player=remember(uri) { ExoPlayer.Builder(context).build() }
    DisposableEffect(player) {
        val listener=object: Player.Listener {
            override fun onCues(cueGroup: CueGroup) {
                result(cueGroup.cues.mapNotNull { it.text }.joinToString(" "))
            }
            override fun onPlayerError(error: PlaybackException) { result("") }
        }
        player.addListener(listener)
        player.setMediaItem(MediaItem.fromUri(uri))
        player.prepare()
        onDispose { player.removeListener(listener); player.release() }
    }
    AndroidView({ PlayerView(it).also { view -> view.player=player } },Modifier.fillMaxWidth().height(220.dp))
    Text("Embedded text tracks only. For burned-in subtitles, use the screen lens over your player.")
}
