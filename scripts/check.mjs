#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { ROOT } from './dsh-contract.mjs'

const STEPS = ['build:clients:check', 'lint', 'validate', 'audit:ui-collab', 'test']
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const binDir = join(ROOT, 'node_modules', '.bin')
const env = {
  ...process.env,
  PATH: process.env.PATH ? `${binDir}${delimiter}${process.env.PATH}` : binDir,
}

const commands = STEPS.map((name) => {
  const command = pkg.scripts?.[name]
  if (!command) throw new Error(`Missing package.json script "${name}"`)
  return { name, command }
})

const children = Array.from({ length: commands.length }, () => null)
const results = Array.from({ length: commands.length }, () => null)
let nextFlush = 0
let settled = false

function killRunning() {
  for (const child of children) {
    if (!child || child.exitCode !== null || child.killed) continue
    if (process.platform !== 'win32' && child.pid) {
      try {
        process.kill(-child.pid, 'SIGTERM')
        continue
      } catch {}
    }
    try {
      child.kill('SIGTERM')
    } catch {}
  }
}

process.on('SIGINT', () => {
  killRunning()
  process.exit(130)
})
process.on('SIGTERM', () => {
  killRunning()
  process.exit(143)
})

function flushReady(done) {
  while (!settled && nextFlush < results.length && results[nextFlush] !== null) {
    const res = results[nextFlush]
    if (res.stdout.length > 0) process.stdout.write(res.stdout)
    if (res.stderr.length > 0) process.stderr.write(res.stderr)
    nextFlush += 1
    if (res.status !== 0) {
      settled = true
      killRunning()
      done(res.status)
      return
    }
  }
  if (!settled && nextFlush === results.length) {
    settled = true
    done(0)
  }
}

const exitCode = await new Promise((resolve) => {
  for (let i = 0; i < commands.length; i += 1) {
    const child = spawn(commands[i].command, {
      cwd: ROOT,
      env,
      shell: true,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    children[i] = child
    const outChunks = []
    const errChunks = []
    child.stdout.on('data', chunk => outChunks.push(chunk))
    child.stderr.on('data', chunk => errChunks.push(chunk))
    child.on('error', (error) => {
      if (results[i] !== null) return
      results[i] = {
        status: 1,
        stdout: Buffer.concat(outChunks),
        stderr: Buffer.concat([...errChunks, Buffer.from(`${error.message}\n`)]),
      }
      flushReady(resolve)
    })
    child.on('close', (code) => {
      if (results[i] !== null) return
      results[i] = {
        status: code ?? 1,
        stdout: Buffer.concat(outChunks),
        stderr: Buffer.concat(errChunks),
      }
      flushReady(resolve)
    })
  }
})

process.exit(exitCode)
