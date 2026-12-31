import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [apk,version,verifiedHash]=process.argv.slice(2)
if(apk==='--preview'){
  const file='public/Luma.apk'
  const expected='18a82f46afc852ffd5cc9b9ed52080e62a017b2e20bf0379b1ea1e1814754776'
  const valid=bytes=>createHash('sha256').update(bytes).digest('hex')===expected
  if(existsSync(file)&&valid(readFileSync(file))) process.exit(0)
  const repo='Tharunkunamalla/Luma-Live-Translation-'
  const ref='c4313acfccd388e513667f91d74881850743f134'
  const parts=[]
  for(let i=0;i<8;i++){
    const part='part-0'+i
    for(const base of ['https://raw.githubusercontent.com/'+repo+'/'+ref+'/', 'https://cdn.jsdelivr.net/gh/'+repo+'@'+ref+'/']){
      try{
        const response=await fetch(base+part,{signal:AbortSignal.timeout(60000)})
        if(!response.ok) continue
        const data=Buffer.from(await response.arrayBuffer())
        if(data.length!==(i===7?3326589:8388608)) continue
        parts.push(data)
        break
      }catch{ /* Retry on the alternate mirror. */ }
    }
    if(parts.length!==i+1) throw Error('Could not fetch '+part+' for Luma.apk')
  }
  const {gunzipSync}=await import('node:zlib')
  const bytes=gunzipSync(Buffer.concat(parts),{maxOutputLength:151084822})
  if(!valid(bytes)) throw Error('Unexpected APK checksum')
  writeFileSync(file,bytes)
  process.exit(0)
}
if(!apk||!/^\d+\.\d+\.\d+-(debug|beta)$/.test(version)||!verifiedHash)
  throw Error('Usage: node prepare-release.mjs <apk> 0.1.0-debug <verified SHA-256>')
const bytes=readFileSync(apk)
const sha256=createHash('sha256').update(bytes).digest('hex')
if(sha256!==verifiedHash.toLowerCase()||bytes.readUInt32LE(0)!==0x04034b50||
   !bytes.includes(Buffer.from('AndroidManifest.xml'))) throw Error('APK or checksum mismatch')
const file='luma-'+version+'.apk'
writeFileSync('public/'+file,bytes)
writeFileSync('public/release.json',JSON.stringify({file,version,minAndroid:10,sha256,
  bytes:bytes.length,date:new Date().toISOString().slice(0,10)},null,2)+'\n')
