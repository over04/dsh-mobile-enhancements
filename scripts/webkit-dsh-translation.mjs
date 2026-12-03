/** Exercise RC.5’s native translation UI and live tool streaming with local fixtures. */
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { devices, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
if (!process.env.DSH_PREFIX || !process.env.DSH_BIN) throw Error('Set DSH_PREFIX and DSH_BIN for your RC.5 installation')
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
const { promise: toolReady, resolve: sendTool } = Promise.withResolvers()
const { promise: shortTranslation, resolve: sendShort } = Promise.withResolvers()
const { promise: longTranslation, resolve: sendLong } = Promise.withResolvers()
const { promise: followingStep, resolve: secondStep } = Promise.withResolvers()
const translator=createServer(async (req,res)=>{
  const chunks=[]
  for await(const b of req)chunks.push(b)
  const body = JSON.parse(Buffer.concat(chunks).toString())
  if (req.url === '/v1/messages') {
    const step = ++modelRequests
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    const emit = (type, fields = {}) => res.write('event: ' + type + '\ndata: ' + JSON.stringify({ type, ...fields }) + '\n\n')
    emit('message_start', { message: { id: 'msg_' + step, type: 'message', role: 'assistant', model: body.model,
      content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 40, output_tokens: 1 } } })
    if (step === 1) {
      emit('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '' } })
      emit('content_block_delta', { index: 0, delta: { type: 'thinking_delta', thinking: Array.from({length: 7}, (_, i) =>
        'Live reasoning fragment ' + (i + 21) + '. ' + 'This paragraph fills the mobile transcript. '.repeat(8)).join('\n\n') } })
      await toolReady
      emit('content_block_stop', { index: 0 })
      emit('content_block_start', { index: 1, content_block: { type: 'tool_use', id: 'toolu_live_1', name: 'read', input: {} } })
      emit('content_block_delta', { index: 1, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ file_path: join(cwd, 'fixture.txt') }) } })
      emit('content_block_stop', { index: 1 })
    } else {
      await followingStep
      emit('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
      emit('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'Live answer after the tool.' } })
      emit('content_block_stop', { index: 0 })
    }
    emit('message_delta', { delta: { stop_reason: step === 1 ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 50 } })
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
    : '片段 '+n+'：'+'这是用于测量翻译后段落高度变化的句子。'.repeat(n<=3?20:3)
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
    const dep=spawn(process.env.DSH_BIN,['plugin','--profile','web','add',source,'--store-dir',process.env.DSH_TEST_STORE ?? join(temp,'store')],{...options,stdio:'inherit'})
    assert.equal((await once(dep,'exit'))[0],0)
  }
  host=spawn(process.env.DSH_BIN,['web','--patch',patch,'--port','0','--no-open'],options)
  let out=''
  const url=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('boot timeout '+out.slice(-1200))),24000)
    const data=b=>{out=(out+b).slice(-12000);const url=out.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[A-Za-z0-9_-]+/)?.[0];if(url){clearTimeout(timer);resolve(url)}}
    host.stdout.on('data',data);host.stderr.on('data',data)
    host.once('exit',()=>{clearTimeout(timer);reject(Error('boot exited '+out.slice(-1200)))})
  })
  browser=await webkit.launch(process.env.WEBKIT_EXECUTABLE ? {executablePath:process.env.WEBKIT_EXECUTABLE} : {})
  const page=await browser.newPage(devices['iPhone 13'])
  page.setDefaultTimeout(12000)
  page.on('console',x=>{if(x.type()==='error')console.error(x.text().slice(0,240))})
  await page.goto(url)
  const cont=page.getByRole('button',{name:'Continue',exact:true})
  const target=page.getByText(title,{exact:true})
  await cont.or(target).first().waitFor()
  if(await cont.isVisible()){await cont.tap();await cont.waitFor({state:'hidden'})}
  if(!await target.isVisible()) {
    const toggle=page.getByRole('button',{name:'Open sidebar',exact:true})
    if(await toggle.isVisible())await toggle.tap()
  }
  const untitled = page.getByText('Untitled',{exact:true}); await target.or(untitled).first().tap()
  const answer=page.getByText('ANSWER 2',{exact:true});await answer.waitFor()
  const controls=page.locator('[data-turn-process="2"],[data-chat-turn="2"] [data-process-activity]')
  for(let i=0;i<await controls.count();i++){const x=controls.nth(i);if(await x.isVisible()&&await x.getAttribute('aria-expanded')==='false')await x.tap()}
  const reasoning=page.locator('[data-chat-turn="2"] [data-variant="think"] [data-disclosure-row][aria-expanded="false"]').first()
  await reasoning.tap()
  const trans=page.locator('[data-cot-translation="true"]')
  await trans.first().waitFor()
  await page.waitForFunction(()=>document.querySelector('[data-cot-translation]')?.textContent.includes('Reasoning fragment 12'))
  await page.addStyleTag({content:'[data-conversation-scroll], [data-step-process-body] { overflow-anchor: none !important; }'})
  const state=()=>page.evaluate(()=>{
    const root=document.querySelector('[data-cot-translation]')
    const anchor=[...root.querySelectorAll('p')].find(p=>/^(Reasoning fragment 12\.|片段 12：)/.test(p.textContent))
    const inner=root.closest('[data-step-process-body]')
    const outer=root.closest('[data-conversation-scroll]')
    const port=inner&&inner.clientHeight<inner.scrollHeight&&getComputedStyle(inner).overflowY==='auto'?inner:outer
    const clip=port.getBoundingClientRect()
    return {anchor:anchor.getBoundingClientRect().top-clip.top, top:port.scrollTop, outer:outer.scrollTop, inner:port===inner}
  })
  await page.evaluate(()=>{
    const root=document.querySelector('[data-cot-translation]')
    const anchor=[...root.querySelectorAll('p')].find(p=>p.textContent.startsWith('Reasoning fragment 12.'))
    const inner=root.closest('[data-step-process-body]')
    const outer=root.closest('[data-conversation-scroll]')
    const port=inner&&inner.clientHeight<inner.scrollHeight&&getComputedStyle(inner).overflowY==='auto'?inner:outer
    anchor.scrollIntoView({block:'center'})
    port.scrollTop += anchor.getBoundingClientRect().top-port.getBoundingClientRect().top-15
  })
  const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await frames()
  const before=await state()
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

  const composer = page.locator('[data-composer-input]')
  await composer.fill('Run a streaming fixture')
  await composer.press('Enter')
  await page.evaluate(() => document.activeElement.blur())
  const live = page.locator('[data-chat-turn="6"] [data-variant="think"] [data-disclosure-row]').first()
  await live.waitFor()
  await live.tap()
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
  await liveTranslation.first().evaluate(wrapper => {
    const host = wrapper.closest('[data-conversation-scroll]')
    const anchor = [...wrapper.querySelectorAll('p')].find(paragraph => paragraph.textContent.startsWith('片段 21'))
    window.tailSamples = []
    const sampleTail = () => {
      window.tailSamples.push({ time: performance.now(), top: host.scrollTop,
        floor: host.scrollHeight - host.clientHeight, following: !!host.querySelector('[data-chat-following-tail]'),
        height: wrapper.getBoundingClientRect().height,
        anchor: anchor?.isConnected ? anchor.getBoundingClientRect().top : null })
      if (window.tailSamples.length < 600) window.tailFrame = requestAnimationFrame(sampleTail)
    }
    window.tailFrame = requestAnimationFrame(sampleTail)
  })
  await frames()
  sendTool()
  await page.waitForFunction(() => !!document.querySelector('[data-chat-turn="6"][data-chat-flow-kind="tool-call"]'))
  await frames()
  sendShort()
  await page.waitForFunction(() => document.querySelector('[data-chat-turn="6"] [data-cot-translation]')?.textContent.includes('片段 26：'))
  await frames()
  sendLong()
  await page.waitForFunction(() => document.querySelector('[data-chat-turn="6"] [data-cot-translation]')?.textContent.includes('片段 27：'))
  await frames()
  await frames()
  const samples = await page.evaluate(() => { cancelAnimationFrame(window.tailFrame); return window.tailSamples })
  const moves = samples.slice(1).map((sample, index) => ({ step: Math.abs(sample.anchor - samples[index].anchor),
    gap: sample.time - samples[index].time, height: sample.height }))
  const fast = moves.filter(move => move.gap > 0 && move.gap <= 60)
  const perFrame = fast.map(move => move.step / move.gap * 16.7)
  const moved = moves.filter(move => move.step > 0.5).length
  const low = Math.min(...samples.map(sample => sample.height))
  const high = Math.max(...samples.map(sample => sample.height))
  assert.ok(high - low > 100, 'The late translations must resize the expanded thought: ' + (high - low))
  assert.ok(samples.every(sample => sample.following && Math.abs(sample.top - sample.floor) <= 1),
    'The followed transcript must stay at the floor: ' + JSON.stringify(samples.filter(sample =>
      !sample.following || Math.abs(sample.top - sample.floor) > 1).slice(0, 4)))
  assert.ok(Math.max(0, ...perFrame) <= 32,
    'The reading line moved ' + Math.max(0, ...perFrame).toFixed(1) + 'px per frame: '
    + JSON.stringify(fast.map(move => [Math.round(move.step), Math.round(move.gap)])))
  assert.ok(moved >= 3, 'Late translations must span frames, not one step: ' + JSON.stringify(moves.map(move => Math.round(move.step))))
  console.log('PASS: live tool call keeps the expanded translation at the tail; ' + moved + ' frames over '
    + Math.round(high - low) + 'px of reflow, at most ' + Math.max(0, ...perFrame).toFixed(1) + 'px per frame')
} finally {
  release()
  sendTool()
  sendShort()
  sendLong()
  secondStep()
  translator.close()
  await browser?.close()
  if(host?.exitCode===null){host.kill(); const c=setTimeout(()=>host.kill('SIGKILL'),2000).unref();await once(host,'exit');clearTimeout(c)}
  await rm(temp,{recursive:true,force:true})
}