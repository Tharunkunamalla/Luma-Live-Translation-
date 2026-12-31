import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {Lens} from './Lens'
import {Demo} from './Demo'
import './style.css'

gsap.registerPlugin(ScrollTrigger)
function Film(){
  return <div className="device">
    <div className="screen">
      <svg aria-hidden="true" viewBox="0 0 900 400" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#377bea"/><stop offset=".58" stopColor="#b7eaff"/><stop offset="1" stopColor="#ffefc9"/></linearGradient>
          <linearGradient id="lake" x2="0" y2="1"><stop stopColor="#98d6ff"/><stop offset="1" stopColor="#164293"/></linearGradient>
        </defs>
        <path d="M0 0H900V400H0Z" fill="url(#sky)"/>
        <circle cx="557" cy="153" r="68" fill="#fffde5"/>
        <path d="M0 205L87 134 172 179 302 58 382 155 407 128 494 198 534 170 620 212 746 107 900 189V310H0" fill="#6dacf3"/>
        <path d="M170 181L302 58 382 155 315 108 334 144 284 104 250 153 259 121 M645 192L746 107 809 142 752 126 764 148 732 132" fill="#e8f8ff"/>
        <path d="M0 110Q130 97 300 216L412 234 490 263 720 194 900 78V315H0" fill="#377fcf"/>
        <path d="M0 155L160 188 260 242 430 269H530L740 205 900 140V330H0" fill="#1453a7"/>
        <path d="M0 270H900V400H0Z" fill="url(#lake)"/>
        {Array.from({length:35},(_,i)=><path key={i} d={'M'+(490+Math.sin(i*33)*64)+' '+(272+3*i)+'h'+(24+64*Math.cos(i*42))} stroke="#fffce3" strokeWidth="2" opacity=".48"/>)}
        <g className="shore" fill="#071e51"><path d="M0 231L365 296 0 375ZM900 198L628 306 900 365Z"/>
        {Array.from({length:140},(_,i)=>{
          const x=i%2?i*2:900-i*1.7
          const h=(145-i*.93)*(.45+.55*Math.cos(i*13)**2)
          return <path key={i} transform={'translate('+x+' '+(279+i*.15)+') scale('+h/100+')'} d="M0 -100L-13 -48 -7 -50 -22 -17 -13 -21 -29 4H29L13 -21 22 -17 7 -50 13 -48Z"/>
        })}</g>
        <path d="M573 82q10 -2 15 5q2 -9 13 -10M615 103q8 -2 12 4q2 -8 10 -8M529 98q6 -2 10 4q3 -9 10 -7" stroke="#153771" strokeWidth="2.5" fill="none"/>
      </svg>
      <div className="movie">‹　 Beyond the Alps <span>CC　 ⋯</span></div>
      <div className="caption" lang="fr">Regarde comme le ciel est bleu.<i/></div>
      <div className="translated"><Lens small/>Look how blue the sky is.</div>
      <div className="track"/>
    </div>
  </div>
}
const faq=[
  ['Does Luma listen to my audio?', 'The caption lens only reads visible text. Turn on subtitles in the source app first. The separate Voice experiment in the debug build uses your system speech service only when you choose Speak once.'],
  ['Which languages work?', 'The reader starts with Latin-script text such as French or Spanish. You can translate into English, Telugu, Hindi and other available ML Kit languages. Choose the source manually for short phrases.'],
  ['Can I use it offline?', 'After the language models download, translation runs on the device. There is no per-caption cloud charge. Network data rates may apply to downloads.'],
  ['Why is my preview blank?', 'Some players and apps protect their screens or block overlays. Try a permitted source with visible captions. Luma cannot read hidden content.'],
  ['How do I stop sharing?', 'Tap Stop on the floating panel or its notification. Pause suspends reading while sharing stays active. Locking the phone ends the session.']
]
type Release={file:string,date:string,bytes:number,sha256:string}
const preview:Release={
  file:'./Luma.apk',bytes:151084822,date:'2026-12-31',
  sha256:'18a82f46afc852ffd5cc9b9ed52080e62a017b2e20bf0379b1ea1e1814754776'
}

