import { createHash } from 'node:crypto'
import { EventEmitter } from 'node:events'

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
const MAX_WS_PAYLOAD = 16 * 1024 * 1024

const OPCODE_CONT = 0x0
const OPCODE_TEXT = 0x1
const OPCODE_BINARY = 0x2
const OPCODE_CLOSE = 0x8
const OPCODE_PING = 0x9
const OPCODE_PONG = 0xa

function encodeServerFrame(opcode, payload) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload ?? '')
  const len = body.length
  let header
  if (len <= 125) {
    header = Buffer.allocUnsafe(2)
    header[0] = 0x80 | (opcode & 0x0f)
    header[1] = len
  } else if (len <= 0xffff) {
    header = Buffer.allocUnsafe(4)
    header[0] = 0x80 | (opcode & 0x0f)
    header[1] = 126
    header.writeUInt16BE(len, 2)
  } else {
    header = Buffer.allocUnsafe(10)
    header[0] = 0x80 | (opcode & 0x0f)
    header[1] = 127
    header.writeUInt32BE(Math.floor(len / 0x100000000), 2)
    header.writeUInt32BE(len >>> 0, 6)
  }
  return len === 0 ? header : Buffer.concat([header, body])
}

function unmaskPayload(src, mask) {
  const out = Buffer.allocUnsafe(src.length)
  for (let i = 0; i < src.length; i += 1) {
    out[i] = src[i] ^ mask[i & 3]
  }
  return out
}

export class WsClient extends EventEmitter {
  #socket
  #closed = false
  #closeSent = false
  #buffer = Buffer.alloc(0)
  #offset = 0
  #fragment = null

