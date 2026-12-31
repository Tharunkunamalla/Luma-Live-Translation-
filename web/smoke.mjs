import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
try {
  for(const width of [1440,768,360]){
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:width===1440?'no-preference':'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('https://fonts.**',r=>r.abort())
    await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'})
    assert.deepEqual(errors,[])
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    if(process.env.LUMA_SHOTS) await page.screenshot({path:process.env.LUMA_SHOTS+'/'+width+'.png'})
    await page.locator('.intro a[href="#demo"]').click()
    await page.getByText('తెలుగు',{exact:true}).click()
    const answer=page.locator('.answer')
    await answer.getByText(/చివరి/).waitFor()
    const frame=page.locator('.frame')
    for(let i=0;i<9;i++) await frame.press('ArrowUp')
    await answer.getByText(/Move the box/).waitFor()
    await page.getByText('Fit captions').click()
    const bounds=await frame.boundingBox()
    await page.mouse.move(bounds.x+30,bounds.y+30)
    await page.mouse.down()
    await page.mouse.move(bounds.x+30,bounds.y-55,{steps:6})
    await page.mouse.up()
    await answer.getByText(/Move the box/).waitFor()
    await page.getByText('Fit captions').click()
    await page.locator('.handle').press('ArrowLeft')
    assert.match(await frame.getAttribute('style'),/87%/)
    await answer.press('ArrowDown')
    assert.match(await answer.getAttribute('style'),/11%/)
    await page.getByRole('button',{name:/Play/}).click()
    await page.getByText('Pause',{exact:true}).click()
    await page.getByText('Reset').click()
    await answer.getByText(/last train/).waitFor()
    await page.locator('summary').first().click()
    assert.equal(await page.locator('details[open]').count(),1)
    await page.locator('header .outline').click()
    assert.equal(await page.locator('#download time').count(),1)
    assert.doesNotMatch(await page.locator('#download').innerText,/debug|SHA-256|MB/i)
    if(width===1440){
      const before=page.url()
      const files=[]
      // Exercise the unbundled preview without permitting a release redirect.
      for(const selector of ['#download .primary','.intro .primary']){
        const pending=page.waitForEvent('download',{timeout:155000})
        await page.locator(selector).click()
        const download=await pending
        assert.equal(download.suggestedFilename(),'Luma.apk')
        const bytes=await readFile(await download.path())
        assert.equal(createHash('sha256').update(bytes).digest('hex'),'18a82f46afc852ffd5cc9b9ed52080e62a017b2e20bf0379b1ea1e1814754776')
        assert.equal(page.url(),before)
        console.log(selector,bytes.length,'bytes verified')
        files.push(bytes.length)
      }
    }
    assert.deepEqual(errors,[])
    console.log(width,'passed')
    await page.close()
  }
} finally { await browser.close() }
