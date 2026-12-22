import { spawnSync } from 'node:child_process'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = new URL('../', import.meta.url)
const platforms = ['darwin-arm64', 'darwin-x64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64']
const binaryName = target => target.startsWith('win32-') ? 'moejs-live-ui.exe' : 'moejs-live-ui'

if (process.argv.includes('--check')) {
  const files = ['bin/NOTICE', ...platforms.map(p => `bin/${p}/${binaryName(p)}`)]
  for (const file of files) {
    try { await access(new URL(file, root)) }
    catch { throw new Error(`Missing ${file}; run pnpm build:runner:all before packaging`) }
  }
  process.exit(0)
}

const cwd = fileURLToPath(new URL('runner/', root))

function go(args, env = {}) {
  const r = spawnSync('go', args, {
    cwd,
    env: { ...process.env, CGO_ENABLED: '0', GOWORK: 'off', ...env },
    encoding: 'utf8',
  })
  if (r.error || r.status !== 0) throw r.error ?? new Error(r.stderr)
  return r.stdout.trim()
}

const targets = process.argv.includes('--all') ? platforms : [`${process.platform}-${process.arch}`]
for (const target of targets) {
  const [os, arch] = target.split('-')
  const dir = new URL(`bin/${target}/`, root)
  await mkdir(dir, { recursive: true })
  go(
    ['build', '-mod=readonly', '-trimpath', '-buildvcs=false', '-ldflags=-s -w', '-o', fileURLToPath(new URL(binaryName(target), dir)), '.'],
    { GOOS: os === 'win32' ? 'windows' : os, GOARCH: arch === 'x64' ? 'amd64' : arch },
  )
  console.log(`Built ${target}`)
}

const notices = []
for (const name of ['github.com/MoeForge/moejs', 'github.com/MoeForge/moego']) {
  const dir = pathToFileURL(`${go(['list', '-m', '-f', '{{.Dir}}', name])}/`)
  for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES']) {
    try {
      notices.push(`${name}/${file}\n${await readFile(new URL(file, dir), 'utf8')}`)
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
  }
}
await mkdir(new URL('bin/', root), { recursive: true })
await writeFile(new URL('bin/NOTICE', root), notices.join('\n\n'))
