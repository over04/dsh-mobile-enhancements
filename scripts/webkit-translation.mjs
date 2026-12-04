/** Real-browser layout tests for the mobile conversation scrollport (no model/network required). */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, devices, webkit } from 'playwright-core'

const client = await readFile(process.env.DSH_TEST_CLIENT ?? new URL('../lib/client.js', import.meta.url), 'utf8')
const android = process.env.DSH_TEST_BROWSER === 'chromium'
const browser = await (android ? chromium : webkit).launch(!android && process.env.WEBKIT_EXECUTABLE
  ? { executablePath: process.env.WEBKIT_EXECUTABLE } : {})
const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 0; }
  #outer { height: 280px; overflow-y: auto; overflow-anchor: none; }
  #inner { max-height: 160px; overflow-y: auto; overflow-anchor: none; }
  p { height: 34px; line-height: 20px; margin: 0; }
  .space { height: 410px; }
  .disclosure[hidden] { display: none; }
</style>
<div id="outer" data-conversation-scroll>
  <div data-chat-following-tail><div data-chat-flow id="flow">
    <section data-chat-anchor-key="history-thought">
      <div id="translation" data-cot-translation="true"><p id="old-text" style="height: 210px">Earlier thought being translated</p></div>
    </section>
    <section data-chat-anchor-key="history"><p id="reader">Reading an earlier message</p><div class="space"></div></section>
    <section data-chat-anchor-key="group" data-step-process>
      <div id="inner" data-step-process-body><div data-chat-flow data-step-process-content>
        <section data-chat-anchor-key="group-thought">
          ${Array.from({ length: 20 }, (_, i) => '<p id="inner-' + i + '">Thought paragraph ' + i + '</p>').join('')}
        </section>
      </div></div>
    </section>
    <section data-chat-anchor-key="live">
      <button id="disclosure" onclick="this.nextElementSibling.hidden = false">Expand thought</button>
      <div class="disclosure" hidden><p id="stream">Live thinking</p></div>
    </section>
    <div id="tip"></div>
  </div></div>
  <div data-composer-seat id="composer" style="height:16px"></div>
