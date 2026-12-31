import {useEffect,useRef} from 'react'

export function Lens({small=false}:{small?:boolean}){
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const host=ref.current!
    if(small || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let gone=false, dispose=()=>{}
    import('three').then(T=>{
      if(gone) return
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
      if(!context) return
      const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
      const scene=new T.Scene(), group=new T.Group()
      const camera=new T.OrthographicCamera(-1.1,1.1,1.1,-1.1,.1,10)
      camera.position.z=4
      const geometry=new T.BufferGeometry().setFromPoints(Array.from({length:192},(_,i)=>{
        const a=i*Math.PI/96
        return new T.Vector3(Math.cos(a),.48*Math.sin(a),0)
      }))
      const materials=Array.from({length:45},(_,i)=>{
        const a=i*Math.PI/45
        const m=new T.LineBasicMaterial({color:new T.Color(0xe4bcdb).lerp(new T.Color(0xffda9c),.35*Math.sin(a)),transparent:true,opacity:.62})
        const ring=new T.LineLoop(geometry,m)
        ring.rotation.z=a
        ring.position.z=Math.sin(2*a)*.2
        group.add(ring)
        return m
      })
      scene.add(group)
      renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
      const resize=new ResizeObserver(()=>renderer.setSize(host.clientWidth,host.clientHeight,false))
      resize.observe(host)
      host.append(canvas)
      host.classList.add('ready')
      let raf=0
      function draw(t:number){
        group.rotation.set(.15*Math.sin(t/4200),.22*Math.cos(t/4100),t*.000045)
        renderer.render(scene,camera)
        raf=requestAnimationFrame(draw)
      }
      const observer=new IntersectionObserver(([entry])=>{
        cancelAnimationFrame(raf)
        if(entry.isIntersecting) raf=requestAnimationFrame(draw)
      })
      observer.observe(host)
      dispose=()=>{
        cancelAnimationFrame(raf)
        resize.disconnect()
        observer.disconnect()
        geometry.dispose()
        materials.forEach(m=>m.dispose())
        renderer.dispose()
        canvas.remove()
        host.classList.remove('ready')
      }
    }).catch(()=>{})
    return ()=>{gone=true;dispose()}
  },[small])
  return <div aria-hidden="true" ref={ref} className={small?'mark':'lens'}>
    <svg viewBox="-110 -110 220 220" preserveAspectRatio="none">
      {Array.from({length:small?10:45},(_,i)=><ellipse key={i} rx="100" ry="48" transform={'rotate('+i*(small?18:4)+')'} fill="none" stroke="currentColor" strokeWidth={small?6:.37}/>)}
    </svg>
  </div>
}
