import {mkdirSync,readFileSync,writeFileSync,copyFileSync,cpSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const bytes=readFileSync('dist/Luma.apk')
if(createHash('sha256').update(bytes).digest('hex')!=='18a82f46afc852ffd5cc9b9ed52080e62a017b2e20bf0379b1ea1e1814754776') throw Error('Unexpected Luma build')
const dir='dist/pages'
mkdirSync(dir,{recursive:true})
copyFileSync('dist/index.html',dir+'/index.html')
if(!existsSync('dist/Luma.html')) cpSync('dist/assets',dir+'/assets',{recursive:true})
writeFileSync(dir+'/release.json','null')
copyFileSync('pages-worker.mjs',dir+'/_worker.js')
const size=20*1024*1024
for(let i=0;i<8;i++) writeFileSync(dir+'/apk-'+i+'.bin',bytes.subarray(i*size,(i+1)*size))
