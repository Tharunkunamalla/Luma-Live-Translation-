import {useState,useEffect,useRef,type KeyboardEvent,type PointerEvent} from 'react'

const lines=[
  ["Le dernier train part à minuit.","The last train leaves at midnight.","చివరి రైలు అర్ధరాత్రి బయలుదేరుతుంది.","आखिरी ट्रेन आधी रात को निकलती है।"],
  ["On a encore dix minutes.","We still have ten minutes.","మనకు ఇంకా పది నిమిషాలు ఉన్నాయి.","हमारे पास अभी दस मिनट हैं।"],
  ["Rendez-vous à la gare.","Meet me at the station.","స్టేషన్‌లో కలుద్దాం.","स्टेशन पर मिलते हैं।"]
]
const start=[5,60,90,26], bubble=[6,8,88,36]
const clamp=(x:number,max:number)=>Math.max(0,Math.min(x,max))
export function Demo(){
  const [playing,play]=useState(false),[index,step]=useState(0),[lang,choose]=useState(1)
  const [box,setBox]=useState(start),[card,setCard]=useState(bubble)
  const stage=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!playing) return
    const id=setInterval(()=>step(i=>(i+1)%lines.length),3400)
    return ()=>clearInterval(id)
  },[playing])
  function control(kind:'area'|'caption'|'resize'){
    const rect=kind==='caption'?card:box
    const [x,y,w,h]=rect
    function move(dx:number,dy:number){
      if(kind==='resize') setBox([x,y,Math.max(25,clamp(w+dx,100-x)),Math.max(13,clamp(h+dy,100-y))])
      else (kind==='area'?setBox:setCard)([clamp(x+dx,100-w),clamp(y+dy,100-h),w,h])
    }
    return {
      style:kind==='resize'?{}:{left:x+'%',top:y+'%',width:w+'%',height:h+'%'},
      onPointerDown(e:PointerEvent<HTMLElement>){
        e.stopPropagation()
        const el=e.currentTarget
        el.setPointerCapture(e.pointerId)
        const bounds=stage.current!.getBoundingClientRect()
        el.onpointermove=ev=>move((ev.clientX-e.clientX)*100/bounds.width,(ev.clientY-e.clientY)*100/bounds.height)
        el.onlostpointercapture=()=>{el.onpointermove=null}
      },
      onKeyDown(e:KeyboardEvent){
        if(!e.key.startsWith('Arrow')) return
        e.stopPropagation()
        e.preventDefault()
        move(e.key==='ArrowRight'?3:e.key==='ArrowLeft'?-3:0,e.key==='ArrowDown'?3:e.key==='ArrowUp'?-3:0)
      }
    }
  }
  const hit=box[0]<=21 && box[0]+box[2]>=79 && box[1]<=66 && box[1]+box[3]>=80
  return <section id="demo" className="split">
    <div><small>02　/　INTERACTIVE SIMULATION</small>
      <h2>Try the <em>lens.</em></h2>
      <p>Frame the French line, then move the translation wherever you like. Drag the corner to resize. You can also use Tab and the arrow keys.</p>
      <div className="buttons">
        {['English','తెలుగు','हिन्दी'].map((l,i)=><button key={l} aria-pressed={lang===i+1} onClick={()=>choose(i+1)}>{l}</button>)}
      </div>
      <div className="buttons">
        <button className="primary" onClick={()=>play(!playing)}>{playing?'Pause':'▷　Play'}</button>
        <button onClick={()=>setBox(start)}>Fit captions</button>
        <button onClick={()=>{play(false);step(0);choose(1);setBox(start);setCard(bubble)}}>Reset</button>
      </div>
    </div>
    <div className="stage" ref={stage}>
      <div className="source" lang="fr">{lines[index][0]}</div>
      <div className="frame" role="group" aria-label="Move selection" tabIndex={0} {...control('area')}>
        <button className="handle" aria-label="Resize selection" {...control('resize')}>◢</button>
      </div>
      <div className="answer" role="group" tabIndex={0} aria-label="Move translation" {...control('caption')}>
        <small>⠿　LUMA　/　FR → {['','EN','TE','HI'][lang]}</small>
        <span aria-live="polite" lang={hit?['','en','te','hi'][lang]:'en'}>{hit?lines[index][lang]:'Move the box over the French caption.'}</span>
      </div>
    </div>
  </section>
}
