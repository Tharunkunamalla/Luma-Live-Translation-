export default {
  async fetch(request,env){
    const url=new URL(request.url)
    if(url.pathname!=='/Luma.apk') return env.ASSETS.fetch(request)
    const headers={'Content-Type':'application/vnd.android.package-archive',
      'Content-Disposition':'attachment; filename="Luma.apk"','Cache-Control':'no-transform'}
    if(request.method==='HEAD') return new Response(null,{headers:{...headers,'Content-Length':'151084822'}})
    if(request.method!=='GET') return new Response(null,{status:405})
    const {readable,writable}=new FixedLengthStream(151084822)
    async function send(){
      for(let i=0;i<8;i++){
        url.pathname='/apk-'+i+'.bin'
        const part=await env.ASSETS.fetch(new Request(url,{headers:{'Accept-Encoding':'identity'}}))
        if(!part.ok) throw Error('Missing APK part')
        await part.body.pipeTo(writable,{preventClose:true})
      }
      await writable.close()
    }
    send().catch(error=>writable.abort(error).catch(()=>{}))
    return new Response(readable,{headers})
  }
}