function useAndroidBuild(){
  const [build,set]=useState(preview)
  useEffect(()=>{
    if(location.protocol==='file:') return
    fetch('./release.json',{cache:'no-store'}).then(r=>r.json()).then(async (v:Release)=>{
      if(!v || !/^luma-[a-z0-9.-]+\.apk$/i.test(v.file) || !/^[a-f0-9]{64}$/.test(v.sha256)) return
      const head=await fetch('./'+v.file,{method:'HEAD'})
      if(head.ok && Number(head.headers.get('content-length'))===v.bytes && v.bytes>0) set({...v,file:'./'+v.file})
    }).catch(()=>{})
  },[])
  function button(label:string){
    return <a className="primary" download="Luma.apk" href={build.file}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/></svg>
      {label}
    </a>
  }
  return {date:build.date,button}
}
function Download({build}:{build:ReturnType<typeof useAndroidBuild>}){
  return <section id="download"><Lens/><div className="get-luma">
    <div className="app-tile" aria-hidden="true"><Lens small/></div>
    <h2>Get <em>Luma.</em></h2>
    <p>Translate captions right where you watch.</p>
    {build.button('Download Android APK')}
    <small>Updated on <time dateTime={build.date}>{new Date(build.date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}</time></small>
  </div></section>
}

const scenes=[
  ['Films','Regarde comme le ciel est bleu.','Look how blue the sky is.'],
  ['Lectures','La luz viaja en ondas.','Light travels in waves.'],
  ['Meetings','Wir sehen uns am Montag.','See you on Monday.']
]
function Footer(){
  const repository='https://github.com/Tharunkunamalla/Luma-Live-Translation-'
  const groups=[
    {title:'Product',links:[['How it works','#how'],['Try the demo','#demo'],['Get Luma','#download']]},
    {title:'Support',links:[['Privacy','#privacy'],['FAQs','#faq'],['Report an issue',repository+'/issues/new']]},
    {title:'Project',links:[['GitHub',repository],['Release notes',repository+'/releases'],['Build notes',repository+'/blob/main/docs/verification.md']]}
  ]
  return <footer className="site-footer">
    <div className="footer-grid">
      <div className="footer-identity">
        <a href="#top" className="brand" aria-label="Luma home"><Lens small/>luma</a>
        <p>Live caption translation for Android.<br/>Stay in the <em>conversation.</em></p>
      </div>
      {groups.map(({title,links})=>
        <nav className="footer-links" aria-label={'Footer '+title} key={title}>
          <h3>{title}</h3>
          {links.map(([label,url])=><a key={label} href={url}>{label}{url.startsWith('https')&&<span aria-hidden="true">↗</span>}</a>)}
        </nav>
      )}
    </div>
    <div className="footer-credit">
      <span>© {new Date().getFullYear()} Luma</span>
      <span>Built by <a href="https://github.com/Tharunkunamalla">Tharun Kunamalla</a></span>
      <a className="to-top" href="#top">Back to top <span aria-hidden="true">↑</span></a>
    </div>
    <svg className="footer-tide" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({length:32},(_,i)=><path key={i} d={'M-10 '+(10+3*i)+' C340 '+(210-i*5)+' 490 '+(-70+i*7)+' 780 '+(70+i*1.4)+' S1240 '+(90-i*5)+' 1450 '+(28+i*3)}/>)}
    </svg>
  </footer>
}

