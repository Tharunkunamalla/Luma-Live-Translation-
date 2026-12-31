package app.luma.lens

import android.app.*
import android.content.*
import android.content.pm.ServiceInfo
import android.content.res.Configuration
import android.graphics.*
import android.hardware.display.*
import android.media.Image
import android.media.ImageReader
import android.media.projection.*
import android.os.*
import android.provider.Settings
import android.widget.Toast
import kotlinx.coroutines.*
import java.nio.ByteBuffer

class LensService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val overlay by lazy { Overlay(this) { stopSelf() } }
    private val engine = Engine()
    private var projection: MediaProjection? = null
    private var display: VirtualDisplay? = null
    private var reader: ImageReader? = null
    private var session: Job? = null
    private var size = 0 to 0
    private var source = "auto"
    private var target = "en"
    private var registered = false
    private val lock = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) { stopSelf() }
    }
    private val callback = object : MediaProjection.Callback() {
        override fun onStop() { stopSelf() }
        override fun onCapturedContentResize(width: Int, height: Int) {
            if (size != (width to height) && display != null) resize(width,height)
        }
    }

    override fun onBind(intent: Intent) = null

    @Suppress("DEPRECATION")
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent == null || intent.action == "stop") {
            stopSelf()
            return START_NOT_STICKY
        }
        if (projection != null) return START_NOT_STICKY
        try {
            val manager = requireNotNull(getSystemService(NotificationManager::class.java))
            manager.createNotificationChannel(NotificationChannel("screen","Screen translation",NotificationManager.IMPORTANCE_LOW))
            val stop = PendingIntent.getService(this,0,Intent(this,LensService::class.java).setAction("stop"),
                PendingIntent.FLAG_IMMUTABLE)
            val notice = Notification.Builder(this,"screen").setSmallIcon(R.drawable.lens)
                .setContentTitle("Luma · Screen sharing active").setOngoing(true)
                .addAction(Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"Stop",stop).build()).build()
            startForeground(1,notice,ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
            val grant = requireNotNull(intent.getParcelableExtra<Intent>("grant"))
            source = intent.getStringExtra("from") ?: "auto"
            target = intent.getStringExtra("to") ?: "en"
            val mp = requireNotNull(requireNotNull(getSystemService(MediaProjectionManager::class.java))
                .getMediaProjection(Activity.RESULT_OK,grant))
            projection=mp
            mp.registerCallback(callback,Handler(mainLooper))
            registerReceiver(lock, IntentFilter(Intent.ACTION_SCREEN_OFF))
            registered=true
            val metrics = android.util.DisplayMetrics()
            requireNotNull(getSystemService(android.view.WindowManager::class.java)).defaultDisplay.getRealMetrics(metrics)
            resize(metrics.widthPixels, metrics.heightPixels)
        } catch (_: Exception) { fail() }
        return START_NOT_STICKY
    }

    private fun fail() {
        Toast.makeText(this,"Sharing ended. Check overlay access and try again.",Toast.LENGTH_LONG).show()
        stopSelf()
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (display == null) return
        if (Build.VERSION.SDK_INT < 34) {
            val m = android.util.DisplayMetrics()
            @Suppress("DEPRECATION")
            requireNotNull(getSystemService(android.view.WindowManager::class.java)).defaultDisplay.getRealMetrics(m)
            resize(m.widthPixels,m.heightPixels)
        } else preview()
    }

    private fun resize(w: Int,h: Int) {
        if (w <= 0 || h <= 0) return
        try {
            session?.cancel()
            size=w to h
            val old = reader
            val next = ImageReader.newInstance(w,h,PixelFormat.RGBA_8888,3)
            reader=next
            val dpi = resources.displayMetrics.densityDpi
            if (display == null) display = requireNotNull(projection!!.createVirtualDisplay(
                "Luma",w,h,dpi,DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,next.surface,null,null))
            else {
                display?.resize(w,h,dpi)
                display?.setSurface(next.surface)
            }
            old?.close()
            overlay.ready(::preview)
        } catch (_: Exception) { fail() }
    }

    private fun preview() {
        session?.cancel()
        overlay.clear()
        val input=reader ?: return
        session=scope.launch {
            try {
                // A paused video or a still slide may produce only one frame.
                // Wait for the controls to clear before taking the latest image.
                delay(480)
                val bitmap=withTimeoutOrNull(5000) {
                    withContext(Dispatchers.Default) {
                        var frame: Bitmap?=null
                        while (frame==null) {
                            delay(90)
                            frame=input.acquireLatestImage()?.use { it.crop(Area(0f,0f,1f,1f)) }
                        }
                        frame
                    }
                }
                if (bitmap==null) { fail(); return@launch }
                overlay.select(bitmap) { area ->
                    val (left,top,width,height)=area.pixels(bitmap.width,bitmap.height)
                    val first=Bitmap.createBitmap(bitmap,left,top,width,height)
                    overlay.panel(area,{ paused ->
                        session?.cancel()
                        if (paused) overlay.show("Paused","Luma") else read(area)
                    },::preview)
                    read(area,first)
                }
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { if (isActive) fail() }
        }
    }

    private fun Image.crop(area: Area): Bitmap {
        val (x,y,w,h)=area.pixels(width,height)
        val plane=planes.first()
        require(plane.pixelStride==4)
        val buffer=plane.buffer
        val packed=ByteBuffer.allocateDirect(w*h*4)
        repeat(h) { row ->
            val start=(row+y)*plane.rowStride+x*4
            buffer.limit(start+w*4)
            buffer.position(start)
            packed.put(buffer)
        }
        packed.flip()
        return Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888).also { it.copyPixelsFromBuffer(packed) }
    }

    private fun read(area: Area, initial: Bitmap? = null) {
        session?.cancel()
        val input=reader ?: return
        session=scope.launch {
            val filter=Stabilizer()
            var last: Bitmap?=initial
            var raw=""
            var idle=0
            var output: Job?=null
            try {
                if (initial != null) raw = engine.read(initial)
                delay(300)
                while (isActive && Settings.canDrawOverlays(this@LensService)) {
                    val previous=last
                    val changed=withContext(Dispatchers.Default) {
                        input.acquireLatestImage()?.use { it.crop(area) }?.let {
                            if (previous!=null && it.sameAs(previous)) { it.recycle(); null } else it
                        }
                    }
                    if (changed!=null) {
                        previous?.recycle()
                        last=changed
                        raw=engine.read(changed)
                        idle=0
                    } else idle++
                    val line=filter.accept(raw,SystemClock.elapsedRealtime())
                    if (line!=null) {
                        output?.cancel()
                        val revision=filter.revision
                        if (line.isEmpty()) overlay.show("No readable captions","Luma")
                        else output=launch {
                            try {
                                val result=engine.translate(line,source,target)
                                if(isActive && filter.revision==revision) overlay.show(result.text,
                                    result.from.uppercase()+" → "+target.uppercase(),line)
                            } catch (e: CancellationException) { throw e }
                            catch (_: Exception) {
                                if(isActive) overlay.show("Check language and model download. Pause and resume to retry.","Luma")
                            }
                        }
                    }
                    if(idle==9 && raw.isBlank()) overlay.show("No text found. Check the area or screen restrictions.","Luma")
                    delay(if(idle>8) 550 else 250)
                }
                if (isActive) stopSelf()
            } catch (e: CancellationException) { throw e }
            catch (_: Exception) { if(isActive) fail() }
        }
    }

    override fun onDestroy() {
        scope.cancel()
        overlay.clear()
        if (registered) unregisterReceiver(lock)
        projection?.unregisterCallback(callback)
        display?.release()
        reader?.close()
        projection?.stop()
        engine.close()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
