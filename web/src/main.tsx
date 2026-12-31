import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {Lens} from './Lens'
import {Demo} from './Demo'
import './style.css'

gsap.registerPlugin(ScrollTrigger)
function Phone(){
  return <div className="phone" aria-label="Example of the Luma overlay in a listening room">
    <div className="status">9:41 <b>▴ ▴　▰</b></div>
    <strong>‹　Listening room <b>···</b></strong>
    <div className="room"><small>●　 LIVE　 /　 PARIS</small>
      <h3>Paris after dark</h3>
      <div className="faces">{['Émile','Mia','Ana'].map(n=><div key={n}><i>{n[0]}</i>{n}</div>)}</div>
    </div>
    <div className="speech"><small>Émile</small>Le dernier train part<br/> à minuit.<div className="corners"/></div>
    <div className="translation"><small><b>―　　 Ⅱ　 ×</b>◎　 FR → EN</small>The last train leaves at midnight.</div>
  </div>
}
const faq=[
  ['Does Luma listen to my audio?', 'The caption lens only reads visible text. Turn on subtitles in the source app first. The separate Voice experiment in the debug build uses your system speech service only when you choose Speak once.'],
  ['Which languages work?', 'The reader starts with Latin-script text such as French or Spanish. You can translate into English, Telugu, Hindi and other available ML Kit languages. Choose the source manually for short phrases.'],
  ['Can I use it offline?', 'After the language models download, translation runs on the device. There is no per-caption cloud charge. Network data rates may apply to downloads.'],
  ['Why is my preview blank?', 'Some players and apps protect their screens or block overlays. Try a permitted source with visible captions. Luma cannot read hidden content.'],
  ['How do I stop sharing?', 'Tap Stop on the floating panel or its notification. Pause suspends reading while sharing stays active. Locking the phone ends the session.']
]
type Release={file:string,version:string,bytes:number,date:string,sha256:string,minAndroid:string}
function Download(){
  const [build,set]=useState<Release>()
  useEffect(()=>{
    fetch('./release.json').then(r=>r.json()).then(async (v:Release)=>{
      if(!v || !/^luma-[a-z0-9.-]+\.apk$/i.test(v.file) || !/^[a-f0-9]{64}$/.test(v.sha256)) return
      const head=await fetch('./'+v.file,{method:'HEAD'})
      if(head.ok && Number(head.headers.get('content-length'))===v.bytes && v.bytes>0) set(v)
    }).catch(()=>{})
  },[])
  return <section id="download"><Lens/><div><small>ANDROID　 /　 {build?.version??'PREVIEW'}</small>
    <h2>Get <em>Luma.</em></h2>
    {build?<><a className="primary" download href={'./'+build.file}>Download Android APK ↓</a>
      <p>{build.date} · Android {build.minAndroid}+ · {(build.bytes/1048576).toFixed(1)} MB</p>
      <code>SHA-256 {build.sha256}</code><p>{build.version.endsWith('-debug') && 'Debug build for testing. '}Verify the checksum, extract the APK if needed and open it on Android.</p></>
      :<p><strong>Build pending</strong> · Android 10 and up<br/>This preview has no bundled APK.<br/><a href="https://github.com/Tharunkunamalla/-Luma-Live-Translation-Anywhere./actions/workflows/verify.yml">View Android builds on GitHub ↗</a></p>}
    <a href="#demo">Try the demo ↗</a></div>
  </section>
}

function App(){
  useEffect(()=>{
    const mm=gsap.matchMedia()
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)',()=>{
      gsap.timeline({scrollTrigger:{trigger:'#how',start:'top top',end:'+=105%',pin:true,scrub:.5}})
        .fromTo('.story .phone',{rotationY:-24,rotationZ:9},{rotationY:0,rotationZ:0,duration:2},0)
        .from('.story .corners',{scale:1.25,opacity:0,duration:.6},.2)
        .from('.story .translation',{opacity:0,z:-30,y:26,duration:.6},1)
        .to('.story .translation',{z:55,x:-18,duration:.4},1.6)
        .from('.story li',{opacity:.3,stagger:.6,duration:.45},0)
        .to('.story .lens',{rotation:28,scale:.85,duration:2},0)
    })
    return ()=>mm.revert()
  },[])
  return <>
    <header><a className="brand" href="#home"><Lens small/>luma</a>
      <nav><a href="#how">How it works</a><a href="#features">Features</a><a href="#privacy">Privacy</a><a href="#faq">FAQ</a></nav>
      <a className="outline" href="#download">Get Luma　↗</a>
    </header>
    <main id="home">
      <section className="hero split">
        <div className="intro"><small>◩　 LIVE CAPTION TRANSLATION　 /　 ANDROID</small>
          <h1>Stay in the<br/><em>conversation.</em></h1>
          <p>Draw a box around live captions. Read them in your language, right over the app you’re using.</p>
          <div className="buttons"><a className="primary" href="#download">↓　Download for Android</a><a href="#demo">▷　Try the demo</a></div>
        </div>
        <div className="visual"><Lens/><Phone/></div>
        <a href="#how" className="baseline">01　 /　 CAPTION LENS <span>SCROLL TO EXPLORE　 ↓</span></a>
      </section>
      <section className="split story" id="how">
        <div className="visual"><Lens/><Phone/></div>
        <div><small>HOW IT WORKS</small><h2>One box.<br/><em>Any moment.</em></h2>
          <ol><li>Frame the subtitles in the preview.</li><li>Let Luma detect the language.</li><li>Read the translation as the captions change.</li></ol>
        </div>
      </section>
      <Demo/>
      <section id="features" className="paper">
        <small>03　 /　 FEATURES</small><h2>Keep watching.<br/><em>Keep up.</em></h2>
        {[
          ['⌜　　⌟','Choose the area','Draw around a single line or a whole caption block. Use the corner handles to leave player controls outside.'],
          ['FR → TE','Choose the language','Start with automatic detection or pick a source. Download the language models once to read offline.'],
          ['⠿　◎','Move the lens','Drag the translated caption away from the action. Tap the language label to minimize it or tap the text for the original.']
        ].map(([icon,title,copy])=><article key={title}><code>{icon}</code><h3>{title}</h3><p>{copy}</p></article>)}
      </section>
      <section className="split" id="privacy"><div><small>04　 /　 PRIVACY</small><h2>Your screen.<br/><em>Your call.</em></h2>
        <p>Android asks before sharing. Choose one app when available. Overlay permission lets Luma float above it. The preview stays in memory, and only your selection goes to on-device text recognition.</p>
        <p>The lens keeps no caption history, uses no microphone and sends no screenshots to a server.</p></div>
        <div id="faq"><small>FREQUENT QUESTIONS</small>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      </section>
      <Download/>
    </main>
    <footer><a className="brand" href="#home"><Lens small/>luma</a><a href="#privacy">Privacy</a><a href="https://github.com/Tharunkunamalla/-Luma-Live-Translation-Anywhere./blob/main/docs/verification.md">Build notes ↗</a></footer>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