function App(){
  const build=useAndroidBuild()
  const [dark,toggle]=useState(()=>localStorage.getItem('luma-theme')==='dark')
  const [scene,select]=useState(0)
  useEffect(()=>{
    document.documentElement.dataset.theme=dark?'dark':'light'
    localStorage.setItem('luma-theme',dark?'dark':'light')
  },[dark])
  useEffect(()=>{
    function navigate(event:MouseEvent){
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return
      const link=event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]')
      if(!link||!link.hash||matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const target=document.getElementById(link.hash.slice(1))
      if(!target) return
      event.preventDefault()
      if(location.hash!==link.hash) history.pushState(null,'',link.hash)
      if(!target.hasAttribute('tabindex')) target.tabIndex=-1
      target.focus({preventScroll:true})
      target.scrollIntoView({behavior:'smooth',block:'start'})
    }
    document.addEventListener('click',navigate)
    const mm=gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)',()=>{
      const story=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:'.cinema',start:'top top',end:'bottom bottom',scrub:.45}})
      story.to('.device',{rotationX:0,scale:1.28,duration:1})
        .to('.shore',{scale:1.12,transformOrigin:'50% 100%',duration:3},0)
        .fromTo('.caption i',{opacity:0,scale:1.8},{opacity:1,scale:1,duration:.6},.36)
        .from('.translated',{y:60,opacity:0,scale:.75,duration:.6},1)
        .to('.caption i',{opacity:0,duration:.5},1.6)
        .to('.translated',{yPercent:-110,scale:1.12,duration:.8},2)
        .to('.device',{scale:1,rotationY:-9,duration:.8},2.2)
      gsap.utils.toArray<HTMLElement>('.beat').forEach((item,i)=>{
        if(i) story.from(item,{opacity:0,y:50,duration:.24},i-.12)
        if(i<2) story.to(item,{opacity:0,y:-48,duration:.22},i+.68)
      })
      gsap.to('.device',{yPercent:-8,ease:'none',scrollTrigger:{trigger:'.cinema',start:'top 80%',end:'top top',scrub:true}})
      gsap.utils.toArray<HTMLElement>('.rise').forEach(el=>{
        gsap.from(el,{y:72,opacity:0,duration:.85,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 94%',toggleActions:'play none none reverse'}})
      })
      const orbit=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
        trigger:'.lingua',start:'top bottom',end:'bottom top',scrub:.38
      }})
      orbit.fromTo('.globe > svg',{rotation:-14,transformOrigin:'50% 50%'},{rotation:10,duration:1},0)
        .fromTo('.globe',{scale:.82},{scale:1,duration:.48,ease:'power2.out'},0)
        .fromTo('.greeting',{y:(i)=>i%2?36:64,opacity:0},{y:0,opacity:1,duration:.19,stagger:.052,ease:'power2.out'},.05)
        .to('.greeting',{y:(i)=>i%2?-32:-14,duration:.45},.55)
      const privacy=gsap.timeline({
        defaults:{ease:'power1.inOut'},
        scrollTrigger:{trigger:'#privacy',start:'top 82%',end:()=>'+='+Math.max(innerHeight*.68,document.getElementById('privacy')!.offsetHeight-innerHeight*.22),scrub:.42}
      })
      privacy.from('.vault',{rotateY:-30,rotateX:14,scale:.75,duration:1.5},0)
        .from('.wafer',{yPercent:i=>110-i*82,rotation:i=>i*16-18,opacity:0,stagger:.12,duration:.72},0)
        .from('.padlock',{yPercent:-60,scale:.62,opacity:0,duration:.65},.45)
        .from('.shackle',{y:-22,rotation:24,transformOrigin:'85% 95%',duration:.42},1.02)
        .from('.pulse',{scale:.35,opacity:0,stagger:.09,duration:.55},1.15)
        .from('.privacy-copy li',{opacity:0,x:26,stagger:.25,duration:.46},.36)
        .from('.privacy-copy svg path',{strokeDashoffset:1,duration:.27,stagger:.13},.91)
    })
    return ()=>{
      document.removeEventListener('click',navigate)
      mm.revert()
    }
  },[])
  return <>
    <header id="top"><a href="#home" className="brand"><Lens small/>luma</a>
      <nav><a href="#how">How it works</a><a href="#demo">Demo</a><a href="#privacy">Privacy</a><a href="#faq">FAQ</a></nav>
      <div className="tools"><button className="theme" aria-label={dark?'Switch to light mode':'Switch to dark mode'} onClick={()=>toggle(!dark)}>
        <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none">{dark?<><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></>:<path d="M21 14a9 9 0 0 1-11-11A9.3 9.3 0 1 0 21 14Z"/>}</svg></button>
      <a className="outline" href="#download">Get Luma ↗</a></div>
    </header>
    <main id="home">
      <div className="opening">
        <section className="intro">
          <h1>Stay in the<br/><em>conversation.</em></h1>
          <p>Draw a box around live captions. Read them in your language, right over the app you’re using.</p>
          <div className="buttons">{build.button('Download Android APK')}<a href="#demo">▷　Try the demo</a></div>
        </section>
        <section className="cinema" id="how"><div className="sticky">
          <Lens/><Film/>
          <div className="beats">
            <div className="beat"><h2>Frame the <em>words.</em></h2><p>Drag the corners around the subtitles you want to read.</p></div>
            <div className="beat"><h2>Read your <em>language.</em></h2><p>Luma detects the language and translates the selected text on your phone.</p></div>
            <div className="beat"><h2>Keep the <em>view.</em></h2><p>Move the floating caption away from the action or tap to minimize it.</p></div>
          </div>
        </div></section>
      </div>
      <section className="languages" aria-labelledby="language-title">
        <div className="language-copy">
          <h2 id="language-title">One lens.<br/><em>Many languages.</em></h2>
          <p>Start with captions in Latin script. Read them in English, Telugu, Hindi or another supported language.</p>
          <a href="#demo">Try a translation <span aria-hidden="true">↓</span></a>
        </div>
        <div className="lingua" aria-hidden="true">
          <div className="globe">
            <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth=".85">
              <g>
                <circle cx="200" cy="200" r="196"/>
                {Array.from({length:9},(_,i)=>{
                  const y=(i-4)*39
                  const x=Math.sqrt(196**2-y**2)
                  return <g key={i}>
                    <ellipse cx="200" cy="200" rx={196*Math.sin(i*Math.PI/18)} ry="196"/>
                    <path d={`M${200-x} ${200+y}h${2*x}`}/>
                  </g>
                })}
              </g>
              <ellipse cx="200" cy="200" rx="245" ry="78" transform="rotate(-26 200 200)" strokeWidth="1.6"/>
            </svg>
            <Lens small/>
          </div>
          {[['fr','Bonjour','French'],['te','నమస్కారం','Telugu'],['en','Hello','English'],['hi','नमस्ते','Hindi'],['es','Hola','Spanish']].map(([lang,word,name])=>
            <div className="greeting" key={lang}><span lang={lang}>{word}</span><small>{name}</small></div>)}
        </div>
      </section>
      <Demo/>
      <section className="moments split" id="features">
        <div className="rise"><h2>From class<br/>to <em>credits.</em></h2><p>Turn on captions in your player or meeting app. Luma reads the words already on screen.</p>
        <div className="buttons">{scenes.map(([name],i)=><button key={name} aria-pressed={i===scene} onClick={()=>select(i)}>{name}</button>)}</div></div>
        <div key={scene} className="example"><span>{scenes[scene][1]}</span><div><Lens small/>{scenes[scene][2]}</div></div>
      </section>
      <section id="privacy">
        <div className="privacy-scene split">
          <div className="vault-art" aria-hidden="true">
            <div className="vault">
              <div className="pulse"/><div className="pulse"/><div className="pulse"/>
              {[0,1,2].map(layer=><div key={layer} className={'wafer layer-'+layer}>
                <div>{layer===1 && <Lens small/>}</div>
              </div>)}
              <svg viewBox="0 0 180 200" className="padlock">
                <defs>
                  <linearGradient id="metal"><stop stopColor="#6c98df"/><stop offset=".24" stopColor="white"/><stop offset=".7" stopColor="#a5cfff"/><stop offset="1" stopColor="#527ed8"/></linearGradient>
                  <linearGradient id="enamel" x2=".55" y2="1"><stop stopColor="#8cceff"/><stop offset=".46" stopColor="#377bff"/><stop offset="1" stopColor="#073bd8"/></linearGradient>
                </defs>
                <g className="shackle" fill="none">
                  <path d="M48 99V64a42 42 0 0 1 84 0v35" stroke="#3362c9" strokeWidth="23"/>
                  <path d="M48 99V64a42 42 0 0 1 84 0v35" stroke="url(#metal)" strokeWidth="19"/>
                </g>
                <rect x="17" y="80" width="146" height="112" rx="30" fill="#072c9d"/>
                <rect x="17" y="74" width="146" height="112" rx="30" fill="url(#enamel)" stroke="#afdcff" strokeWidth="2"/>
                <path fill="white" d="M83 130a14 14 0 1 1 14 0l4 22H79Z"/>
              </svg>
            </div>
          </div>
          <div className="privacy-copy">
            <h2>On your<br/><em>device.</em></h2>
            <p>Download your language models once. After that, the caption lens can translate even in airplane mode.</p>
            <ul>{['Only the selected area goes to text recognition.','No microphone or saved caption history.','Stop sharing anytime from the overlay or notification.'].map(line=>
              <li key={line}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" pathLength="1" strokeDasharray="1"/></svg>{line}</li>)}</ul>
          </div>
        </div>
      </section>
      <section id="faq" className="split"><h2 className="rise">Good to <em>know.</em></h2><div>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <Download build={build}/>
    </main>
    <Footer/>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
