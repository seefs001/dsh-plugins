import { inDirectory, quote } from './jobs.js'
import { runtimePath } from './setup.js'

const limit = 16 * 1024
const relay = `import fcntl, os, pty, select, signal, struct, termios, time

pid, master = pty.fork()
if pid == 0:
    for sig in (signal.SIGHUP, signal.SIGINT, signal.SIGQUIT, signal.SIGPIPE):
        signal.signal(sig, signal.SIG_DFL)
    fcntl.ioctl(0, termios.TIOCSWINSZ, struct.pack('HHHH', 24, 100, 0, 0))
    os.environ.update(TERM='dumb', HISTFILE='/dev/null', ENV='', PS1='$ ')
    if os.access('/bin/bash', os.X_OK):
        os.execl('/bin/bash', 'bash', '--noprofile', '--norc', '--noediting', '-i')
    os.execl('/bin/sh', 'sh', '-i')

signal.alarm(300)
heartbeat = time.monotonic() + 30
while True:
    readable, _, _ = select.select([0, master], [], [], max(0, heartbeat - time.monotonic()))
    if master in readable or time.monotonic() >= heartbeat:
        if master not in readable:
            os.write(2, b'.')
        heartbeat = time.monotonic() + 30
    for src in readable:
        try:
            data = os.read(src, 4096)
        except OSError:
            raise SystemExit
        if not data:
            raise SystemExit
        if src == 0:
            signal.alarm(300)
        dest = master if src == 0 else 1
        while data:
            data = data[os.write(dest, data):]`

function tail(text) {
  if (text.length <= limit / 3) return text
  const bytes = Buffer.from(text)
  if (bytes.length <= limit) return text
  let start = bytes.length - limit
  while ((bytes[start] & 0xc0) === 0x80) start++
  return bytes.toString('utf8', start)
}

function transcript() {
  let text = ''
  let escape = ''
  let carriageReturn = false
  return {
    read: () => text,
    append(chunk) {
      for (const char of chunk) {
        if (escape === 'string' || escape === 'terminator') {
          if (char === '\x07' || char === '\x9c' || (escape === 'terminator' && char === '\\')) escape = ''
          else escape = char === '\x1b' ? 'terminator' : 'string'
        } else if (char === '\x1b') {
          escape = 'esc'
        } else if (escape === 'esc') {
          if (char === '[') escape = 'csi'
          else if (']PX^_'.includes(char)) escape = 'string'
          else if (char >= '0') escape = ''
        } else if (escape === 'csi') {
          if (char >= '@' && char <= '~') escape = ''
        } else if (char === '\x9b') {
          escape = 'csi'
        } else if (char === '\x9d') {
          escape = 'string'
        } else if (char === '\r') {
          carriageReturn = true
        } else if (char === '\n') {
          text += '\n'
          carriageReturn = false
        } else if (char === '\b' && !text.endsWith('\n')) {
          text = text.slice(0, /[\uDC00-\uDFFF]$/.test(text) ? -2 : -1)
        } else if (char === '\t' || (char >= ' ' && !/[\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(char))) {
          if (carriageReturn) text = text.slice(0, text.lastIndexOf('\n') + 1)
          carriageReturn = false
          text += char
        }
      }
      text = tail(text)
    },
  }
}

export async function openTerminal(remote, cwd, signal) {
  signal?.throwIfAborted()
  const output = transcript()
  const ready = Promise.withResolvers()
  let handle
  let ended = false
  let exited = false
  const listeners = new Set()
  const watchdog = setTimeout(close, 90000)
  watchdog.unref?.()

  function notify() {
    for (const fn of listeners) fn()
  }

  function finish() {
    ended = true
    clearTimeout(watchdog)
    ready.resolve()
    notify()
  }

  function stop() {
    if (!exited) handle.kill('SIGTERM').catch(() => {})
  }

  function close() {
    if (ended) return
    finish()
    if (handle) stop()
  }

  function onExit() {
    exited = true
    finish()
  }

  signal?.addEventListener('abort', close, { once: true })
  try {
    const command = inDirectory(cwd, runtimePath('shell') + '\ncommand -v python3 >/dev/null || exit 127\nexec python3 -IBu -c ' + quote(relay))
    const started = remote.openProcess(command, {
      stdin: true,
      maxBufferedChars: limit,
      retentionMs: 60000,
      onStdout(chunk) {
        if (ended) return
        watchdog.refresh()
        output.append(chunk)
        ready.resolve()
        notify()
      },
      onStderr() {
        if (!ended) watchdog.refresh()
      },
      onExit,
    }).then(processHandle => {
      handle = processHandle
      if (ended) stop()
    }, close)
    await ready.promise
    if (!ended) await started
  } catch {
    close()
  } finally {
    signal?.removeEventListener('abort', close)
  }
  if (ended) throw new Error('Unable to start the remote Python 3 terminal')

  function settleOutput(maxWaitMs = 400, quietMs = 80) {
    return new Promise(resolve => {
      let quietTimer
      let doneCalled = false
      const maxTimer = setTimeout(done, maxWaitMs)
      maxTimer.unref?.()
      function done() {
        if (doneCalled) return
        doneCalled = true
        clearTimeout(maxTimer)
        clearTimeout(quietTimer)
        listeners.delete(onData)
        resolve()
      }
      function onData() {
        clearTimeout(quietTimer)
        if (ended) return done()
        quietTimer = setTimeout(done, quietMs)
        quietTimer.unref?.()
      }
      listeners.add(onData)
    })
  }

  return {
    snapshot: () => ({ text: output.read(), ended }),
    async send(text) {
      if (ended) throw new Error('Remote terminal closed')
      const wait = settleOutput()
      try {
        await handle.write(text)
        await wait
      } catch {
        close()
        throw new Error('Remote terminal write failed')
      }
    },
    close,
  }
}
