/** Browser geometry regression for DSH's translation and transcript DOM contracts. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { devices, webkit } from 'playwright-core'

const client = await readFile(process.env.DSH_TEST_CLIENT ??
  new URL('../lib/client.js', import.meta.url), 'utf8')
const browser = await webkit.launch(process.env.WEBKIT_EXECUTABLE
  ? { executablePath: process.env.WEBKIT_EXECUTABLE } : {})
const frame = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

const translation = (prefix, count) => `<div data-cot-translation="true" data-translation-view="translated">
  <div><button>查看原文</button></div>
  <div data-text>${Array.from({length:count}, (_, i) => `<p id="${prefix}-${i}">Original paragraph ${i}</p>`).join('')}</div>
</div>`
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 0; }
  [data-conversation-scroll], [data-step-process-body] { height: 280px; overflow-y: auto; overflow-anchor: none; }
  [data-step-process-body] { height: 168px; }
  section { padding: 0; }
  p { height: 38px; line-height:20px; margin:0; }
  .end { height: 680px; }
</style>
<div data-conversation-scroll id="outer">
  <div data-chat-view>
    <section data-chat-anchor-key="translated-history">${translation('outside', 4)}</section>
    <section data-chat-anchor-key="reader"><p id="reader">正在读的历史消息</p><div class="end"></div></section>
    <section data-step-process data-chat-anchor-key="group"><div data-step-process-body id="inner">
      <section data-chat-anchor-key="reasoning">${translation('inside', 42)}</section>
    </div></section>
    <div class="end"></div>
  </div>
</div>`

async function setup(touch) {
  const page = await browser.newPage(touch ? devices['iPhone 13'] : {viewport:{width:390,height:800}})
  await page.setContent(html)
  await page.evaluate(() => {
    window.__ModuleLoader__ = { load(record) {
      record.factory().apply({ effect(mount) { window.disposeMobile = mount() }, inject() {} })
    } }
  })
  await page.addScriptTag({ content: client })
  return page
}

function sample(page, port, target, top = 20) {
  return page.locator(port).evaluate((host, {target, top}) => {
    const row = host.querySelector(target)
    host.scrollTop += row.getBoundingClientRect().top - host.getBoundingClientRect().top - top
  }, {target, top}).then(() => frame(page))
}
const y = (page, port, anchor) => page.locator(port).evaluate((host, anchor) =>
  host.querySelector(anchor).getBoundingClientRect().top - host.getBoundingClientRect().top, anchor)
const delta = (a, b) => Math.abs(a - b)

try {
  const mobile = await setup(true)
  await sample(mobile, '#outer', '#reader')
  const prior = await y(mobile, '#outer', '#reader')
  for (const height of [120, 26, 108, 36]) {
    await mobile.locator('#outside-1').evaluate((p, h) => {
      p.textContent = '新的译文 ' + h
      p.style.height = h + 'px'
    }, height)
    await frame(mobile)
    assert.ok(delta(await y(mobile, '#outer', '#reader'), prior) <= 1, 'Reading anchor drifts as earlier translations stream')
  }

  await sample(mobile, '#outer', '#inner', 25)
  await sample(mobile, '#inner', '#inside-12', 10)
  const innerY = await y(mobile, '#inner', '#inside-12')
  const outerTop = await mobile.locator('#outer').evaluate(el => el.scrollTop)
  await mobile.locator('#inside-4').evaluate(p => {
    p.style.height = '128px'
    p.textContent = '本段翻译后突然换行'
  })
  await frame(mobile)
  assert.ok(delta(await y(mobile, '#inner', '#inside-12'), innerY) <= 1, 'Nested reasoning port must retain its own reading point')
  assert.equal(await mobile.locator('#outer').evaluate(el => el.scrollTop), outerTop, 'Compensation must not scroll the outer host for a nested change')
  await mobile.locator('#inside-12').evaluate(p => {
    const next = p.cloneNode()
    next.textContent = '该段被新的 Markdown DOM 替换'
    p.replaceWith(next)
    const earlier = next.parentElement.querySelector('#inside-1')
    earlier.style.height = '90px'
    earlier.textContent = '更早的段落也更新了'
  })
  await frame(mobile)
  assert.ok(delta(await y(mobile, '#inner', '#inside-12'), innerY) <= 1, 'The corresponding paragraph is used when its old DOM was replaced')

  await mobile.locator('#inner').evaluate(el => { el.scrollTop = el.scrollHeight })
  await frame(mobile)
  await mobile.locator('#inside-0').evaluate(p => { p.textContent = '思考区固定到底部'; p.style.height = '150px' })
  await frame(mobile)
  assert.ok(await mobile.locator('#inner').evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop <= 1),
    'A pinned nested reasoning scrollport follows without a second animation')

  await sample(mobile, '#inner', '#inside-12', 10)
  await mobile.locator('#inner').dispatchEvent('touchmove')
  const active = await mobile.locator('#inner').evaluate(el => el.scrollTop)
  await mobile.locator('#inside-2').evaluate(p => { p.textContent = '活动触摸期间更新'; p.style.height = '82px' })
  await frame(mobile)
  assert.equal(await mobile.locator('#inner').evaluate(el => el.scrollTop), active, 'A touch gesture owns scrolling')

  await mobile.locator('#outer').evaluate(el => {
    el.querySelector('[data-chat-view]').setAttribute('data-chat-following-tail','')
    // Fixture models the host's existing tail-follow behavior.
    const ro = new ResizeObserver(() => { el.scrollTop = el.scrollHeight })
    ro.observe(el.firstElementChild)
    el.scrollTop = el.scrollHeight
  })
  await frame(mobile)
  await mobile.locator('#outside-0').evaluate(p => { p.textContent = '尾部跟随时更新'; p.style.height = '148px' })
  await frame(mobile)
  assert.ok(await mobile.locator('#outer').evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop <= 1),
    'Native tail-follow should stay in charge')
  await mobile.close()

  const desktop = await setup(false)
  await sample(desktop, '#outer', '#reader')
  const desktopTop = await desktop.locator('#outer').evaluate(el => el.scrollTop)
  await desktop.locator('#outside-0').evaluate(p => { p.textContent = '桌面测试'; p.style.height = '140px' })
  await frame(desktop)
  assert.equal(await desktop.locator('#outer').evaluate(el => el.scrollTop), desktopTop, 'A narrow desktop window is not a touch device')
  console.log('PASS: mobile translation geometry; outer anchoring, nested reasoning, replacement, gesture, tail and narrow desktop')
} finally { await browser.close() }
