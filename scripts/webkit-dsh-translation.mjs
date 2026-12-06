/** Exercise DSH’s native translation, tool calls and streamed replies against the conversation scrollport. */
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { chromium, devices, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
if (!process.env.DSH_PREFIX || (!process.env.DSH_BIN && !process.env.DSH_CLI)) throw Error('Run this fixture using the shared dsh-compat exec command')
const binary = process.env.DSH_CLI ? process.execPath : process.env.DSH_BIN
const cliArgs = process.env.DSH_CLI ? [process.env.DSH_CLI] : []
const require = createRequire(join(process.env.DSH_PREFIX,'package.json'))
const load = name => import(pathToFileURL(require.resolve(name)).href)
const { Context } = await load('@deepseek-ai/cordis')
const { SessionId, Session, SESSION_FORMAT_VERSION } = await load('@deepseek-ai/dsh-session')
const { createUserMessage, createAssistantMessage, createSystemMessage } = await load('@deepseek-ai/dsh-llm')
const persistence = await load('@deepseek-ai/dsh-session-persistence-jsonl')
const temp = await mkdtemp(join(tmpdir(),'dsh-translation-proof-'))
const doc=join(temp,'Documents'), cwd=join(doc,'deepseek-harness','default-workspace')
const sessions=join(temp,'sessions')
await mkdir(cwd,{recursive:true})
const id = SessionId('mobile-translation-test')
const title = 'Translation reading fixture'
const who = { provider:'deepseek-official',model:'deepseek-v4-flash' }
const seed = new Context()
await seed.plugin(persistence,{root:sessions})
const session = Session.create(id)
const now = Date.now()
for(let turn=1;turn<=5;turn++){
  const step=1
  session.append('turn/start',{turn})
  session.append('step/start',{turn,step})
  if(turn===1)session.append('system/message',{turn,step,message:createSystemMessage('fixture')},{surfaceOp:'append'})
  const message=session.append('user/message',createUserMessage({content:[{type:'text',text:'Question '+turn}],source:{kind:'user'}}),{surfaceOp:'append'})
  if(turn===1)session.append('session/title',{title,messageSeqs:[message.seq],source:{kind:'fallback'}})
  const content = []
  if(turn===2) content.push({type:'reasoning',text:Array.from({length:18},(_,i)=>'Reasoning fragment '+(i+1)+'. '+ 'This is a long paragraph that is easy to locate in a mobile reasoning panel. '.repeat(3)).join('\n\n')})
  content.push({type:'text',text:'ANSWER '+turn+'\n\n'+('Long answer for scrolling around the test transcript. '.repeat(18))})
  session.append('assistant/message',{turn,step,stream:[],message:createAssistantMessage({content,source:who}),usage:{inputTokens:40,outputTokens:50}},{surfaceOp:'append'})
  session.append('step/end',{turn,step})
  session.append('turn/end',{turn,reason:{kind:'completed'}})
}
const handle=await seed.sessionPersistence.create({version:SESSION_FORMAT_VERSION,id,cwd,createdAt:now,isSeeded:false,delegationDepth:0})
await handle.append(session.snapshotEvents())
await handle.close()
await seed.fiber.dispose()
let release
const pending = new Promise(r=>{release=r})
let requests=0
let modelRequests = 0
const { promise: thinkingMore, resolve: sendThinkingMore } = Promise.withResolvers()
const { promise: answerStream, resolve: streamAnswer } = Promise.withResolvers()
const { promise: answerComplete, resolve: finishAnswer } = Promise.withResolvers()
const { promise: answerContinuation, resolve: continueAnswer } = Promise.withResolvers()
const { promise: secondRequest, resolve: reachedSecondRequest } = Promise.withResolvers()
const { promise: toolReady, resolve: sendTool } = Promise.withResolvers()
const { promise: shortTranslation, resolve: sendShort } = Promise.withResolvers()
const { promise: longTranslation, resolve: sendLong } = Promise.withResolvers()
const { promise: followingStep, resolve: secondStep } = Promise.withResolvers()
const links = process.env.DSH_TEST_DIRECT_REPLY === 'links'
const direct = links || process.env.DSH_TEST_DIRECT_REPLY === '1'
const gestureMatrix = process.env.DSH_TEST_GESTURES === '1'
if (gestureMatrix && (direct || process.env.DSH_TEST_BROWSER !== 'chromium' || process.env.DSH_TEST_DEVICE === 'desktop')) {
  throw Error('Gesture combinations require the Chromium mobile tool-and-reply fixture')
}
const answerStart = direct ? '修表的人' : 'Live answer after the tool.'
const answerEnd = direct ? '老周把表推回到她面前。' : 'Streaming answer paragraph 24.'
const paragraphs = [
  '“师傅，”她说，“我没说要修准。”',
  '老周抬起头。',
  '“我要它慢三分钟。就三分钟，不多不少。”',
  '灯在他头顶嗡嗡地响。他把放大镜往上推了推，额头上一道红印。',
  '“慢三分钟，是个什么用法？”',
  '女人看了他一眼，像在掂量这个人值不值得说。“我爸走的那天早上，这块表停过一次。后来我拿去修，修回来就慢三分钟。他一直戴着，说这表好，跟我妈对得上。”',
  '“对得上？”',
  '“我妈那块快三分钟。”她说得很平，“两个人的表，差三分钟，一辈子没对上过。”',
  '老周没说话。他低头看那块表，秒针在走，走得很轻，每一格都像踩在薄冰上。',
  '“我爸去年冬天没的。”女人说，“现在这表自己准了。我戴了半年，它一分不差。我受不了。”',
]
const proseChunks = links
  ? Array.from({ length: 7 }, (_, i) => [
    '\n\n这是正文第 ' + (i + 1) + ' 段。详情见 [使用说明](',
    'https://example.com/guide/' + 'mobile/streaming/chapter/'.repeat(6),
    'application/example', ')。',
  ]).flat().concat('\n\n' + answerEnd)
  : direct ? ('\n\n' + [...paragraphs, ...paragraphs, answerEnd].join('\n\n')).match(/.{1,4}|\n+/gu)
  : Array.from({ length: 24 }, (_, i) => '\n\nStreaming answer paragraph ' + (i + 1) + '. ' +
    'This line wraps as the answer grows on the phone screen. '.repeat(3))
const translator=createServer(async (req,res)=>{
  const chunks=[]
  for await(const b of req)chunks.push(b)
  const body = JSON.parse(Buffer.concat(chunks).toString())
  if (req.url === '/v1/messages') {
    const step = ++modelRequests
    if (step === 2) reachedSecondRequest()
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    const emit = (type, fields = {}) => res.write('event: ' + type + '\ndata: ' + JSON.stringify({ type, ...fields }) + '\n\n')
    emit('message_start', { message: { id: 'msg_' + step, type: 'message', role: 'assistant', model: body.model,
      content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 40, output_tokens: 1 } } })
    const answer = async (index) => {
      await followingStep
      emit('content_block_start', { index, content_block: { type: 'text', text: '' } })
      emit('content_block_delta', { index, delta: { type: 'text_delta', text: answerStart } })
      await answerStream
      for (const [i, text] of proseChunks.entries()) {
        emit('content_block_delta', { index, delta: { type: 'text_delta', text } })
        if (gestureMatrix && i === 7) await answerContinuation
        await delay(links ? 75 : direct ? 22 : 45)
      }
      await answerComplete
      emit('content_block_delta', { index, delta: { type: 'text_delta', text: '\n\n' + ('Answer completed with more text. '.repeat(30)) } })
      emit('content_block_stop', { index })
    }
    if (step === 1) {
      emit('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } })
      emit('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: Array.from({length: 7}, (_, i) =>
        'Live reasoning fragment ' + (i + 21) + '. ' + 'This paragraph fills the mobile transcript. '.repeat(8)).join('\n\n') } })
      await thinkingMore
      emit('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: '\n\n' + Array.from({length: 6}, () =>
        'Live thinking continued. ' + 'More text added while the thought is expanded. '.repeat(8)).join('\n\n') } })
      await toolReady
      emit('content_block_stop', { index: 0 })
      if (direct) await answer(1)
      else {
        emit('content_block_start', { index: 1, content_block: { type: 'tool_use', id: 'toolu_live_1', name: 'read', input: {} } })
        emit('content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ file_path: join(cwd, 'fixture.txt') }) } })
        emit('content_block_stop', { index: 1 })
      }
    } else await answer(0)
    emit('message_delta', { delta: { stop_reason: step === 1 && !direct ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 50 } })
    emit('message_stop')
    res.end()
    return
  }
  const text = body[0]
  const fragment=text.match(/fragment (\d+)/)?.[1]
  requests++
  const n=Number(fragment)
  if (n === 1) await pending
  else if (n === 26) await shortTranslation
  else if (n === 27) await longTranslation
  else await delay(230)
  const translated = n === 27
    ? '片段 27：' + '这一段译文明显比原文长，用来测量思考区变高时底部是否仍然平稳。'.repeat(14)
    : fragment ? '片段 '+n+'：'+'这是用于测量翻译后段落高度变化的句子。'.repeat(n<=3?20:3) : text
  res.setHeader('Content-Type','application/json')
  res.end(JSON.stringify([{translations:[{text:translated}]}]))
})
translator.listen(0,'127.0.0.1');await once(translator,'listening')
const patch=join(temp,'patch.yml')
await writeFile(join(cwd, 'fixture.txt'), 'Local test file for the streaming read tool.\n')
await writeFile(patch,`- id: llm-deepseek
  config:
    baseURL: http://127.0.0.1:${translator.address().port}
- id: workspace-controller
  config:
    documentsDirectory: ${JSON.stringify(doc)}
- id: session-persistence-jsonl
  config:
    root: ${JSON.stringify(sessions)}
- id: session-telemetry-otel
  disabled: true
- id: session-log-deepseek
  config:
    enabled: false
- insert:
    - id: translator
      name: '@deepseek-ai/dsh-experimental-translator'
      config:
        bingEndpoint: http://127.0.0.1:${translator.address().port}/translate
    - id: cot-translation
      name: '@deepseek-ai/dsh-experimental-client-ui-cot-translation'
      config:
        provider: bing
        targetLanguage: zh
`)
const env={...process.env,HOME:temp,DSH_HOME:join(temp,'dsh'),PNPM_HOME:join(temp,'pnpm'),DEEPSEEK_API_KEY:'sk-local-fixture'}
const options={cwd,env}
let host, browser
try {
  if (process.env.DSH_TRANSLATION_BASELINE !== '1') {
    const source = process.argv[2] ?? 'file:' + new URL('..', import.meta.url).pathname
    const dep=spawn(binary, [...cliArgs, 'plugin','--profile','web','add',source,...process.argv.slice(3),'--store-dir',process.env.DSH_TEST_STORE ?? join(temp,'store')],{...options,stdio:'inherit'})
    assert.equal((await once(dep,'exit'))[0],0)
  }
  host=spawn(binary, [...cliArgs, 'web','--patch',patch,'--port','0','--no-open'],options)
  let out=''
  const url=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('boot timeout '+out.slice(-1200))),60000)
    const data=b=>{out=(out+b).slice(-12000);const url=out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0];if(url){clearTimeout(timer);resolve(url)}}
    host.stdout.on('data',data);host.stderr.on('data',data)
    host.once('exit',()=>{clearTimeout(timer);reject(Error('boot exited '+out.slice(-1200)))})
  })
  const android = process.env.DSH_TEST_BROWSER === 'chromium'
  const desktop = process.env.DSH_TEST_DEVICE === 'desktop'
  browser = await (android ? chromium : webkit).launch(!android && process.env.WEBKIT_EXECUTABLE
    ? { executablePath: process.env.WEBKIT_EXECUTABLE } : {})
  const profile = desktop ? { viewport: { width: 1280, height: 820 } } : { ...devices[android ? 'Pixel 7' : 'iPhone 13'],
    ...(!android && direct ? { viewport: { width: 402, height: 874 } } : {}) }
  const page = await browser.newPage({ ...profile, locale: 'en-US' })
  await page.addInitScript(() => {
    // Create this observer before the host and plugin. It reads the first layout
    // of an update, before their ResizeObserver callbacks can repair the gap.
    const samples = []
    let scroller
    const probe = new ResizeObserver(() => {
      if (scroller) samples.push(scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop)
    })
    window.measureBeforeScrollWrites = (host, flow) => { scroller = host; probe.observe(flow) }
    window.takeLayoutGaps = () => { probe.disconnect(); return samples }
  })
  const activate = locator => desktop ? locator.click() : locator.tap()
  const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  page.setDefaultTimeout(12000)
  page.on('console', x => { if (x.type() === 'error') console.error(x.text().slice(0, 240)) })
  page.on('pageerror', error => console.error(error.message))
  await page.goto(url)
  const cont=page.getByRole('button',{name:'Continue',exact:true})
  const target=page.getByText(title,{exact:true})
  await cont.or(target).first().waitFor().catch(async error => {
    const content = await page.locator('body').innerText().catch(() => '')
    throw new Error('DSH did not reach the fixture session: ' + content.slice(0, 350), { cause: error })
  })
  if(await cont.isVisible()){await activate(cont);await cont.waitFor({state:'hidden'})}
  if(!await target.isVisible()) {
    const toggle=page.getByRole('button',{name:'Open sidebar',exact:true})
    if(await toggle.isVisible())await activate(toggle)
  }
  const untitled = page.getByText('Untitled',{exact:true}); await activate(target.or(untitled).first())
  const answer=page.getByText('ANSWER 2',{exact:true});await answer.waitFor()
  const controls=page.locator('[data-turn-process="2"],[data-chat-turn="2"] [data-process-activity]')
  for(let i=0;i<await controls.count();i++){const x=controls.nth(i);if(await x.isVisible()&&await x.getAttribute('aria-expanded')==='false')await x.evaluate(button => button.click())}
  const reasoning=page.locator('[data-chat-turn="2"] [data-variant="think"] [data-disclosure-row][aria-expanded="false"]').first()
  await reasoning.evaluate(button => button.click())
  const trans=page.locator('[data-cot-translation="true"]')
  await trans.first().waitFor()
  await page.waitForFunction(()=>document.querySelector('[data-cot-translation]')?.textContent.includes('Reasoning fragment 12'))
  if (!desktop && !gestureMatrix) {
    const withoutNativeAnchoring = await page.addStyleTag({content:'[data-conversation-scroll], [data-step-process-body] { overflow-anchor: none !important; }'})
    const state=()=>page.evaluate(()=>{
      const root=document.querySelector('[data-cot-translation]')
      const anchor=[...root.querySelectorAll('p')].find(p=>/^(Reasoning fragment 12\.|片段 12：)/.test(p.textContent))
      const inner=root.closest('[data-step-process-body]')
      const outer=root.closest('[data-conversation-scroll]')
      const port=inner&&inner.clientHeight<inner.scrollHeight&&getComputedStyle(inner).overflowY==='auto'?inner:outer
      const clip=port.getBoundingClientRect()
      return {anchor:anchor.getBoundingClientRect().top-clip.top, top:port.scrollTop, outer:outer.scrollTop, inner:port===inner}
    })
    await page.waitForFunction(() => {
      const root = document.querySelector('[data-cot-translation]')
      const inner = root?.closest('[data-step-process-body]')
      return inner && inner.clientHeight > 0 && inner.clientHeight < inner.scrollHeight &&
        getComputedStyle(inner).overflowY === 'auto' && !root.closest('[data-chat-motion="reveal"], [data-chat-motion="collapse"]')
    })
    await trans.first().evaluate(root => {
      const anchor = [...root.querySelectorAll('p')].find(p => p.textContent.startsWith('Reasoning fragment 12.'))
      const inner = root.closest('[data-step-process-body]')
      const outer = root.closest('[data-conversation-scroll]')
      // Place both scrollports deterministically; scrollIntoView can align a hidden ancestor or animate.
      anchor.dispatchEvent(new Event('beforematch', { bubbles: true }))
      const outerTop = outer.getBoundingClientRect().top
      outer.scrollTo({ top: outer.scrollTop + inner.getBoundingClientRect().top - outerTop - 50, behavior: 'instant' })
      const innerTop = inner.getBoundingClientRect().top
      const clip = Math.max(innerTop, outerTop, window.visualViewport?.offsetTop ?? 0)
      inner.scrollTo({ top: inner.scrollTop + anchor.getBoundingClientRect().top - clip - 15, behavior: 'instant' })
    })
    await frames()
    const before=await state()
    assert.ok(before.top > 0 && before.anchor >= 0 && before.anchor <= 90,
      'The reading fixture must start on visible text: ' + JSON.stringify(before))
    const verify = async label => {
      await frames()
      const after = await state()
      assert.ok(before.inner && after.inner, 'The reasoning panel must have its own scrollport')
      assert.ok(Math.abs(before.anchor-after.anchor)<3 && Math.abs(before.outer-after.outer)<3,
        'Visible reading anchor drift at ' + label + ': ' + JSON.stringify({before,after,requests}))
      return Math.abs(before.anchor-after.anchor)
    }
    let maxDrift = 0
    release()
    for (let n=1; n<=18; n++) {
      await page.waitForFunction(n=>document.querySelector('[data-cot-translation]')?.textContent.includes('片段 '+n+'：'),n)
      maxDrift = Math.max(maxDrift, await verify('translation ' + n))
    }
    const switchView = async view => {
      // Invoke the genuine toggle without a testing-library scrollIntoView of its offscreen toolbar.
      await trans.first().locator('button').first().evaluate(button => button.click())
      await page.waitForFunction(view=>document.querySelector('[data-cot-translation]')?.dataset.translationView===view,view)
    }
    for (const view of ['original', 'translated']) {
      await switchView(view)
      maxDrift = Math.max(maxDrift, await verify(view))
    }
    const longParagraphProgress = async (position = false) => trans.first().evaluate((root, position) => {
      const paragraph = [...root.querySelectorAll('p')].find(p=>/^(Reasoning fragment 1\.|片段 1：)/.test(p.textContent))
      const inner = root.closest('[data-step-process-body]')
      const outer = root.closest('[data-conversation-scroll]')
      const clip = Math.max(inner.getBoundingClientRect().top, outer.getBoundingClientRect().top, window.visualViewport?.offsetTop ?? 0)
      if (position) {
        const {top,height} = paragraph.getBoundingClientRect()
        inner.scrollTop += top + height * 0.55 - clip
      }
      const {top,height} = paragraph.getBoundingClientRect()
      return {progress:(clip-top)/height,height}
    }, position)
    await longParagraphProgress(true)
    await frames()
    const inTranslation = await longParagraphProgress()
    await switchView('original')
    await frames()
    const inOriginal = await longParagraphProgress()
    assert.ok(inTranslation.height > inOriginal.height && inTranslation.progress > 0.5 && inTranslation.progress < 0.6,
      'The fixture must start inside a long translated paragraph')
    assert.ok(Math.abs(inOriginal.progress - inTranslation.progress) < 0.02,
      'Reading position within a long paragraph: ' + JSON.stringify({inTranslation, inOriginal}))
    console.log('PASS: 18 native translation updates, original/translated switches and long-paragraph reading; max anchor drift ' + maxDrift + 'px')
    await withoutNativeAnchoring.evaluate(style => style.remove())
  } else release()
  const composer = page.locator('[data-composer-input]')
  await composer.fill('Run a streaming fixture')
  await composer.press('Enter')
  await page.evaluate(() => document.activeElement.blur())
  const live = page.locator('[data-chat-turn="6"] [data-variant="think"] [data-disclosure-row]').first()
  await live.waitFor()
  // Click the real disclosure without Playwright scrolling the row into view first.
  await live.evaluate(button => button.click())
  const liveTranslation = page.locator('[data-chat-turn="6"] [data-cot-translation]')
  await liveTranslation.first().waitFor()
  await page.waitForFunction(() => document.querySelector('[data-chat-turn="6"] [data-cot-translation]')?.textContent.includes('片段 25：'))
  assert.equal(await liveTranslation.first().evaluate(wrapper => !!wrapper.closest('[data-group-expanded-mode]')), true,
    'The live thought must be expanded in the outer transcript')
  await liveTranslation.first().evaluate(wrapper => {
    const host = wrapper.closest('[data-conversation-scroll]')
    host.scrollTop = host.scrollHeight
  })
  await page.waitForSelector('[data-chat-following-tail]', { state: 'attached' })
  const scroll = page.locator('[data-conversation-scroll]').filter({ has: page.locator('[data-chat-turn="6"]') }).first()
  const tail = () => scroll.evaluate(host => ({
    top: host.scrollTop,
    gap: host.scrollHeight - host.clientHeight - host.scrollTop,
    following: !!host.querySelector('[data-chat-following-tail]'),
  }))
  const atTail = async label => {
    const samples = []
    for (let i = 0; i < 4; i++) {
      await frames()
      samples.push(await tail())
    }
    assert.ok(samples.every(s => Math.abs(s.gap) <= 1 && s.following), label + ': ' + JSON.stringify(samples))
  }
  const back = page.getByRole('button', { name: 'Back to bottom', exact: true })
  async function swipeDuring(label, update, reversals = false) {
    const { x, y, distance } = await scroll.evaluate(el => {
      const { left, top, width, height } = el.getBoundingClientRect()
      return { x: Math.round(left + width * .5), y: Math.round(top + height * .26), distance: Math.round(height * .42) }
    })
    const pointer = await page.context().newCDPSession(page)
    const trace = []
    let pendingUpdate
    const send = (type, dy = 0) => pointer.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + Math.round(distance * dy) }],
    })
    try {
      await send('touchStart')
      const path = reversals ? [.16, .29, .21, .43, .35, .61, .55, .77, .69, 1] : [.1, .2, .3, .4, .5, .6, .7, .8, .9, 1]
      for (const [i, dy] of path.entries()) {
        // Demand at least one more upward move after the overlapping events reached
        // the DOM. They must not be released or asserted after the pan has ended.
        if (i === path.length - 1) {
          const result = await pendingUpdate
          if (result?.error) throw result.error
        }
        await send('touchMove', dy)
        if (i === 3) pendingUpdate = Promise.resolve().then(update).then(() => ({}), error => ({ error }))
        await frames()
        trace.push({ dy, ...await tail() })
      }
      trace.push({ dy: path.at(-1), ...await tail() })
    } finally {
      try { await send('touchEnd') } finally { await pointer.detach() }
    }
    // The host's follow indicator can lag the native scroll; the frame's visible offset
    // is what tells us whether it actually bounced back while the finger was down.
    assert.ok(trace[3].gap >= 24 && trace.slice(3).every(s => s.gap > 1) && !trace.at(-1).following,
      label + ': ' + JSON.stringify(trace))
    if (reversals) {
      const jumps = trace.slice(1).filter((s, i) => {
        const last = trace[i]
        return Math.abs(s.top - last.top) > Math.abs(s.dy - last.dy) * distance + 24
      })
      assert.deepEqual(jumps, [], label + ' — an offset changed faster than the finger: ' + JSON.stringify(trace))
    }
    await back.waitFor()
    await frames()
    assert.ok((await tail()).gap >= 120, label + ' must leave the reader above the tail')
    await activate(back)
    await atTail(label + ' — explicit return')
    console.log('PASS: ' + label + '; ' + trace.length + ' samples during trusted touch input')
  }
  const late = n => page.waitForFunction(n => document.querySelector('[data-chat-turn="6"] [data-cot-translation]')
    ?.textContent.includes('片段 ' + n + '：'), n)

  sendThinkingMore()
  await page.waitForFunction(() => document.querySelector('[data-chat-turn="6"] [data-cot-translation]')
    ?.textContent.includes('Live thinking continued.'))
  await atTail('Expanded thought streaming')

  if (direct) {
    sendShort()
    await late(26)
  } else {
    const toolAndTranslation = async () => {
      await Promise.all([
        page.waitForFunction(() => !!document.querySelector('[data-chat-turn="6"][data-chat-flow-kind="tool-call"]')),
        (async () => { sendTool(); sendShort(); await late(26) })(),
      ])
    }
    if (gestureMatrix) {
      await swipeDuring('Upward swipe during tool call, result and translation', async () => {
        await toolAndTranslation()
        await Promise.race([secondRequest, delay(8000, undefined, { ref: false }).then(() => { throw Error('The tool did not finish during the swipe') })])
        await frames()
      })
    } else await toolAndTranslation()
    await atTail('New tool and delayed shorter translation')
  }
  if (!desktop) {
    const displaced = await liveTranslation.first().evaluate(wrapper => {
      const host = wrapper.closest('[data-conversation-scroll]')
      // Exercise a real scrollIntoView on the expanded thought after the tool and layout settle.
      wrapper.scrollIntoView({ block: 'start', behavior: 'instant' })
      return host.scrollHeight - host.clientHeight - host.scrollTop
    })
    assert.ok(displaced >= 100, 'The browser must first displace the transcript: ' + displaced)
    await atTail('An unsolicited scroll into the expanded thought does not release the tail')
  }
  if (!gestureMatrix) {
    sendLong()
    await late(27)
    await atTail('Historical thought grows after the tool')
  }

  if (!desktop && !direct) {
    const viewport = page.viewportSize()
    await page.setViewportSize({ ...viewport, height: viewport.height - 160 })
    await atTail('Viewport becomes shorter')
    await page.setViewportSize(viewport)
    await atTail('Viewport height restored')

    if (android) {
      const { x, y, distance } = await scroll.evaluate(el => {
        const { left, top, width, height } = el.getBoundingClientRect()
        return { x: Math.round(left + width * 0.5), y: Math.round(top + height * 0.26), distance: Math.round(height * 0.42) }
      })
      const session = await page.context().newCDPSession(page)
      try {
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        for (let step = 1; step <= 10; step++) {
          await session.send('Input.dispatchTouchEvent', {
            type: 'touchMove', touchPoints: [{ x, y: y + Math.round(distance * step / 10) }],
          })
          await frames()
        }
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } finally { await session.detach() }
    } else {
      // Mobile WebKit automation has no trusted swipe. Drive an explicit intent and a
      // deterministic layout scroll here; Chromium independently exercises the native pan.
      await scroll.evaluate(el => {
        el.dispatchEvent(new WheelEvent('wheel', { deltaY: -180, bubbles: true }))
        el.scrollTo({ top: el.scrollTop - 180, behavior: 'instant' })
      })
    }
    await back.waitFor().catch(async error => {
      throw new Error('Browser input did not leave the bottom: ' + JSON.stringify(await tail()), { cause: error })
    })
    const before = await tail()
    assert.ok(before.gap >= 120 && !before.following, 'Native scroll must leave the tail: ' + JSON.stringify(before))
    secondStep()
    await page.getByText(answerStart, { exact: true }).waitFor()
    await frames()
    const after = await tail()
    assert.ok(after.gap >= 120 && !after.following, 'A new reply must not drag the reader to the tail: ' + JSON.stringify(after))
    await activate(back)
    await atTail('Native back-to-bottom during streaming')
    console.log('PASS: viewport resize, ' + (android ? 'native touch swipe' : 'WebKit scroll fixture') + ', and return to bottom during streaming')
  } else if (!direct) {
    secondStep()
    await page.getByText(answerStart, { exact: true }).waitFor()
    await atTail('Reply starting after the tool result')
  }
  if (direct) {
    sendTool()
    secondStep()
    await page.getByText(answerStart, { exact: true }).waitFor()
    await atTail('First Chinese paragraph')
  }
  if (gestureMatrix) {
    await swipeDuring('Rapid reversals during reply streaming and translation', async () => {
      streamAnswer()
      await page.getByText(/^Streaming answer paragraph 2\./).waitFor()
      sendLong()
      await Promise.all([late(27), page.getByText(/^Streaming answer paragraph 5\./).waitFor()])
    }, true)
  }
  await scroll.evaluate((host, direct) => {
    const flow = host.querySelector('[data-chat-flow]')
    if (direct) window.measureBeforeScrollWrites(host, flow)
    const firstLine = () => Array.from(flow.querySelectorAll('[data-chat-turn="6"] div[data-streaming] p'))
      .find(item => item.textContent === '修表的人')
    const channel = new MessageChannel()
    const samples = []
    window.stopTailRecording = () => {
      channel.port1.close()
      channel.port2.close()
      cancelAnimationFrame(frame)
      return samples
    }
    let frame = requestAnimationFrame(tick)
    function tick() {
      channel.port2.postMessage(null)
      frame = requestAnimationFrame(tick)
    }
    channel.port1.onmessage = () => {
      const end = host.scrollHeight - host.clientHeight
      const top = host.scrollTop
      const following = !!host.querySelector('[data-chat-following-tail]')
      const fold = !!host.querySelector('[data-input-fold]')
      const line = direct ? firstLine() : undefined
      const lineTop = line?.getBoundingClientRect().top
      const replyHeight = line?.closest('div[data-streaming]')?.offsetHeight
      const entry = { end, top, following, fold, lineTop, replyHeight }
      const previous = samples.at(-1)
      if (!previous || Object.keys(entry).some(key => entry[key] !== previous[key])) samples.push(entry)
    }
  }, direct)
  streamAnswer()
  continueAnswer()
  await page.getByText(answerEnd).waitFor()
  await atTail('Reply still streaming')
  const samples = await page.evaluate(() => window.stopTailRecording())
  if (links) {
    const contractions = samples.slice(1).flatMap((current, i) => {
      const previous = samples[i]
      return previous.replyHeight - current.replyHeight > 32 ? [current.lineTop - previous.lineTop] : []
    })
    assert.ok(contractions.length >= 2, 'Separate incomplete links must contract when they close')
    assert.deepEqual(contractions.filter(delta => delta > 1), [], 'Closing a link made existing prose jump down')
  } else if (direct) {
    const linePositions = samples.flatMap(sample => sample.lineTop === undefined ? [] : [sample.lineTop])
    assert.ok(linePositions.length >= 5, 'Measure the same paragraph throughout the stream')
    const backtracks = linePositions.slice(1).map((top, i) => top - linePositions[i]).filter(delta => delta > 1)
    assert.deepEqual(backtracks, [], 'Already visible prose must not reverse direction as the answer grows')
    const gaps = await page.evaluate(() => window.takeLayoutGaps())
    assert.ok(gaps.length >= 5, 'Measure multiple layouts before scripted follow')
    assert.deepEqual(gaps.filter(gap => Math.abs(gap) > 1), [], 'Pure prose left the floor before scripted follow')
  }
  finishAnswer()
  await page.getByText(/^Answer completed with more text/).waitFor()
  await page.waitForSelector('[data-chat-turn="6"][data-chat-flow-kind="turn-tail"]', { state: 'attached' })
  await atTail('Reply and turn completed')
  if (links) await page.waitForFunction(() => {
    const host = document.querySelector('[data-chat-turn="6"]')?.closest('[data-conversation-scroll]')
    return host && !host.hasAttribute('data-dsh-mobile-native-tail') && !host.style.getPropertyValue('--dsh-mobile-tail-room')
  }, undefined, { timeout: 3000 })
  const renderedHeights = new Set(samples.map(s => s.end)).size
  assert.ok(renderedHeights >= 5, 'The answer must grow in multiple rendered updates')
  const displaced = samples.filter(s => Math.abs(s.end - s.top) > 1 || !s.following)
  assert.deepEqual(displaced, [], 'Frames leaving the bottom during answer generation')
  console.log('PASS: ' + (desktop ? 'desktop ' : 'mobile ') + (android ? 'Chromium' : 'WebKit') +
    (links ? ' — expanded thinking and streamed Markdown link contractions; ' :
      direct ? ' — expanded thinking and streaming Chinese prose; ' :
      ' — expanded thinking, concurrent tool and translation, tool result, streamed reply and turn completion; ') +
    renderedHeights + ' distinct scroll ranges tracked during the reply')
} finally {
  release()
  sendThinkingMore()
  streamAnswer()
  continueAnswer()
  finishAnswer()
  sendTool()
  sendShort()
  sendLong()
  secondStep()
  translator.close()
  await browser?.close()
  if(host?.exitCode===null){host.kill(); const c=setTimeout(()=>host.kill('SIGKILL'),2000).unref();await once(host,'exit');clearTimeout(c)}
  await rm(temp,{recursive:true,force:true})
}