  constructor(socket, head) {
    super()
    this.#socket = socket
    socket.setNoDelay?.(true)
    socket.setKeepAlive?.(true, 30000)

    socket.on('data', chunk => this.#push(chunk))
    socket.on('end', () => this.#finalize(1006, ''))
    socket.on('close', () => this.#finalize(1006, ''))
    socket.on('error', () => this.#finalize(1006, ''))

    if (head && head.length > 0) {
      const initial = Buffer.from(head)
      queueMicrotask(() => {
        if (!this.#closed) this.#push(initial)
      })
    }
  }

  get isOpen() {
    return !this.#closed && !this.#socket.destroyed && !this.#socket.writableEnded
  }

  sendText(text) {
    return this.#sendFrame(OPCODE_TEXT, Buffer.from(String(text), 'utf8'))
  }

  sendJson(value) {
    return this.sendText(JSON.stringify(value))
  }

  sendBinary(data) {
    const body = Buffer.isBuffer(data)
      ? data
      : data instanceof Uint8Array
        ? Buffer.from(data.buffer, data.byteOffset, data.byteLength)
        : Buffer.from(data)
    return this.#sendFrame(OPCODE_BINARY, body)
  }

  ping(payload = Buffer.alloc(0)) {
    const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload)
    return this.#sendFrame(OPCODE_PING, body.subarray(0, 125))
  }

  pong(payload = Buffer.alloc(0)) {
    const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload)
    return this.#sendFrame(OPCODE_PONG, body.subarray(0, 125))
  }

  close(code = 1000, reason = '') {
    if (this.#closed) return
    if (!this.#closeSent) {
      this.#closeSent = true
      const reasonBuf = reason ? Buffer.from(String(reason), 'utf8').subarray(0, 123) : Buffer.alloc(0)
      const body = Buffer.allocUnsafe(2 + reasonBuf.length)
      body.writeUInt16BE(code & 0xffff, 0)
      if (reasonBuf.length > 0) reasonBuf.copy(body, 2)
      this.#sendFrame(OPCODE_CLOSE, body)
    }
    this.#finalize(code, reason)
    try { this.#socket.end() } catch {}
    const timer = setTimeout(() => {
      try { this.#socket.destroy() } catch {}
    }, 1000)
    timer.unref?.()
  }

  terminate() {
    this.#finalize(1006, 'terminated')
    try { this.#socket.destroy() } catch {}
  }

  #sendFrame(opcode, payload) {
    if (this.#closed || this.#socket.destroyed || this.#socket.writableEnded) return false
    try {
      this.#socket.write(encodeServerFrame(opcode, payload))
      return true
    } catch {
      this.terminate()
      return false
    }
  }

  #compact() {
    if (this.#offset === 0) return
    if (this.#offset >= this.#buffer.length) {
      this.#buffer = Buffer.alloc(0)
      this.#offset = 0
    } else if (this.#offset >= 65536) {
      this.#buffer = Buffer.from(this.#buffer.subarray(this.#offset))
      this.#offset = 0
    }
  }

  #push(chunk) {
    if (this.#closed || !chunk || chunk.length === 0) return
    if (this.#offset >= this.#buffer.length) {
      this.#buffer = chunk
      this.#offset = 0
    } else if (this.#offset === 0) {
      this.#buffer = Buffer.concat([this.#buffer, chunk])
    } else {
      this.#buffer = Buffer.concat([this.#buffer.subarray(this.#offset), chunk])
      this.#offset = 0
    }

    while (!this.#closed) {
      const available = this.#buffer.length - this.#offset
      if (available < 2) break

      const b0 = this.#buffer[this.#offset]
      const b1 = this.#buffer[this.#offset + 1]
      const fin = (b0 & 0x80) !== 0
      const rsv = b0 & 0x70
      const opcode = b0 & 0x0f
      const masked = (b1 & 0x80) !== 0
      const len7 = b1 & 0x7f

      if (rsv !== 0 || !masked) {
        this.close(1002, 'Protocol error')
        return
      }

      let pos = 2
      let payloadLen = len7
      if (len7 === 126) {
        if (available < 4) break
        payloadLen = this.#buffer.readUInt16BE(this.#offset + 2)
        pos = 4
      } else if (len7 === 127) {
        if (available < 10) break
        const hi = this.#buffer.readUInt32BE(this.#offset + 2)
        const lo = this.#buffer.readUInt32BE(this.#offset + 6)
        if (hi > 0 || lo > MAX_WS_PAYLOAD) {
          this.close(1009, 'Payload too large')
          return
        }
        payloadLen = lo
        pos = 10
      }

      const isControl = opcode >= 0x8
      if (isControl && (!fin || payloadLen > 125)) {
        this.close(1002, 'Invalid control frame')
        return
      }
      if (payloadLen > MAX_WS_PAYLOAD) {
        this.close(1009, 'Payload too large')
        return
      }

      const frameBytes = pos + 4 + payloadLen
      if (available < frameBytes) break

      const maskStart = this.#offset + pos
      const mask = this.#buffer.subarray(maskStart, maskStart + 4)
      const maskedPayload = this.#buffer.subarray(maskStart + 4, this.#offset + frameBytes)
      this.#offset += frameBytes
      const payload = unmaskPayload(maskedPayload, mask)

      this.#handleDecodedFrame(fin, opcode, payload)
    }

    this.#compact()
  }

  #handleDecodedFrame(fin, opcode, payload) {
    if (opcode === OPCODE_PING) {
      this.pong(payload)
      this.emit('ping', payload)
      return
    }
    if (opcode === OPCODE_PONG) {
      this.emit('pong', payload)
      return
    }
    if (opcode === OPCODE_CLOSE) {
      let code = 1000
      let reason = ''
      if (payload.length >= 2) {
        code = payload.readUInt16BE(0)
        reason = payload.subarray(2).toString('utf8')
      }
      this.close(code, reason)
      return
    }

    if (opcode === OPCODE_TEXT || opcode === OPCODE_BINARY) {
      if (this.#fragment) {
        this.close(1002, 'Unexpected data frame during fragmentation')
        return
      }
      if (!fin) {
        this.#fragment = { opcode, chunks: [payload], total: payload.length }
        return
      }
      if (opcode === OPCODE_TEXT) this.emit('text', payload.toString('utf8'))
      else this.emit('binary', payload)
      return
    }

    if (opcode === OPCODE_CONT) {
      if (!this.#fragment) {
        this.close(1002, 'Unexpected continuation frame')
        return
      }
      this.#fragment.total += payload.length
      if (this.#fragment.total > MAX_WS_PAYLOAD) {
        this.#fragment = null
        this.close(1009, 'Payload too large')
        return
      }
      this.#fragment.chunks.push(payload)
      if (fin) {
        const { opcode: kind, chunks } = this.#fragment
        this.#fragment = null
        const full = Buffer.concat(chunks)
        if (kind === OPCODE_TEXT) this.emit('text', full.toString('utf8'))
        else this.emit('binary', full)
      }
      return
    }

    this.close(1002, 'Unsupported opcode')
  }

  #finalize(code, reason) {
    if (this.#closed) return
    this.#closed = true
    this.#buffer = Buffer.alloc(0)
    this.#offset = 0
    this.#fragment = null
    this.emit('close', code, reason)
  }
}

export function acceptWebSocket(req, socket, head = Buffer.alloc(0)) {
  const upgrade = String(req?.headers?.upgrade || '').trim().toLowerCase()
  const rawKey = req?.headers?.['sec-websocket-key']
  const key = typeof rawKey === 'string' ? rawKey.trim() : ''

  if (upgrade !== 'websocket' || !key) {
    if (!socket.destroyed && !socket.writableEnded) {
      try {
        socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
      } catch {}
    }
    try { socket.destroy() } catch {}
    return null
  }

  const accept = createHash('sha1').update(`${key}${WS_GUID}`).digest('base64')
  const response = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accept}`,
    '',
    '',
  ].join('\r\n')

  try {
    socket.write(response)
  } catch {
    try { socket.destroy() } catch {}
    return null
  }

  return new WsClient(socket, head)
}
