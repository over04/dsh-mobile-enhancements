import assert from 'node:assert/strict'

// Each burst changes at least two things in the same rendered update. Values model
// geometry inside one open conversation; viewport changes do not emulate OS chrome.
const bursts = [
  ['正文增长、Markdown 回缩、译文回填', [
    { reply: 280, translation: 255 },
    { reply: 235, translation: 295, translated: false },
    { reply: 325, translation: 240, translated: true },
  ]],
  ['工具出现/完成、思考展开、正文继续', [
    { tool: ['tool-call', 65], thought: 85, reply: 225 },
    { tool: ['tool-result', 170], thought: 135, reply: 265 },
    { tool: ['tool-result', 54], thought: 0, reply: 300 },
  ]],
  ['译文增长/变短、原文切换和思考区重排', [
    { translation: 290, translated: true, innerText: 105, reply: 240 },
    { translation: 145, translated: false, innerText: 44, reply: 270 },
    { translation: 265, translated: true, innerText: 70, reply: 295 },
  ]],
  ['键盘等效压缩、候选区变化、输入框增高', [
    { viewport: 218, composer: 48, reply: 245 },
    { viewport: 202, composer: 84, reply: 275, translation: 260 },
    { viewport: 280, composer: 18, reply: 310, tool: ['tool-result', 55] },
  ]],
  ['可见区域宽高改动、重新换行和译文回填', [
    { width: 300, viewport: 230, translation: 280, reply: 250 },
    { width: 275, viewport: 252, translation: 300, thought: 88 },
    { width: 350, viewport: 280, translation: 225, reply: 310 },
  ]],
  ['媒体占位加载/失败/重试、工具结果增长', [
    { media: 45, tool: ['tool-call', 68], reply: 235 },
    { media: 128, tool: ['tool-result', 145], reply: 270 },
    { media: 30, tool: ['tool-result', 90], translation: 280, reply: 280 },
    { media: 165, tool: ['tool-result', 150], reply: 310 },
  ]],
  ['停止生成、最终重排、重新生成', [
    { reply: 245, streaming: false, thought: 73 },
    { reply: 193, streaming: false, thought: 0, translation: 184 },
    { reply: 212, streaming: true, thought: 90, translation: 265 },
    { reply: 295, tool: ['tool-result', 90], innerText: 76 },
  ]],
  ['长工具输出展开/收起、思考区增补、回复回缩', [
    { tool: ['tool-result', 172], innerText: 98, thought: 70, reply: 270 },
    { tool: ['tool-result', 70], innerText: 48, thought: 134, reply: 238 },
    { tool: ['tool-result', 120], innerText: 79, thought: 87, reply: 302 },
  ]],
]

const modes = [
  ['跟随底部', 'tail'],
  ['停在历史段落', 'read'],
  ['上滑中快速换向', 'drag'],
  ['松手后向历史滑行', 'momentum'],
  ['手势取消后立即重新上滑', 'cancel'],
  ['思考区内滑动', 'inner'],
  ['从思考区滑到外层', 'chain'],
  ['上翻后点回到底部', 'return'],
]