</div>`

async function setup(touch = true) {
  const page = await browser.newPage(touch ? devices[android ? 'Pixel 7' : 'iPhone 13'] : { viewport: { width: 390, height: 800 } })
  await page.setContent(html)
  await page.evaluate(() => {
    window.__ModuleLoader__ = { load(record) {
      record.factory().apply({ effect(mount) { window.disposeMobile = mount() }, inject() {} })
    } }
  })
  await page.addScriptTag({ content: client })
  await frames(page)
  return page
}

const y = (page, port, anchor) => page.locator(port).evaluate((el, selector) =>
  document.querySelector(selector).getBoundingClientRect().top - el.getBoundingClientRect().top, anchor)
const bottom = (page, port) => page.locator(port).evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop)
const land = async (page, port, anchor = null, offset = 12) => {
  await page.locator(port).evaluate((el, { anchor, offset }) => {
    const target = anchor ? el.scrollTop + document.querySelector(anchor).getBoundingClientRect().top -
      el.getBoundingClientRect().top - offset : el.scrollHeight
    if (anchor && target !== el.scrollTop) el.dispatchEvent(new WheelEvent('wheel', { deltaY: target - el.scrollTop, bubbles: true }))
    el.scrollTop = target
  }, { anchor, offset })
  await frames(page)
}
const atTail = async (page, port = '#outer') => {
  await frames(page)
  assert.ok(Math.abs(await bottom(page, port)) <= 1, 'Gap at ' + port + ': ' + await bottom(page, port))
}
const height = (page, selector, px) => page.locator(selector).evaluate((el, px) => { el.style.height = px + 'px' }, px)

const cases = [
  ['翻译回填与新工具同一帧到达，底部始终贴住', async page => {
    await land(page, '#outer')
    const during = await page.evaluate(() => {
      const host = document.querySelector('#outer')
      const before = host.scrollTop
      // Force WebKit to lay out the short intermediate transcript before the tool arrives.
      document.querySelector('#old-text').style.height = '30px'
      const clamped = host.scrollTop < before
      // The host indicator can lag/release while it samples scroll delivery.
      document.querySelector('[data-chat-following-tail]').removeAttribute('data-chat-following-tail')
      document.querySelector('#tip').innerHTML = '<section data-chat-anchor-key="tool" data-chat-flow-kind="tool-call" style="height:240px">New tool</section>'
      return clamped
    })
    assert.ok(during, 'The intermediate layout must clamp the scroll offset')
    await atTail(page)
    await height(page, '#old-text', 295)
    await atTail(page)
    assert.equal(await page.locator('#translation').evaluate(el => el.style.height), '', 'Translation uses its natural height')
  }],
  ['展开思考、流式成长、工具完成和正文完成都继续跟随', async page => {
    await land(page, '#outer')
    await page.locator('#disclosure').evaluate(button => button.click())
    await atTail(page)
    for (const px of [63, 186, 268]) {
      await height(page, '#stream', px)
      await atTail(page)
    }
    for (const [kind, px] of [['tool-call', 134], ['tool-result', 58], ['assistant', 226], ['assistant', 310], ['turn-tail', 44]]) {
      await page.locator('#tip').evaluate((el, { kind, px }) => {
        el.innerHTML = '<section data-chat-flow-kind="' + kind + '" style="height:' + px + 'px">' + kind + '</section>'
      }, { kind, px })
      await atTail(page)
    }
    await height(page, '#outer', 218)
    await atTail(page)
  }],
  ['连续输出的每个渲染帧都贴底', async page => {
    await land(page, '#outer')
    const gaps = await page.evaluate(() => new Promise(resolve => {
      const host = document.querySelector('#outer')
      const oldText = document.querySelector('#old-text')
      const tip = document.querySelector('#tip')
      const channel = new MessageChannel()
      const samples = []
      let frame = 0
      function next() {
        requestAnimationFrame(() => {
          oldText.style.height = (frame % 2 ? 280 : 32) + 'px'
          // Force the intermediate range to be observed before a different-sized tool row arrives.
          void host.scrollTop
          const tool = document.createElement('div')
          tool.style.height = (frame % 3 === 0 ? 310 : 12 + frame * 9) + 'px'
          tip.replaceChildren(tool)
          channel.port2.postMessage(null)
        })
      }
      channel.port1.onmessage = () => {
        // On the first task after rendering, not after waiting for an extra frame to settle.
        samples.push(host.scrollHeight - host.clientHeight - host.scrollTop)
        if (++frame < 18) next()
        else { channel.port1.close(); channel.port2.close(); resolve(samples) }
      }
      next()
    }))
    assert.ok(gaps.every(gap => Math.abs(gap) <= 1), 'Bottom gap by frame: ' + JSON.stringify(gaps))
  }],
  ['原生回底标记恢复时接住同一批新输出', async page => {
    await land(page, '#outer', '#reader')
    await page.locator('#outer').evaluate(host => {
      const layout = host.querySelector('[data-chat-following-tail]')
      layout.removeAttribute('data-chat-following-tail')
      host.scrollTop = host.scrollHeight - host.clientHeight - 20
      host.querySelector('#tip').innerHTML = '<div style="height:160px">Tool completing during return to bottom</div>'
      layout.setAttribute('data-chat-following-tail', '')
    })
    await atTail(page)
  }],
  ['底部跟随不被上一轮留下的原生滚动偏移取消', async page => {
    await land(page, '#outer')
    await height(page, '#old-text', 62)
    await atTail(page)
    // A late native scroll may arrive after the resize and mutation have settled.
    await page.locator('#outer').evaluate(host => { host.scrollTop -= 235 })
    await atTail(page)
    await page.evaluate(() => {
      document.querySelector('[data-chat-following-tail]').removeAttribute('data-chat-following-tail')
      document.querySelector('#tip').innerHTML = '<div style="height:190px">New tool result</div>'
    })
    await atTail(page)
  }],
  ['向下滑时不会把反向布局位移误判成上翻', async page => {
    await land(page, '#outer')
    await page.locator('#outer').evaluate(host => {
      host.dispatchEvent(new WheelEvent('wheel', { deltaY: 45, bubbles: true }))
      host.scrollTop -= 192
      document.querySelector('#old-text').style.height = '480px'
    })
    await atTail(page)
  }],
  ['切回仍在输出的对话保留原来的底部跟随', async page => {
    await land(page, '#outer')
    await page.locator('#outer').evaluate(el => {
      el.querySelector('[data-chat-following-tail]')?.removeAttribute('data-chat-following-tail')
      el.hidden = true
    })
    await frames(page)
    await height(page, '#old-text', 580)
    await page.locator('#outer').evaluate(el => { el.hidden = false })
    await atTail(page)
  }],
  ['同时翻译和输出工具时，历史阅读行不漂移', async page => {
    await land(page, '#outer', '#reader')
    const before = await y(page, '#outer', '#reader')
    await page.evaluate(() => {
      document.querySelector('#old-text').style.height = '63px'
      document.querySelector('#tip').innerHTML = '<div class="space">A tool at the tail</div>'
    })
    await frames(page)
    assert.ok(Math.abs(await y(page, '#outer', '#reader') - before) <= 1)
    await height(page, '#old-text', 162)
    await frames(page)
    assert.ok(Math.abs(await y(page, '#outer', '#reader') - before) <= 1, 'Delayed reflow also retains the same reading line')
  }],
  ['思考滚动区和外部会话分别定位', async page => {
    await land(page, '#outer', '#inner', 38)
    await land(page, '#inner', '#inner-12')
    const before = await y(page, '#inner', '#inner-12')
    const outer = await page.locator('#outer').evaluate(el => el.scrollTop)
    await height(page, '#inner-2', 162)
    await frames(page)
    assert.ok(Math.abs(await y(page, '#inner', '#inner-12') - before) <= 1)
    assert.equal(await page.locator('#outer').evaluate(el => el.scrollTop), outer)
    await land(page, '#inner')
    await height(page, '#inner-2', 87)
    await atTail(page, '#inner')
    await height(page, '#inner-2', 212)
    await atTail(page, '#inner')
    assert.equal(await page.locator('#outer').evaluate(el => el.scrollTop), outer)
  }],
  ['主动上滑退出跟随并在滚回底部时恢复', async page => {
    await land(page, '#outer')
    await page.locator('#outer').evaluate(el => {
      const start = { clientX: 100, clientY: 100, target: document.querySelector('#disclosure') }
      const dispatch = (type, touches) => {
        const event = new Event(type, { bubbles: true })
        Object.defineProperty(event, 'touches', { value: touches })
        start.target.dispatchEvent(event)
      }
      dispatch('touchstart', [start])
      dispatch('touchmove', [{ ...start, clientY: 164 }])
      el.scrollTop -= 148
      document.querySelector('#tip').innerHTML = '<div style="height:105px">Tool during pan</div>'
      dispatch('touchend', [])
    })
    await frames(page)
    assert.ok(await bottom(page, '#outer') >= 148)
    await land(page, '#outer')
    await height(page, '#old-text', 264)
    await atTail(page)
  }],
  ['输入栏重挂载和输出同帧发生时继续贴底', async page => {
    await land(page, '#outer')
    await page.evaluate(() => {
      const composer = document.querySelector('#composer')
      composer.replaceWith(composer.cloneNode())
      document.querySelector('#tip').innerHTML = '<div style="height:176px">Tool result and composer remount</div>'
    })
    await atTail(page)
  }],
  ['输入栏重挂载时不丢失历史阅读位置', async page => {
    await land(page, '#outer', '#reader')
    const before = await y(page, '#outer', '#reader')
    await page.evaluate(() => {
      const composer = document.querySelector('#composer')
      composer.replaceWith(composer.cloneNode())
      document.querySelector('#old-text').style.height = '380px'
    })
    await frames(page)
    assert.ok(Math.abs(await y(page, '#outer', '#reader') - before) <= 1)
  }],
  ['相同开头的 Markdown 段落在重建后不会锚到第一段', async page => {
    await page.locator('#inner').evaluate(el => {
      const prefix = 'Repeated paragraph lead-in. '.repeat(6)
      for (const p of el.querySelectorAll('p')) p.textContent = prefix + p.id
    })
    await land(page, '#outer', '#inner', 38)
    await land(page, '#inner', '#inner-12')
    const before = await y(page, '#inner', '#inner-12')
    await page.locator('#inner [data-chat-anchor-key]').evaluate(row => {
      const copy = row.cloneNode(true)
      copy.querySelector('#inner-2').style.height = '180px'
      row.replaceWith(copy)
    })
    await frames(page)
    const after = await y(page, '#inner', '#inner-12')
    assert.ok(Math.abs(after - before) <= 1, 'Reading line moved from ' + before + ' to ' + after)
  }],
  ['向底部滚动但无需移动时，新内容仍贴底', async page => {
    await land(page, '#outer')
    await page.locator('#outer').evaluate(el => {
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: 81, bubbles: true }))
      document.querySelector('#tip').innerHTML = '<div style="height:125px">New output at bottom</div>'
    })
    await atTail(page)
  }],
  ['向下滑到末尾后，滚动余势不会在正文增长时解除跟随', async page => {
    await land(page, '#outer')
    await page.locator('#outer').evaluate(host => {
      host.dispatchEvent(new WheelEvent('wheel', { deltaY: 45, bubbles: true }))
      const end = host.scrollTop
      host.querySelector('#tip').innerHTML = '<p style="height:200px">New streamed answer</p>'
      host.scrollTop = end + 30
    })
    await atTail(page)
    await height(page, '#tip p', 275)
    await atTail(page)
  }],
  ['宿主折叠动画期间不抢滚动位置，结束后立即贴住流式正文', async page => {
    await land(page, '#outer')
    const samples = await page.locator('#outer').evaluate(host => new Promise(resolve => {
      const flow = host.querySelector('#flow')
      const tip = host.querySelector('#tip')
      const channel = new MessageChannel()
      const samples = []
      const start = host.scrollTop
      let frame = 0
      flow.setAttribute('data-input-fold', '')
      function next() {
        requestAnimationFrame(() => {
          tip.innerHTML = '<p style="height:' + (160 + frame * 40) + 'px">Streaming answer ' + frame + '</p>'
          host.scrollTop = start + frame * 30
          channel.port2.postMessage(null)
        })
      }
      channel.port1.onmessage = () => {
        samples.push(host.scrollTop - (start + frame * 30))
        if (++frame < 6) next()
        else {
          channel.port1.close()
          channel.port2.close()
          flow.removeAttribute('data-input-fold')
          resolve(samples)
        }
      }
      next()
    }))
    assert.ok(samples.every(offset => Math.abs(offset) <= 1), 'Offsets fighting the host per frame: ' + JSON.stringify(samples))
    await atTail(page)
  }],
  ['纯正文换行时浏览器先贴底，上翻手势可立即释放', async page => {
    await land(page, '#outer')
    await page.locator('#tip').evaluate(el => {
      el.innerHTML = '<section data-chat-flow-kind="assistant-step"><div data-streaming><p id="prose" style="height:auto;width:16em">老周低头看着那块表。</p></div></section>'
    })
    await atTail(page)
    const outer = page.locator('#outer')
    const samples = await outer.evaluate(async host => {
      const prose = host.querySelector('#prose')
      const gaps = []
      for (let i = 0; i < 16; i++) {
        await new Promise(resolve => requestAnimationFrame(() => {
          prose.append('秒针走得很轻，每一格都像踩在薄冰上。')
          // Read in the same callback, before a MutationObserver or ResizeObserver can issue a scroll write.
          gaps.push(host.scrollHeight - host.clientHeight - host.scrollTop)
          // A delayed host scroll with the previous layout's offset must not pull the tail away.
          host.scrollTop -= 18
          gaps.push(host.scrollHeight - host.clientHeight - host.scrollTop)
          resolve()
        }))
      }
      return gaps
    })
    assert.ok(samples.every(gap => Math.abs(gap) <= 1), 'Pure prose must pin in native layout, before JS: ' + samples)
    await outer.evaluate(host => {
      const finger = { clientX: 110, clientY: 80, target: host }
      const touch = (type, touches) => {
        const event = new Event(type, { bubbles: true })
        Object.defineProperty(event, 'touches', { value: touches })
        host.dispatchEvent(event)
      }
      touch('touchstart', [finger])
      if (host.hasAttribute('data-dsh-mobile-native-tail')) throw Error('Snap must release on touchstart')
      touch('touchmove', [{ ...finger, clientY: 220 }])
      host.scrollTop -= 140
      touch('touchend', [])
    })
    await frames(page)
    assert.ok(await bottom(page, '#outer') >= 139)
    await land(page, '#outer')
    await atTail(page)
    assert.equal(await outer.getAttribute('data-dsh-mobile-native-tail'), '')
    await page.locator('#prose').evaluate(el => el.parentElement.removeAttribute('data-streaming'))
    await atTail(page)
    assert.equal(await outer.getAttribute('data-dsh-mobile-native-tail'), null)
  }],
  ['正文回缩时沿用原生贴底，增长和空闲逐步收回留白', async page => {
    await land(page, '#outer')
    await page.locator('#tip').evaluate(el => {
      el.innerHTML = '<section data-chat-flow-kind="assistant-step"><div data-streaming>' +
        '<p id="reply-line">已显示的正文</p><p id="reply-tail" style="height:220px">尚未闭合的长链接</p></div></section>'
    })
    await atTail(page)
    const outer = page.locator('#outer')
    const room = () => outer.evaluate(el => Number.parseFloat(el.style.getPropertyValue('--dsh-mobile-tail-room')) || 0)
    const lineTop = () => page.locator('#reply-line').evaluate(el => el.getBoundingClientRect().top)
    const { before, shrunk, grown } = await outer.evaluate(async host => {
      const line = host.querySelector('#reply-line')
      const tail = host.querySelector('#reply-tail')
      const resize = async height => {
        tail.style.height = height + 'px'
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return {
          line: line.getBoundingClientRect().top,
          room: Number.parseFloat(host.style.getPropertyValue('--dsh-mobile-tail-room')) || 0,
          gap: host.scrollHeight - host.clientHeight - host.scrollTop,
        }
      }
      const before = line.getBoundingClientRect().top
      return { before, shrunk: await resize(164), grown: await resize(200) }
    })
    assert.ok(Math.abs(shrunk.line - before) <= 1, 'Existing prose jumped when the answer contracted')
    assert.ok(Math.abs(grown.line - before) <= 1, 'Growth should fill the reserve first: ' + JSON.stringify({ before, grown }))
    assert.equal(shrunk.room, 56)
    assert.equal(grown.room, 20)
    assert.ok([shrunk, grown].every(s => Math.abs(s.gap) <= 1))
    await page.waitForFunction(() => !document.querySelector('#outer').style.getPropertyValue('--dsh-mobile-tail-room'))
    await atTail(page)
    assert.ok(Math.abs(await lineTop() - before - 20) <= 1, 'At rest the tail must return to the true bottom')

    await height(page, '#reply-tail', 144)
    await atTail(page)
    assert.equal(await room(), 56)
    await outer.evaluate(el => {
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: -148, bubbles: true }))
      el.scrollTop -= 148
    })
    await frames(page)
    assert.equal(await room(), 0)
    assert.ok(await bottom(page, '#outer') >= 147, 'Explicit reader movement must release the reserve')
  }],
  ['切换会话和卸载后不继承旧的跟随状态', async page => {
    await land(page, '#outer')
    await page.locator('#flow').evaluate(flow => {
      const view = flow.closest('[data-conversation-scroll]')
      flow.closest('[data-chat-following-tail]')?.removeAttribute('data-chat-following-tail')
      flow.replaceWith(flow.cloneNode(true))
      view.scrollTop = 0
    })
    await frames(page)
    await height(page, '#old-text', 300)
    await frames(page)
    assert.equal(await page.locator('#outer').evaluate(el => el.scrollTop), 0)
    await land(page, '#outer')
    await page.evaluate(() => window.disposeMobile())
    await height(page, '#old-text', 480)
    await frames(page)
    assert.ok(await bottom(page, '#outer') >= 175)
  }],
  ['窄窗口桌面保持宿主原有行为', async page => {
    await land(page, '#outer')
    await height(page, '#old-text', 380)
    await frames(page)
    assert.ok(await bottom(page, '#outer') >= 165)
  }, false],
]

try {
  const failures = []
  for (const [label, run, touch] of cases) {
    const page = await setup(touch)
    try { await run(page); console.log('PASS: ' + label) }
    catch (error) { failures.push(new Error(label + ': ' + error.message, { cause: error })) }
    finally { await page.close() }
  }
  if (failures.length) throw new AggregateError(failures, '会话滚动布局回归失败')
} finally { await browser.close() }
