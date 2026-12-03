/** Browser geometry regression for DSH's translation and transcript DOM contracts. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, devices, webkit } from 'playwright-core'

const client = await readFile(process.env.DSH_TEST_CLIENT ??
  new URL('../lib/client.js', import.meta.url), 'utf8')
const android = process.env.DSH_TEST_BROWSER === 'chromium'
const browser = await (android ? chromium : webkit).launch(!android && process.env.WEBKIT_EXECUTABLE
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
  const page = await browser.newPage(touch ? devices[android ? 'Pixel 7' : 'iPhone 13'] : {viewport:{width:390,height:800}})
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

  const cases = [
    ['持续生成时仍固定历史阅读位置', async page => {
      await sample(page, '#outer', '#reader')
      const before = await y(page, '#outer', '#reader')
      await page.evaluate(() => {
        document.querySelector('[data-chat-view]').setAttribute('data-chat-motion', '')
        const p = document.querySelector('#outside-0')
        p.textContent = '模型仍在输出，此时旧译文回来'
        p.style.height = '165px'
      })
      await frame(page)
      assert.ok(delta(await y(page, '#outer', '#reader'), before) <= 1)
    }],
    ['整个翻译容器替换时仍固定同一段', async page => {
      await sample(page, '#outer', '#inner', 25)
      await sample(page, '#inner', '#inside-12', 10)
      const before = await y(page, '#inner', '#inside-12')
      await page.locator('#inner [data-cot-translation]').evaluate(wrapper => {
        const next = wrapper.cloneNode(true)
        next.querySelector('#inside-0').style.height = '175px'
        wrapper.replaceWith(next)
      })
      await frame(page)
      assert.ok(delta(await y(page, '#inner', '#inside-12'), before) <= 1)
    }],
    ['同一次 Markdown 提交中短暂清空不会把读者夹回顶部', async page => {
      await sample(page, '#outer', '#inner', 25)
      await sample(page, '#inner', '#inside-12', 10)
      const before = await y(page, '#inner', '#inside-12')
      const clamped = await page.locator('#inner [data-text]').evaluate(container => {
        const host = container.closest('[data-step-process-body]')
        const before = host.scrollTop
        const next = container.cloneNode(true)
        next.querySelector('#inside-0').style.height = '175px'
        container.replaceChildren()
        const during = host.scrollTop
        container.replaceWith(next)
        return during < before
      })
      if (!android) assert.ok(clamped, 'WebKit must observe the intermediate scroll range in this fixture')
      await frame(page)
      assert.ok(delta(await y(page, '#inner', '#inside-12'), before) <= 1)
    }],
    ['前面新增 Markdown 段落时按未改变的文字定位', async page => {
      await sample(page, '#outer', '#inner', 25)
      await sample(page, '#inner', '#inside-12', 10)
      const before = await y(page, '#inner', '#inside-12')
      await page.locator('#inner [data-text]').evaluate(container => {
        // Model a Markdown renderer that reuses nodes by index, not by source text.
        const blocks = Array.from(container.children)
        container.append(blocks.at(-1).cloneNode(true))
        for (let i = blocks.length - 1; i > 2; i--) {
          container.children[i + 1].textContent = blocks[i].textContent
          container.children[i + 1].id = blocks[i].id
        }
        container.children[3].textContent = '翻译在前面多出一段'
        container.children[3].id = 'new-paragraph'
      })
      await frame(page)
      assert.ok(delta(await y(page, '#inner', '#inside-12'), before) <= 1)
    }],
    ['首次挂载翻译容器时固定历史阅读位置', async page => {
      const removed = await page.locator('#outside-0').evaluate(p => {
        const wrapper = p.closest('[data-cot-translation]')
        const html = wrapper.outerHTML
        wrapper.remove()
        return html
      })
      await sample(page, '#outer', '#reader', -100)
      const before = await y(page, '#outer', '#reader')
      await page.locator('[data-chat-anchor-key="translated-history"]').evaluate((row, html) => {
        row.innerHTML = html
      }, removed)
      await frame(page)
      assert.ok(delta(await y(page, '#outer', '#reader'), before) <= 1)
    }],
    ['切换原文时保留长段落内的大致位置', async page => {
      await page.locator('#inside-12').evaluate(p => { p.style.height = '480px' })
      await sample(page, '#outer', '#inner', 25)
      await sample(page, '#inner', '#inside-12', -240)
      await page.locator('#inner [data-cot-translation]').evaluate(wrapper => {
        wrapper.dataset.translationView = 'original'
        const p = wrapper.querySelector('#inside-12')
        p.textContent = '切换后整段长度只有一半'
        p.style.height = '240px'
      })
      await frame(page)
      assert.ok(delta(await y(page, '#inner', '#inside-12'), -120) <= 1)
    }],
    ['译文延迟撑高时仍固定阅读位置', async page => {
      await sample(page, '#outer', '#reader')
      const before = await y(page, '#outer', '#reader')
      await page.locator('#outside-0').evaluate(p => { p.textContent = 'Markdown 中的图片稍后加载' })
      await frame(page)
      await page.locator('#outside-0').evaluate(p => { p.style.height = '140px' })
      await frame(page)
      assert.ok(delta(await y(page, '#outer', '#reader'), before) <= 1)
    }],
    ['浏览器原生滚动锚定不会重复补偿', async page => {
      await page.locator('#outer').evaluate(el => { el.style.overflowAnchor = 'auto' })
      await sample(page, '#outer', '#reader')
      const before = await y(page, '#outer', '#reader')
      await page.locator('#outside-2').evaluate(p => {
        p.textContent = '浏览器开启原生锚定时的新译文'
        p.style.height = '118px'
      })
      await frame(page)
      assert.ok(delta(await y(page, '#outer', '#reader'), before) <= 1)
    }],
    ['同一帧手动滚动后译文不拉回旧位置', async page => {
      await sample(page, '#outer', '#reader')
      const expected = await page.locator('#outer').evaluate(host => {
        host.scrollTop += 190
        const top = host.scrollTop
        const p = host.querySelector('#outside-0')
        p.textContent = '滚动以后才收到旧译文'
        p.style.height = '165px'
        return top
      })
      await frame(page)
      assert.equal(await page.locator('#outer').evaluate(el => el.scrollTop), expected)
    }],
    ['尾部译文变高或变矮时都逐帧过渡', async page => {
      await page.evaluate(() => {
        const host = document.querySelector('#outer')
        document.querySelector('[data-chat-view]').setAttribute('data-chat-following-tail', '')
        new ResizeObserver(() => { host.scrollTop = host.scrollHeight }).observe(host.firstElementChild)
        host.scrollTop = host.scrollHeight
      })
      await frame(page)
      const record = async action => {
        await page.evaluate(() => {
          const host = document.querySelector('#outer')
          window.__trace = []
          const loop = () => {
            // The line above the paragraphs that change height: it slides as the block reflows.
            const line = document.querySelector('#outside-0')
            window.__trace.push([host.scrollTop, host.scrollHeight - host.clientHeight,
              line.getBoundingClientRect().top - host.getBoundingClientRect().top])
            if (window.__trace.length < 90) requestAnimationFrame(loop)
          }
          requestAnimationFrame(loop)
        })
        await action()
        await page.waitForTimeout(600)
        return page.evaluate(() => window.__trace)
      }
      const check = (trace, label) => {
        const steps = trace.slice(1).map((sample, index) => Math.abs(sample[2] - trace[index][2]))
        const last = trace.at(-1)
        assert.ok(last[1] - last[0] <= 1, label + ' ends at the floor: ' + JSON.stringify(last))
        assert.ok(Math.max(...steps) <= 25, label + ' moved ' + Math.max(...steps) + 'px in one frame')
        assert.ok(steps.filter(step => step > 0.5).length >= 3, label + ' must span frames: ' + JSON.stringify(steps))
        return Math.abs(last[2] - trace[0][2])
      }
      const resize = (height, text) => page.locator('#outside-1').evaluate((_, change) => {
        for (const id of ['outside-1', 'outside-2']) {
          const block = document.getElementById(id)
          block.textContent = change.text
          block.style.height = change.height
        }
      }, { height, text })
      assert.ok(check(await record(() => resize('6px', '译文更短了')), 'A shorter translation') > 50)
      assert.ok(check(await record(() => resize('78px', '译文变长了'.repeat(6))), 'A longer translation') > 50)
    }],
    ['手指停在屏幕上时滚动保护不抢控制权', async page => {
      await sample(page, '#outer', '#inner', 25)
      await sample(page, '#inner', '#inside-12', 10)
      await page.locator('#inside-12').dispatchEvent('touchstart', { bubbles: true })
      const top = await page.locator('#inner').evaluate(el => el.scrollTop)
      await page.locator('#inside-2').evaluate(p => {
        p.textContent = '手指仍在屏幕上'
        p.style.height = '140px'
      })
      await frame(page)
      assert.equal(await page.locator('#inner').evaluate(el => el.scrollTop), top)
      await page.locator('#inside-12').dispatchEvent('touchend', { bubbles: true })
      const before = await y(page, '#inner', '#inside-12')
      await page.locator('#inside-2').evaluate(p => {
        p.textContent = '手指放开后的新译文'
        p.style.height = '55px'
      })
      await frame(page)
      assert.ok(delta(await y(page, '#inner', '#inside-12'), before) <= 1)
    }],
  ]
  const failures = []
  for (const [name, run] of cases) {
    const page = await setup(true)
    try { await run(page) }
    catch (error) { failures.push(Error(name + ': ' + error.message, {cause: error})) }
    finally { await page.close() }
  }
  if (failures.length) throw new AggregateError(failures, '移动端翻译回归失败')

  const desktop = await setup(false)
  await sample(desktop, '#outer', '#reader')
  const desktopTop = await desktop.locator('#outer').evaluate(el => el.scrollTop)
  await desktop.locator('#outside-0').evaluate(p => { p.textContent = '桌面测试'; p.style.height = '140px' })
  await frame(desktop)
  assert.equal(await desktop.locator('#outer').evaluate(el => el.scrollTop), desktopTop, 'A narrow desktop window is not a touch device')
  console.log('PASS: mobile translation geometry; outer and nested reading, streaming, remounts, Markdown, gestures, tail and narrow desktop')
} finally { await browser.close() }