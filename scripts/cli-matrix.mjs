import { execFile } from 'node:child_process'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { names } from './upstream-contracts.mjs'

const exec = promisify(execFile)
const spec = process.argv[2] ?? 'git+https://github.com/over04/dsh-mobile-enhancements.git#dev'
const work = resolve(process.env.DSH_MATRIX_DIR ?? '.matrix')
const installed = JSON.parse(process.env.DSH_MATRIX_BINARIES ?? '{}')
const select = process.env.DSH_MATRIX_VERSIONS?.split(',') ?? names
const workers = Math.max(1, Math.min(6, Number(process.env.DSH_MATRIX_WORKERS) || 3))
await mkdir(work, { recursive: true })

async function run(version) {
  if (!names.includes(version)) throw Error('Unknown version: ' + version)
  const root = join(work, version)
  const env = { ...process.env, DSH_HOME: join(root, 'home'),
    PNPM_HOME: join(work, 'pnpm-home'), XDG_CACHE_HOME: join(work, 'cache') }
  await Promise.all([mkdir(root, { recursive: true }), mkdir(env.PNPM_HOME, { recursive: true }), mkdir(env.DSH_HOME, { recursive: true })])
  const log = []
  async function command(bin, args, cwd = root) {
    try {
      const result = await exec(bin, args, { cwd, env, maxBuffer: 4 * 1024 * 1024, timeout: 240000 })
      log.push(result.stdout ?? '', result.stderr ?? '')
      return result.stdout
    } catch (error) {
      log.push(error.stdout ?? '', error.stderr ?? '', String(error))
      throw error
    }
  }
  let installedBundle = false
  let mountedRow = false
  let verifiedVersion = false
  let stage = '安装 DSH'
  try {
    let bin = installed[version]
    if (!bin) {
      await writeFile(join(root, 'package.json'), '{"name":"dsh-test-runtime","private":true}\n')
      const packageName = '@deepseek-ai/dsh@' + version
      try {
        if (process.env.DSH_MATRIX_NPM === '1') throw Error('Use npm for runtime setup')
        await command('pnpm', ['add', '--ignore-scripts', '--save-exact', '--store-dir', join(work, 'store'),
          '--config.manage-package-manager-versions=false', packageName])
      } catch {
        await command('npm', ['install', '--ignore-scripts', '--save-exact', '--prefer-offline',
          '--fetch-retries=4', '--fetch-retry-mintimeout=1000', '--fetch-retry-maxtimeout=10000',
          '--cache', join(work, 'npm-cache'), packageName])
      }
      bin = join(root, 'node_modules', '.bin', 'dsh')
    }
    stage = '确认 DSH 版本'
    const found = (await command(bin, ['--version'])).trim()
    if (found !== version) throw Error('Wrong DSH version: ' + found)
    verifiedVersion = true
    stage = 'Git 安装与 bundle 激活'
    const installArgs = ['plugin', '--profile', 'web', 'add', spec, '--store-dir', join(work, 'store')]
    for (let attempt = 1; ; attempt++) {
      try { await command(bin, installArgs); break }
      catch (error) {
        const output = [error.stdout, error.stderr].filter(Boolean).join('\n')
        if (attempt === 3 || !/ECONNRESET|ETIMEDOUT|EAI_AGAIN|Connection reset|Recv failure|fetch failed/i.test(output)) throw error
        await new Promise(resolve => setTimeout(resolve, attempt * 1200))
      }
    }
    const manifest = JSON.parse(await readFile(join(env.DSH_HOME, 'profiles', 'web', 'package.json'), 'utf8'))
    installedBundle = manifest.dsh.profile.bundles.includes('dsh-mobile-enhancements')
    if (!installedBundle) throw Error('Expected package in active profile bundles')
    stage = 'Web 配置解析'
    const model = await command(bin, ['--profile', 'web', '--dump-config'])
    mountedRow = /- id: dsh-mobile-enhancements\s+name: dsh-mobile-enhancements/.test(model)
    if (!mountedRow) throw Error('Expected plugin row in Web configuration')
    if (process.env.DSH_MATRIX_WEB === '1') {
      stage = 'Web 启动'
      await command('python3', [new URL('./web-smoke.py', import.meta.url).pathname, bin, env.DSH_HOME,
        String(18760 + names.indexOf(version))])
    }
    stage = '通过'
  } catch (error) {
    log.push(String(error))
  } finally {
    await writeFile(join(root, 'test.log'), log.join('\n'))
  }
  return { version, verifiedVersion, installedBundle, mountedRow, stage }
}
const results = []
let saving = Promise.resolve()
function save() {
  const snapshot = JSON.stringify(names.flatMap(v => results.filter(r => r.version === v)), null, 2)
  saving = saving.then(async () => {
    await writeFile(join(work, 'results.tmp'), snapshot)
    await rename(join(work, 'results.tmp'), join(work, 'results.json'))
  })
  return saving
}
let index = 0
await Promise.all(Array.from({ length: workers }, async () => {
  while (index < select.length) {
    const result = await run(select[index++])
    results.push(result)
    console.log(JSON.stringify(result))
    await save()
  }
}))
if (!results.every(r => r.stage === '通过')) process.exitCode = 1
