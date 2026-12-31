import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const [apk,version,verifiedHash]=process.argv.slice(2)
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
