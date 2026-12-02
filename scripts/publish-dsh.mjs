import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const START_DEV = '06286063517f3c2364f93d9a69a09734b9b08c39'
const BASELINE = [0, 1, 0]
const PREFIX = 'refs/tags/dsh-dist/v'
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-dev\.([1-9]\d*))?$/
const MANIFEST = 'package.json'
const LOCK = 'package-lock.json'
const RUNTIME = ['lib/index.js', 'lib/client.js', 'cordis.patch.yml', MANIFEST, LOCK]
const IDENTITY = {
  GIT_AUTHOR_NAME: 'github-actions[bot]',
  GIT_AUTHOR_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'github-actions[bot]',
  GIT_COMMITTER_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com',
}

function readVersion(version) {
  const parts = VERSION.exec(version)?.slice(1).map(value => value === undefined ? undefined : Number(value))
  if (!parts || parts.some(part => part !== undefined && !Number.isSafeInteger(part))) {
    throw Error('Invalid distribution version: ' + version)
  }
  return { base: parts.slice(0, 3), preview: parts[3] }
}

function compareBase(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return Math.sign(a[i] - b[i])
  return 0
}

function nextNumber(number) {
  if (!Number.isSafeInteger(number + 1)) throw Error('Version component out of range')
  return number + 1
}

export function publish({ cwd = process.cwd(), devBase = START_DEV, log = console.log } = {}) {
  const git = (args, { env = {}, input } = {}) =>
    execFileSync('git', args, { cwd, env: { ...process.env, ...env }, input, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trimEnd()
  const read = (commit, file) => JSON.parse(git(['show', commit + ':' + file]))
  const lines = value => value ? value.split('\n') : []
  const chain = ref => lines(git(['rev-list', '--first-parent', '--reverse', ref]))
  const findStart = (ordered, start) => {
    const index = ordered.indexOf(start)
    if (index < 0) throw Error('Publication base no longer on source first-parent history: ' + start)
    return index + 1
  }

  git(['fetch', '--no-tags', 'origin', 'refs/heads/dev:refs/remotes/origin/dev', 'refs/heads/main:refs/remotes/origin/main'])
  git(['fetch', '--no-tags', 'origin', 'refs/tags/dsh-dist/*:refs/tags/dsh-dist/*'])
  const main = chain('refs/remotes/origin/main')
  const dev = chain('refs/remotes/origin/dev')
  const firstDevIndex = findStart(dev, devBase)
  const mainSources = new Set(main)
  const devSources = new Set(dev.slice(firstDevIndex))
  const records = []
  const publishedByChannel = { main: new Set(), dev: new Set() }

  for (const line of lines(git(['for-each-ref', '--format=%(refname) %(objecttype) %(objectname)', 'refs/tags/dsh-dist/']))) {
    const [ref, type, artifact] = line.split(' ')
    if (!ref.startsWith(PREFIX) || type !== 'commit') throw Error('Not a lightweight distribution tag: ' + ref)
    const version = ref.slice(PREFIX.length)
    const parsed = readVersion(version)
    const channel = parsed.preview === undefined ? 'main' : 'dev'
    const parents = git(['show', '-s', '--format=%P', artifact]).split(' ')
    if (parents.length !== 1 || !(channel === 'main' ? mainSources : devSources).has(parents[0])) {
      throw Error('Invalid or orphaned distribution lineage: ' + ref)
    }
    const source = parents[0]
    const lock = read(artifact, LOCK)
    if (read(artifact, MANIFEST).version !== version || lock.version !== version || lock.packages?.['']?.version !== version) {
      throw Error('Tag/package version mismatch: ' + ref)
    }
    if (publishedByChannel[channel].has(source)) throw Error('Duplicated distribution source: ' + source)
    publishedByChannel[channel].add(source)
    records.push({ ...parsed, source, version, channel })
  }

  const hasRuntime = source => {
    const paths = new Set(lines(git(['ls-tree', '-r', '--name-only', source, '--', ...RUNTIME])))
    return RUNTIME.every(path => paths.has(path))
  }
  const runtimeFingerprint = source => {
    const manifest = read(source, MANIFEST)
    const lock = read(source, LOCK)
    if (!lock.packages?.['']) throw Error('Missing root lockfile metadata: ' + source)
    delete manifest.version
    delete lock.version
    delete lock.packages[''].version
    return JSON.stringify([manifest, lock, git(['ls-tree', '-r', source, '--', 'lib', 'cordis.patch.yml'])])
  }
  const published = []
  function artifact(source, version, channel) {
    const temporary = mkdtempSync(join(tmpdir(), 'dsh-dist-index-'))
    try {
      const env = { GIT_INDEX_FILE: join(temporary, 'index'), ...IDENTITY }
      const manifest = read(source, MANIFEST)
      const lock = read(source, LOCK)
      if (!lock.packages?.['']) throw Error('Missing root lockfile metadata: ' + source)
      manifest.version = lock.version = lock.packages[''].version = version
      git(['read-tree', source], { env })
      for (const [file, contents] of [[MANIFEST, manifest], [LOCK, lock]]) {
        const blob = git(['hash-object', '-w', '--stdin'], { input: JSON.stringify(contents, null, 2) + '\n', env })
        git(['update-index', '--cacheinfo', '100644,' + blob + ',' + file], { env })
      }
      const tree = git(['write-tree'], { env })
      const releaseCommit = git(['commit-tree', tree, '-p', source], {
        env, input: 'Publish DSH ' + version + '\n\nSource: ' + source + '\nChannel: ' + channel + '\n',
      })
      const ref = PREFIX + version
      // Never move or replace an existing ref.
      git(['push', 'origin', releaseCommit + ':' + ref])
      const row = { ...readVersion(version), source, version, channel, releaseCommit }
      records.push(row)
      publishedByChannel[channel].add(source)
      published.push(row)
      log(ref + ' <- ' + source)
    } finally {
      rmSync(temporary, { recursive: true, force: true })
    }
  }

  let stable = records.filter(row => row.channel === 'main').sort((a, b) => compareBase(b.base, a.base))[0]
  let stableBase = stable?.base ?? BASELINE
  let lastFingerprint = stable && runtimeFingerprint(stable.source)
  const firstMainIndex = stable ? findStart(main, stable.source) : 0
  for (const source of main.slice(firstMainIndex)) {
    if (!hasRuntime(source)) continue
    const fingerprint = runtimeFingerprint(source)
    if (fingerprint === lastFingerprint) continue
    stableBase = [stableBase[0], stableBase[1], nextNumber(stableBase[2])]
    artifact(source, stableBase.join('.'), 'main')
    lastFingerprint = fingerprint
  }

  const nextStable = [stableBase[0], stableBase[1], nextNumber(stableBase[2])]
  let preview = records.reduce((previous, row) =>
    row.channel === 'dev' && compareBase(row.base, nextStable) === 0 ? Math.max(previous, row.preview) : previous, 0)
  const baseline = dev[firstDevIndex - 1]
  let priorRuntime = hasRuntime(baseline) ? runtimeFingerprint(baseline) : undefined
  for (const source of dev.slice(firstDevIndex)) {
    if (!hasRuntime(source)) continue
    const fingerprint = runtimeFingerprint(source)
    const changed = fingerprint !== priorRuntime
    priorRuntime = fingerprint
    if (!changed || publishedByChannel.dev.has(source)) continue
    preview = nextNumber(preview)
    artifact(source, nextStable.join('.') + '-dev.' + preview, 'dev')
  }
  return published
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) publish()
