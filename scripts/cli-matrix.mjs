import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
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
      await command('pnpm', ['add', '--ignore-scripts', '--save-exact', '--store-dir', join(work, 'store'),
        '--config.manage-package-manager-versions=false', '@deepseek-ai/dsh@' + version])
      bin = join(root, 'node_modules', '.bin', 'dsh')
    }
    stage = '确认 DSH 版本'
    const found = (await command(bin, ['--version'])).trim()
    if (found !== version) throw Error('Wrong DSH version: ' + found)
    verifiedVersion = true
    stage = 'Git 安装与 bundle 激活'
    await command(bin, ['plugin', '--profile', 'web', 'add', spec, '--store-dir', join(work, 'store')])
    const manifest = JSON.parse(await readFile(join(env.DSH_HOME, 'profiles', 'web', 'package.json'), 'utf8'))
    installedBundle = manifest.dsh.profile.bundles.includes('dsh-mobile-enhancements')
    if (!installedBundle) throw Error('Expected package in active profile bundles')
    stage = 'Web 配置解析'
    const model = await command(bin, ['--profile', 'web', '--dump-config'])
    mountedRow = /- id: dsh-mobile-enhancements\s+name: dsh-mobile-enhancements/.test(model)
    if (!mountedRow) throw Error('Expected plugin row in Web configuration')
    stage = '通过'
  } catch (error) {
    log.push(String(error))
  } finally {
    await writeFile(join(root, 'test.log'), log.join('\n'))
  }
  return { version, verifiedVersion, installedBundle, mountedRow, stage }
}
const results = []
let index = 0
await Promise.all(Array.from({ length: workers }, async () => {
  while (index < select.length) {
    const result = await run(select[index++])
    results.push(result)
    console.log(JSON.stringify(result))
    await writeFile(join(work, 'results.json'), JSON.stringify(names.flatMap(v => results.filter(r => r.version === v)), null, 2))
  }
}))
if (!results.every(r => r.mountedRow)) process.exitCode = 1
