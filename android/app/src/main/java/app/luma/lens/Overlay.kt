package app.luma.lens

import android.content.*
import android.graphics.*
import android.graphics.drawable.GradientDrawable
import android.view.*
import android.view.WindowManager.LayoutParams as Params
import android.widget.*
import kotlin.math.*

private val gold = Color.rgb(255,218,156)
private val plum = Color.rgb(33,25,33)

private class Selection(ctx: Context, val frame: Bitmap) : View(ctx) {
    val box = RectF()
    val image = RectF()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private var mode = 0
    private var px = 0f
    private var py = 0f
    private val unit = resources.displayMetrics.density
    fun preset(top: Float) {
        box.set(image.left + image.width()*.07f, image.top + image.height()*top,
            image.right - image.width()*.07f, image.top + image.height()*(top+.17f))
        invalidate()
    }
    fun area() = Area((box.left-image.left)/image.width(), (box.top-image.top)/image.height(),
        box.width()/image.width(), box.height()/image.height())
    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        val ratio = min(w.toFloat()/frame.width, h.toFloat()/frame.height)
        image.set(0f,0f,frame.width*ratio,frame.height*ratio)
        image.offset((w-image.width())/2,(h-image.height())/2)
        preset(.72f)
    }
    override fun onDraw(c: Canvas) {
        c.drawBitmap(frame,null,image,null)
        c.save()
        c.clipOutRect(box)
        c.drawColor(0x99000000.toInt())
        c.restore()
        paint.color = gold
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = unit*2
        c.drawRect(box,paint)
        paint.style = Paint.Style.FILL
        for (x in listOf(box.left,box.right)) for (y in listOf(box.top,box.bottom))
            c.drawCircle(x,y,6*unit,paint)
    }
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val x = e.x.coerceIn(image.left,image.right)
        val y = e.y.coerceIn(image.top,image.bottom)
        val dx = min(36*unit,image.width()/4)
        val dy = min(20*unit,image.height()/4)
        when(e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                val horizontal = if (x < box.centerX()) 1 else 2
                val vertical = if (y < box.centerY()) 4 else 8
                mode = if (min(abs(x-box.left),abs(x-box.right)) < 24*unit &&
                    min(abs(y-box.top),abs(y-box.bottom)) < 24*unit) horizontal + vertical
                else if (box.contains(x,y)) 0 else 16
            }
            MotionEvent.ACTION_MOVE -> {
                if (mode == 16) {
                    box.set(min(px,x).coerceAtMost(image.right-dx),min(py,y).coerceAtMost(image.bottom-dy),
                        max(px,x),max(py,y))
                    box.right = max(box.right,box.left+dx)
                    box.bottom = max(box.bottom,box.top+dy)
                    invalidate()
                    return true
                }
                if (mode == 0) box.offset((x-px).coerceIn(image.left-box.left,image.right-box.right),
                    (y-py).coerceIn(image.top-box.top,image.bottom-box.bottom))
                if (mode and 1 != 0) box.left = min(x,box.right-dx)
                if (mode and 2 != 0) box.right = max(x,box.left+dx)
                if (mode and 4 != 0) box.top = min(y,box.bottom-dy)
                if (mode and 8 != 0) box.bottom = max(y,box.top+dy)
                invalidate()
            }
        }
        px=x
        py=y
        return true
    }
}

