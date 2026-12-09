export const HEADER_BYTES = 9
export const MAX_PAYLOAD = 16 * 1024 * 1024
export const INITIAL_WINDOW = 256 * 1024

export const WIRE_KIND = Object.freeze({
  DATA: 0,
  CREDIT: 1,
  CLOSE: 2,
  RESIZE: 3,
  FOCUS: 4,
  FACTS: 5,
  AUTOMATIC_INPUT: 6,
  SIZE_CONTROL: 7,
})

function toBuffer(payload) {
  if (payload == null) return Buffer.alloc(0)
  if (Buffer.isBuffer(payload)) return payload
  if (payload instanceof Uint8Array) {
    return Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength)
  }
  if (typeof payload === 'string') return Buffer.from(payload, 'utf8')
  throw new TypeError('Frame payload must be a Buffer, Uint8Array, string, or null')
}

function clampU16(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return 0
  if (num >= 0xffff) return 0xffff
  return Math.floor(num)
}

function clampU32(value) {
  const num = Number(value)
  if (!Number.isFinite(num) || num <= 0) return 0
  if (num >= 0xffffffff) return 0xffffffff
  return Math.floor(num) >>> 0
}

export function encodeFrame(channel, kind, payload = null) {
  const body = toBuffer(payload)
  if (body.length > MAX_PAYLOAD) {
    throw new RangeError(`Frame payload exceeds ${MAX_PAYLOAD} bytes: ${body.length}`)
  }
  const header = Buffer.allocUnsafe(HEADER_BYTES)
  header.writeUInt32LE(channel >>> 0, 0)
  header.writeUInt8(kind & 0xff, 4)
  header.writeUInt32LE(body.length >>> 0, 5)
  return body.length === 0 ? header : Buffer.concat([header, body])
}

export function createFrameDecoder(onFrame, onError) {
  let buffer = Buffer.alloc(0)
  let offset = 0
  let failed = false

  function compact() {
    if (offset === 0) return
    if (offset >= buffer.length) {
      buffer = Buffer.alloc(0)
      offset = 0
    } else if (offset >= 65536) {
      buffer = Buffer.from(buffer.subarray(offset))
      offset = 0
    }
  }

  return {
    push(chunk) {
      if (failed || !chunk || chunk.length === 0) return
      const incoming = toBuffer(chunk)
      if (offset >= buffer.length) {
        buffer = incoming
        offset = 0
      } else if (offset === 0) {
        buffer = Buffer.concat([buffer, incoming])
      } else {
        buffer = Buffer.concat([buffer.subarray(offset), incoming])
        offset = 0
      }

      while (!failed && buffer.length - offset >= HEADER_BYTES) {
        const channel = buffer.readUInt32LE(offset)
        const kind = buffer.readUInt8(offset + 4)
        const len = buffer.readUInt32LE(offset + 5)
        if (len > MAX_PAYLOAD) {
          failed = true
          buffer = Buffer.alloc(0)
          offset = 0
          onError?.(new RangeError(`Incoming frame exceeds ${MAX_PAYLOAD} bytes: ${len}`))
          return
        }
        if (buffer.length - offset < HEADER_BYTES + len) break
        const payload = len === 0
          ? Buffer.alloc(0)
          : Buffer.from(buffer.subarray(offset + HEADER_BYTES, offset + HEADER_BYTES + len))
        offset += HEADER_BYTES + len
        onFrame({ channel, kind, payload })
      }
      compact()
    },
    reset() {
      buffer = Buffer.alloc(0)
      offset = 0
      failed = false
    },
  }
}

export function encodeCredit(bytes) {
  const buf = Buffer.allocUnsafe(4)
  buf.writeUInt32LE(clampU32(bytes), 0)
  return buf
}

export function encodeResize(cols, rows) {
  const buf = Buffer.allocUnsafe(4)
  buf.writeUInt16LE(clampU16(cols), 0)
  buf.writeUInt16LE(clampU16(rows), 2)
  return buf
}

export function encodeFocus(focused) {
  return Buffer.from([focused ? 1 : 0])
}

export function encodeFacts(display) {
  return Buffer.from(JSON.stringify(display ?? {}), 'utf8')
}

export function decodeResize(buf) {
  const data = toBuffer(buf)
  if (data.length < 4) {
    throw new RangeError(`RESIZE frame requires at least 4 bytes, received ${data.length}`)
  }
  return {
    cols: data.readUInt16LE(0),
    rows: data.readUInt16LE(2),
  }
}

export function decodeSizeControl(buf) {
  const data = toBuffer(buf)
  if (data.length === 5) {
    return {
      cols: data.readUInt16LE(0),
      rows: data.readUInt16LE(2),
      leads: data.readUInt8(4) !== 0,
    }
  }
  if (data.length > 5 && data[0] === 0x7b) {
    const parsed = JSON.parse(data.toString('utf8'))
    return {
      cols: clampU16(parsed?.cols),
      rows: clampU16(parsed?.rows),
      leads: Boolean(parsed?.leads),
    }
  }
  if (data.length >= 4) {
    return {
      cols: data.readUInt16LE(0),
      rows: data.readUInt16LE(2),
      leads: false,
    }
  }
  throw new RangeError(`SIZE_CONTROL frame requires at least 4 bytes, received ${data.length}`)
}