export function mobileChatMatrix({ land, atTail, y }) {
  return bursts.flatMap(([burst, patches]) => modes.map(([modeName, mode]) => [
    modeName + ' × ' + burst,
    async page => {
      const host = page.locator('#outer')
      const nested = mode === 'inner' || mode === 'chain'
      await host.evaluate(outer => {
        outer.querySelector('#tip').innerHTML = [
          '<section id="matrix-tool" hidden></section>',
          '<div id="matrix-media" role="img" aria-label="异步媒体占位" hidden></div>',
          '<section data-chat-flow-kind="assistant-step"><div id="matrix-live" data-streaming>',
          '<p style="height:210px">正在生成的正文</p></div></section>',
        ].join('')
      })
      await atTail(page)
      if (nested) {
        await land(page, '#outer', '#inner', 50)
        assert.ok(Math.abs((await y(page, '#outer', '#inner')) - 50) <= 1, '思考区必须先放进可见区域')
        await host.locator('#inner').evaluate((inner, mode) => { inner.scrollTop = mode === 'inner' ? 395 : 20 }, mode)
      } else if (mode === 'read' || mode === 'return') await land(page, '#outer', '#reader')
      const before = await y(page, '#outer', '#reader')
      const result = await host.evaluate(async (outer, { mode, patches }) => {
        const inner = outer.querySelector('#inner')
        const flow = outer.querySelector('#flow')
        const follow = flow.parentElement
        const reading = outer.querySelector('#reader')
        const translation = outer.querySelector('#old-text')
        const thought = outer.querySelector('#stream')
        const tool = outer.querySelector('#matrix-tool')
        const media = outer.querySelector('#matrix-media')
        const reply = outer.querySelector('#matrix-live')
        const composer = outer.querySelector('#composer')
        const nested = mode === 'inner' || mode === 'chain'
        const moving = nested || mode === 'drag' || mode === 'momentum' || mode === 'cancel'
        const touchTarget = nested ? inner : outer
        const writes = []
        const saved = [outer, inner].map(port => [port, port.scrollTo])
        for (const [port, scrollTo] of saved) {
          port.scrollTo = function (...args) { writes.push(port.id); return scrollTo.apply(this, args) }
        }
        const measure = () => ({ outerTop: outer.scrollTop, innerTop: inner.scrollTop,
          gap: outer.scrollHeight - outer.clientHeight - outer.scrollTop,
          line: reading.getBoundingClientRect().top - outer.getBoundingClientRect().top })
        let finger = 44
        const touch = (type, dy = 0) => {
          finger += dy
          const event = new Event(type, { bubbles: true })
          Object.defineProperty(event, 'touches', {
            value: type === 'touchend' || type === 'touchcancel' ? [] : [{ target: touchTarget, clientX: 100, clientY: finger }],
          })
          touchTarget.dispatchEvent(event)
        }
        const resize = (el, height) => { if (height !== undefined) el.style.height = height + 'px' }
        const update = patch => {
          resize(outer, patch.viewport)
          if (patch.width) outer.style.width = patch.width + 'px'
          resize(composer, patch.composer)
          resize(translation, patch.translation)
          if (patch.translated !== undefined) translation.textContent = patch.translated ? '变长或变短的思考译文' : 'Original reasoning'
          if (patch.thought !== undefined) {
            thought.parentElement.hidden = !patch.thought
            resize(thought, patch.thought)
          }
          resize(inner.querySelector('#inner-2'), patch.innerText)
          if (patch.tool) {
            tool.hidden = false
            tool.dataset.chatFlowKind = patch.tool[0]
            tool.textContent = patch.tool[0]
            resize(tool, patch.tool[1])
          }
          if (patch.media) { media.hidden = false; resize(media, patch.media) }
          const paragraph = reply.firstElementChild
          resize(paragraph, patch.reply)
          if (patch.width) {
            paragraph.style.height = 'auto'
            paragraph.textContent = '手机聊天正文在可见宽度改变后重新换行。'.repeat(20)
          }
          if (patch.streaming !== undefined) reply.toggleAttribute('data-streaming', patch.streaming)
        }
        const rendered = change => new Promise(resolve => requestAnimationFrame(() => {
          const expected = change()
          const channel = new MessageChannel()
          channel.port1.onmessage = () => {
            channel.port1.close()
            channel.port2.close()
            resolve({ expected, ...measure(), writes: writes.splice(0) })
          }
          channel.port2.postMessage(null)
        }))
        try {
          if (moving) touch('touchstart')
          if (mode === 'drag' || mode === 'momentum' || mode === 'cancel') {
            touch('touchmove', 304)
            outer.scrollTop -= 304
            await rendered(() => {}) // Let the initial upward landing reach the controller.
            if (mode === 'momentum') touch('touchend')
            if (mode === 'cancel') touch('touchcancel')
          }
          if (mode === 'return') follow.removeAttribute('data-chat-following-tail')
          const trace = []
          for (const [i, patch] of patches.entries()) {
            trace.push(await rendered(() => {
              if (mode === 'cancel' && i === 1) { finger = 44; touch('touchstart') }
              if (moving && !(mode === 'cancel' && i === 0)) {
                const dy = mode === 'drag' ? [22, -14, 26, -9][i] : 18 + i * 2
                if (mode !== 'momentum') touch('touchmove', dy)
                if (mode === 'chain') {
                  const innerBefore = inner.scrollTop
                  inner.scrollTop -= dy
                  outer.scrollTop -= dy - (innerBefore - inner.scrollTop)
                } else if (nested) inner.scrollTop -= dy
                else outer.scrollTop -= dy
              }
              // Simulate the in-chat return action racing with the next content chunk.
              if (mode === 'return' && i === 1) {
                outer.scrollTop = outer.scrollHeight
                follow.setAttribute('data-chat-following-tail', '')
              }
              const expected = measure()
              update(patch)
              return expected
            }))
          }
          if (moving && mode !== 'momentum') touch('touchend')
          // Include the first idle sample after the controller's momentum window expires.
          if (moving) await new Promise(resolve => setTimeout(resolve, 190))
          return { trace, after: measure() }
        } finally {
          for (const [port, scrollTo] of saved) port.scrollTo = scrollTo
        }
      }, { mode, patches })
      const { trace, after } = result
      const near = (actual, expected) => Math.abs(actual - expected) <= 1
      for (const [i, sample] of trace.entries()) {
        const detail = '第 ' + (i + 1) + ' 次组合更新：' + JSON.stringify(sample)
        if (mode === 'tail' || mode === 'return' && i > 0) assert.ok(near(sample.gap, 0), detail)
        else if (mode === 'read' || mode === 'return') assert.ok(near(sample.line, before), detail)
        else {
          assert.deepEqual(sample.writes, [], detail)
          assert.ok(near(sample.outerTop, sample.expected.outerTop) && near(sample.innerTop, sample.expected.innerTop), detail)
        }
      }
      if (mode === 'tail' || mode === 'return') await atTail(page)
      else if (mode === 'read') assert.ok(near(after.line, before), JSON.stringify(after))
      else {
        const last = trace.at(-1)
        assert.ok(near(after.outerTop, last.outerTop) && near(after.innerTop, last.innerTop),
          '手势结束后发生额外位移：' + JSON.stringify({ last, after }))
        if (mode === 'chain') assert.ok(near(trace[0].innerTop, 2) && near(trace[1].innerTop, 0) &&
          near(trace[1].outerTop, trace[0].outerTop - 18), '内层先滑到底，余下距离才交给外层：' + JSON.stringify(trace))
      }
    },
    true,
  ]))
}