class Overlay(private val ctx: Context, private val stop: () -> Unit) {
    private val wm = requireNotNull(ctx.getSystemService(WindowManager::class.java))
    private var compact=false
    private var title="Luma"
    private val metrics get() = ctx.resources.displayMetrics
    private fun dp(v: Int) = (v*metrics.density).roundToInt()
    private var root: View? = null
    private var output: TextView? = null
    private var label: TextView? = null
    private var original: TextView? = null
    private fun column() = LinearLayout(ctx).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(plum)
    }
    private fun LinearLayout.action(title: String, run: (Button)->Unit) {
        addView(Button(ctx).apply {
            text = title
            isAllCaps = false
            textSize = 13f
            setTextColor(gold)
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { run(this) }
        }, LinearLayout.LayoutParams(0,dp(48),1f))
    }
    private fun params(w: Int,h: Int) = Params(w,h,Params.TYPE_APPLICATION_OVERLAY,
        Params.FLAG_NOT_FOCUSABLE or Params.FLAG_SECURE,PixelFormat.TRANSLUCENT).apply {
        gravity = Gravity.TOP or Gravity.LEFT
    }
    fun clear() {
        root?.let { if (it.isAttachedToWindow) wm.removeViewImmediate(it) }
        root=null
        output=null
        original=null
        label=null
    }
    fun ready(start: ()->Unit) {
        clear()
        val bar=LinearLayout(ctx).apply {
            setBackgroundColor(plum)
            action("Select area") { start() }
            action("Stop") { stop() }
        }
        root=bar
        wm.addView(bar,params(min(dp(240),metrics.widthPixels),dp(52)).apply {
            x=dp(8)
            y=dp(12)
        })
    }
    fun select(frame: Bitmap, accept: (Area)->Unit) {
        clear()
        val page = column()
        val selection = Selection(ctx,frame)
        page.addView(TextView(ctx).apply {
            text = "Preview · Draw a box or drag its corners"
            gravity = Gravity.CENTER
            setTextColor(gold)
        },-1,dp(48))
        page.addView(selection,LinearLayout.LayoutParams(-1,0,1f))
        page.addView(LinearLayout(ctx).apply {
            action("Upper") { selection.preset(.1f) }
            action("Lower") { selection.preset(.72f) }
            action("Cancel") { stop() }
            action("Translate") { accept(selection.area()) }
        })
        root=page
        wm.addView(page,params(-1,-1))
    }
    fun show(text: String, pair: String, raw: String = "") {
        output?.text=text
        title=pair
        label?.text=if(compact) "◎" else "⠿  $pair"
        original?.text=raw
    }
    fun panel(area: Area, pause: (Boolean)->Unit, reselect: ()->Unit) {
        clear()
        val width = min(metrics.widthPixels-dp(16),dp(380))
        val p = params(width,-2)
        p.x = (metrics.widthPixels-width)/2
        p.y = if (area.y > .42f) dp(20) else metrics.heightPixels*3/5
        val page = column()
        val shape = GradientDrawable().apply {
            setColor(plum)
            cornerRadius=dp(20).toFloat()
            setStroke(dp(1),Color.rgb(228,188,219))
        }
        page.background=shape
        page.setPadding(dp(8),0,dp(8),dp(8))
        fun move() {
            p.x=p.x.coerceIn(0,max(0,metrics.widthPixels-p.width))
            p.y=p.y.coerceIn(0,max(0,metrics.heightPixels-page.height-dp(48)))
            wm.updateViewLayout(page,p)
        }
        val rail = LinearLayout(ctx)
        compact=false
        var paused=false
        val body = column()
        val details = column().apply { visibility=View.GONE }
        val grip=TextView(ctx).apply {
            gravity=Gravity.CENTER
            setTextColor(gold)
            textSize=13f
            contentDescription="Drag lens or tap to minimize and restore"
            setOnClickListener {
                compact=!compact
                body.visibility=if(compact) View.GONE else View.VISIBLE
                for(i in 1 until rail.childCount) rail.getChildAt(i).visibility=body.visibility
                p.width=if(compact) dp(80) else width
                this.text=if(compact) "◎" else "⠿ $title"
                move()
            }
            var sx=0f
            var sy=0f
            var moved=false
            setOnTouchListener { v,e ->
                when(e.actionMasked) {
                    MotionEvent.ACTION_DOWN -> { sx=e.rawX-p.x; sy=e.rawY-p.y; moved=false }
                    MotionEvent.ACTION_MOVE -> {
                        if(abs(e.rawX-sx-p.x)+abs(e.rawY-sy-p.y)>dp(4)) moved=true
                        if(moved) { p.x=(e.rawX-sx).toInt(); p.y=(e.rawY-sy).toInt(); move() }
                    }
                    MotionEvent.ACTION_UP -> if(!moved) v.performClick() else {
                        if(p.x<dp(20)) p.x=0
                        move()
                    }
                }
                true
            }
        }
        label=grip
        rail.addView(grip,LinearLayout.LayoutParams(0,dp(48),1.6f))
        rail.action("Pause") { paused=!paused; it.text=if(paused) "Play" else "Pause"; pause(paused) }
        rail.action("Area") { reselect() }
        rail.action("Stop") { stop() }
        page.addView(rail)
        fun line(size: Float) = TextView(ctx).apply {
            textSize=size
            setTextColor(Color.rgb(246,240,230))
            setPadding(dp(10),0,dp(10),dp(8))
        }
        val result=line(20f)
        output=result
        result.setOnClickListener {
            details.visibility=if(details.visibility==View.VISIBLE) View.GONE else View.VISIBLE
        }
        val raw=line(14f)
        original=raw
        val lines=column()
        lines.addView(result)
        details.addView(raw)
        details.addView(LinearLayout(ctx).apply {
            action("Copy") { ctx.getSystemService(ClipboardManager::class.java)
                ?.setPrimaryClip(ClipData.newPlainText("Translation",result.text)) }
            action("Size") { result.textSize=if(result.textSize>dp(22)) 17f else 25f }
            action("Shade") { shape.alpha=if(shape.alpha==255) 180 else 255; body.alpha=shape.alpha/255f }
        })
        lines.addView(details)
        body.addView(ScrollView(ctx).apply { addView(lines) },-1,min(dp(136),metrics.heightPixels/3))
        page.addView(body)
        root=page
        page.addOnLayoutChangeListener { _,_,_,_,_,_,_,_,_ ->
            if (root===page && p.y+page.height>metrics.heightPixels) move()
        }
        wm.addView(page,p)
        show("Waiting for captions…","Luma")
    }
}
