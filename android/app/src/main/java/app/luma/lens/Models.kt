package app.luma.lens

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateRemoteModel
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

@Composable
fun Models(source: String, target: String, reset: ()->Unit) {
    var open by remember { mutableStateOf(false) }
    TextButton({open=!open}) { Text(if(open) "Close settings" else "Settings & offline languages") }
    if(!open) return
    val scope=rememberCoroutineScope()
    val manager=remember { RemoteModelManager.getInstance() }
    Text("Only language preferences are saved. Downloads use device storage. Auto detection may need another model.")
    for(code in listOf(source,target).distinct().filter { it!="auto" && it!="en" }) key(code) {
        val model=remember(code) { TranslateRemoteModel.Builder(code).build() }
        var status by remember { mutableStateOf("Checking…") }
        var busy by remember { mutableStateOf(false) }
        suspend fun check() {
            status=if(manager.isModelDownloaded(model).await()) "Installed" else "Available"
        }
        LaunchedEffect(code) { try { check() } catch(_: Exception) { status="Unavailable" } }
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween) {
            Text(code.uppercase()+" · "+status,Modifier.padding(top=12.dp))
            TextButton({
                scope.launch {
                    busy=true
                    try {
                        if(status=="Installed") manager.deleteDownloadedModel(model).await()
                        else manager.download(model, DownloadConditions.Builder().build()).await()
                        check()
                    } catch(_: Exception) { status="Retry" }
                    finally { busy=false }
                }
            },enabled=!busy && status!="Checking…") {
                Text(if(busy) "Working…" else if(status=="Installed") "Remove" else "Download")
            }
        }
    }
    TextButton({ reset(); open=false }) { Text("Reset preferences") }
}
