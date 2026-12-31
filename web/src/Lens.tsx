import {useEffect,useRef} from 'react'

export function Lens({small=false}:{small?:boolean}){
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const host=ref.current!
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    if(small || reduced.matches) return
    let gone=false, dispose=()=>{}
    import('three').then(T=>{
      if(gone) return
      const canvas=document.createElement('canvas')
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
      if(!context) return
      const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
      const scene=new T.Scene()
      const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
      camera.position.z=4
      const ribbons=Array.from({length:52},(_,i)=>{
        const geometry=new T.BufferGeometry()
        const points=new T.BufferAttribute(new Float32Array(193*3),3)
        geometry.setAttribute('position',points)
        const material=new T.LineBasicMaterial({color:new T.Color(0x195aff).lerp(new T.Color(0x56ccff),i/52),transparent:true,opacity:.54})
        const line=new T.Line(geometry,material)
        line.frustumCulled=false
        scene.add(line)
        return {geometry,material,points}
      })
      renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
      const resize=new ResizeObserver(()=>renderer.setSize(host.clientWidth,host.clientHeight,false))
      resize.observe(host)
      host.append(canvas)
      let raf=0
      function draw(t:number){
        const scroll=host.getBoundingClientRect().top/innerHeight
        const phase=t*.00048+scroll*2
        ribbons.forEach(({points},i)=>{
          const u=i/51
          for(let j=0;j<=192;j++){
            const x=j/96-1
            const y=.36*Math.sin(x*4.4+phase*.4+u*2.5)+.24*Math.cos(x*7-phase-u*2)+.36*(u-.5)
            points.setXYZ(j,x,y,.3*Math.sin(phase+x*5+u))
          }
          points.needsUpdate=true
        })
        renderer.render(scene,camera)
        host.classList.add('ready')
        if(!reduced.matches) raf=requestAnimationFrame(draw)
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
        ribbons.forEach(({geometry,material})=>{geometry.dispose();material.dispose()})
        renderer.dispose()
        canvas.remove()
      }
    }).catch(()=>{})
    return ()=>{gone=true;dispose()}
  },[small])
  return <div aria-hidden="true" ref={ref} className={small?'mark':'lens'}>
    {small?<svg viewBox="0 0 48 48">{Array.from({length:7},(_,i)=><ellipse key={i} cx="24" cy="24" rx="20" ry="9" transform={'rotate('+i*25+' 24 24)'} fill="none" stroke="currentColor" strokeWidth="2.2"/>)}</svg>:
    <svg viewBox="0 0 1000 400" preserveAspectRatio="none">
      {Array.from({length:44},(_,i)=><path key={i} d={'M0 '+(110+i*4)+' C330 '+(550-i*11)+' 680 '+(-180+i*13)+' 1000 '+(260-i*3)} fill="none" stroke="currentColor" strokeWidth=".7"/>)}
    </svg>}
  </div>
}
