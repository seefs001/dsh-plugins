window.__ModuleLoader__.load({
  id: 'dsh-live-ui',
  chunk: 'client.compiler.js',
  factory() {
    const MAX_SOURCE_BYTES = 128 * 1024
    const SLASH = 47
    const STAR = 42

    const REGEX_PRECEDING_KEYWORDS = new Set([
      'return', 'throw', 'case', 'delete', 'void', 'typeof', 'yield',
      'await', 'in', 'instanceof', 'of', 'new', 'else', 'do', 'export', 'default',
    ])

    const EXPR_START_KEYWORDS = new Set([
      'return', 'throw', 'case', 'delete', 'void', 'typeof', 'yield',
      'await', 'in', 'instanceof', 'of', 'new', 'else', 'do', 'export', 'default',
    ])

    const CONTROL_COND_KEYWORDS = new Set(['if', 'while', 'for', 'with'])

    const DANGLING_KEYWORDS = new Set([
      'const', 'let', 'var', 'function', 'class', 'import', 'export',
      'new', 'typeof', 'void', 'delete', 'in', 'instanceof', 'of', 'case', 'async',
    ])

    const EXPR_START_PUNCT = new Set([
      '=', '(', '[', '{', ',', ':', '?', '!', '~', ';',
      '&&', '||', '??', '=>',
      '+', '-', '*', '/', '%', '**', '&', '|', '^',
      '<', '>', '<=', '>=', '==', '!=', '===', '!==', '<<', '>>', '>>>',
      '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=',
      '&=', '|=', '^=', '&&=', '||=', '??=', '...',
    ])

    const DANGLING_PUNCT = new Set([
      '=', ',', ':', '?', '!', '~', '.', '?.',
      '&&', '||', '??', '=>',
      '+', '-', '*', '/', '%', '**', '&', '|', '^',
      '<', '>', '<=', '>=', '==', '!=', '===', '!==', '<<', '>>', '>>>',
      '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=',
      '&=', '|=', '^=', '&&=', '||=', '??=', '...',
    ])

    const MULTI_OPS = [
      '>>>=', '===', '!==', '>>>', '<<=', '>>=', '**=', '&&=', '||=', '??=', '...',
      '<=', '>=', '==', '!=', '<<', '>>', '&&', '||', '??', '=>', '**', '++', '--',
      '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '?.',
    ]

    const PREFERRED_ROOT_NAMES = ['App', 'Main', 'Root', 'View', 'Widget', 'Component', 'Page']

    const NAMED_ENTITIES = {
      amp: '&',
      lt: '<',
      gt: '>',
      quot: '"',
      apos: "'",
      nbsp: '\u00a0',
      copy: '\u00a9',
      mdash: '\u2014',
      ndash: '\u2013',
      hellip: '\u2026',
      deg: '\u00b0',
      times: '\u00d7',
      middot: '\u00b7',
      rarr: '\u2192',
      larr: '\u2190',
    }

    function utf8ByteLength(str) {
      if (str.length > MAX_SOURCE_BYTES) return str.length
      if (str.length <= Math.floor(MAX_SOURCE_BYTES / 3)) return str.length
      if (typeof TextEncoder !== 'undefined') {
        return new TextEncoder().encode(str).length
      }
      let bytes = 0
      for (let i = 0; i < str.length; i += 1) {
        const code = str.charCodeAt(i)
        if (code < 0x80) bytes += 1
        else if (code < 0x800) bytes += 2
        else if (code >= 0xd800 && code <= 0xdbff) {
          bytes += 4
          i += 1
        } else bytes += 3
      }
      return bytes
    }

    function isWs(ch) {
      return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v'
    }

    function isIdentStart(ch) {
      if (!ch) return false
      const c = ch.charCodeAt(0)
      return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 36
    }

    function isIdentPart(ch) {
      if (!ch) return false
      const c = ch.charCodeAt(0)
      return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 95 || c === 36
    }

    function isJsxAttrPart(ch) {
      return isIdentPart(ch) || ch === '-' || ch === ':'
    }

    function isUpper(ch) {
      if (!ch) return false
      const c = ch.charCodeAt(0)
      return c >= 65 && c <= 90
    }

    function isDigit(ch) {
      if (!ch) return false
      const c = ch.charCodeAt(0)
      return c >= 48 && c <= 57
    }

    function isAllCapsConst(name) {
      return name.length > 1 && /^[A-Z][A-Z0-9_]+$/.test(name)
    }

    function decodeHtmlEntities(text) {
      if (text.indexOf('&') === -1) return text
      return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, body) => {
        if (body.charCodeAt(0) === 35) {
          const isHex = body.charCodeAt(1) === 120 || body.charCodeAt(1) === 88
          const num = parseInt(isHex ? body.slice(2) : body.slice(1), isHex ? 16 : 10)
          if (Number.isInteger(num) && num >= 0 && num <= 0x10ffff) {
            return String.fromCodePoint(num)
          }
          return full
        }
        return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, body) ? NAMED_ENTITIES[body] : full
      })
    }

    function cleanJsxText(raw) {
      const lines = raw.split(/\r\n|\n|\r/)
      let lastNonEmptyLine = 0
      for (let i = 0; i < lines.length; i += 1) {
        if (/[^ \t]/.test(lines[i])) lastNonEmptyLine = i
      }
      let out = ''
      for (let i = 0; i < lines.length; i += 1) {
        const isFirst = i === 0
        const isLast = i === lines.length - 1
        const isLastNonEmpty = i === lastNonEmptyLine
        let line = lines[i].replace(/\t/g, ' ')
        if (!isFirst) line = line.replace(/^[ ]+/, '')
        if (!isLast) line = line.replace(/[ ]+$/, '')
        if (line) {
          if (!isLastNonEmpty) line += ' '
          out += line
        }
      }
      return decodeHtmlEntities(out)
    }

    function countNewlines(str, start, end) {
      let n = 0
      for (let i = start; i < end; i += 1) {
        if (str.charCodeAt(i) === 10) n += 1
      }
      return n
    }

    function isLineCommentAt(src, pos) {
      return src.charCodeAt(pos) === SLASH && src.charCodeAt(pos + 1) === SLASH
    }

    function isBlockCommentAt(src, pos) {
      return src.charCodeAt(pos) === SLASH && src.charCodeAt(pos + 1) === STAR
    }

    function isBlockCommentEndAt(src, pos) {
      return src.charCodeAt(pos) === STAR && src.charCodeAt(pos + 1) === SLASH
    }

    function matchMultiOp(src, pos) {
      for (let i = 0; i < MULTI_OPS.length; i += 1) {
        const op = MULTI_OPS[i]
        if (src.startsWith(op, pos)) return op
      }
      return null
    }

    function canStartRegex(prevKind, prevVal, prevWasControlClose) {
      if (!prevKind) return true
      if (prevWasControlClose) return true
      if (prevKind === 'punct') return EXPR_START_PUNCT.has(prevVal)
      if (prevKind === 'ident') return REGEX_PRECEDING_KEYWORDS.has(prevVal)
      return false
    }

    function canStartExprAfter(prevKind, prevVal, prevWasControlClose) {
      if (!prevKind) return true
      if (prevWasControlClose) return true
      if (prevKind === 'punct') return EXPR_START_PUNCT.has(prevVal)
      if (prevKind === 'ident') return EXPR_START_KEYWORDS.has(prevVal)
      return false
    }

    function looksLikeJsxOpen(src, pos, allowEof, inExprStart) {
      const len = src.length
      if (src.charCodeAt(pos) !== 60) return false
      const next = src[pos + 1]
      if (next === '>') return true
      if (!isIdentStart(next)) return false
      let i = pos + 1
      while (i < len && isIdentPart(src[i])) i += 1
      while (i < len && src[i] === '.' && isIdentStart(src[i + 1])) {
        i += 1
        while (i < len && isIdentPart(src[i])) i += 1
      }
      if (i >= len) return allowEof || inExprStart
      const ch = src[i]
      if (ch === '>') return true
      if (ch === '/') {
        if (i + 1 >= len) return allowEof || inExprStart
        return src[i + 1] === '>'
      }
      if (!isWs(ch)) return false
      while (i < len && isWs(src[i])) i += 1
      if (i >= len) return allowEof || inExprStart
      const c2 = src[i]
      if (c2 === '>') return true
      if (c2 === '/') {
        if (i + 1 >= len) return allowEof || inExprStart
        return src[i + 1] === '>'
      }
      if (c2 === '{') {
        if (src.startsWith('{...', i)) return true
        if (allowEof && i + 3 >= len) return true
        return false
      }
      if (isIdentStart(c2)) {
        let a = i
        while (a < len && isJsxAttrPart(src[a])) a += 1
        while (a < len && isWs(src[a])) a += 1
        if (a >= len) return allowEof || inExprStart
        const c3 = src[a]
        if (c3 === '=' || c3 === '>' || (c3 === '/' && (src[a + 1] === '>' || (allowEof && a + 1 >= len)))) {
          return true
        }
        if (inExprStart || isUpper(next)) {
          return isIdentStart(c3) || c3 === '{'
        }
      }
      return false
    }

    function skipWsAndCommentsRaw(src, pos) {
      const len = src.length
      let i = pos
      while (i < len) {
        if (isWs(src[i])) {
          i += 1
        } else if (isLineCommentAt(src, i)) {
          i += 2
          while (i < len && src.charCodeAt(i) !== 10) i += 1
        } else if (isBlockCommentAt(src, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(src, i)) i += 1
          if (i < len) i += 2
        } else {
          break
        }
      }
      return i
    }

    function scanStringEnd(src, pos, quote) {
      const len = src.length
      let i = pos + 1
      while (i < len) {
        const ch = src[i]
        if (ch === '\\') {
          i += 2
          continue
        }
        if (ch === quote) return i + 1
        if (ch === '\n') return -1
        i += 1
      }
      return -1
    }

    function scanRegexEnd(src, pos) {
      const len = src.length
      let i = pos + 1
      let inClass = false
      while (i < len) {
        const ch = src[i]
        if (ch === '\\') {
          i += 2
          continue
        }
        if (ch === '\n') return -1
        if (ch === '[') {
          inClass = true
        } else if (ch === ']') {
          inClass = false
        } else if (ch === '/' && !inClass) {
          i += 1
          while (i < len && isIdentPart(src[i])) i += 1
          return i
        }
        i += 1
      }
      return -1
    }

    function skipBalanced(src, pos, openCh, closeCh) {
      const len = src.length
      let i = pos + 1
      let depth = 1
      let prevKind = ''
      let prevVal = ''
      let prevWasControlClose = false
      let pendingControl = false
      const parenStack = []
      while (i < len && depth > 0) {
        const ch = src[i]
        if (isWs(ch)) {
          i += 1
          continue
        }
        if (isLineCommentAt(src, i)) {
          i += 2
          while (i < len && src.charCodeAt(i) !== 10) i += 1
          continue
        }
        if (isBlockCommentAt(src, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(src, i)) i += 1
          if (i < len) i += 2
          continue
        }
        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(src, i, ch)
          if (end < 0) return len
          i = end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '`') {
          i += 1
          while (i < len) {
            if (src[i] === '\\') {
              i += 2
              continue
            }
            if (src[i] === '`') {
              i += 1
              break
            }
            if (src[i] === '$' && src[i + 1] === '{') {
              i = skipBalanced(src, i + 1, '{', '}')
              continue
            }
            i += 1
          }
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
          const end = scanRegexEnd(src, i)
          if (end < 0) return len
          i = end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (isIdentStart(ch)) {
          const start = i
          while (i < len && isIdentPart(src[i])) i += 1
          const word = src.slice(start, i)
          const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')
          pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
          prevKind = 'ident'
          prevVal = word
          prevWasControlClose = false
          continue
        }
        if (isDigit(ch)) {
          i += 1
          while (i < len && (isIdentPart(src[i]) || src[i] === '.')) i += 1
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === openCh) {
          depth += 1
        } else if (ch === closeCh) {
          depth -= 1
          if (depth === 0) return i + 1
        }
        if (ch === '(') {
          parenStack.push(pendingControl)
          pendingControl = false
          prevKind = 'punct'
          prevVal = '('
          prevWasControlClose = false
          i += 1
          continue
        }
        if (ch === ')') {
          const wasCtrl = parenStack.length > 0 ? parenStack.pop() : false
          prevKind = 'punct'
          prevVal = ')'
          prevWasControlClose = wasCtrl
          pendingControl = false
          i += 1
          continue
        }
        const multi = matchMultiOp(src, i)
        if (multi) {
          i += multi.length
          prevKind = 'punct'
          prevVal = multi
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        prevKind = 'punct'
        prevVal = ch
        prevWasControlClose = false
        pendingControl = false
        i += 1
      }
      return i
    }

    function splitForClauses(header) {
      const len = header.length
      const semis = []
      let i = 0
      let prevKind = ''
      let prevVal = ''
      let prevWasControlClose = false
      let pendingControl = false
      while (i < len) {
        const ch = header[i]
        if (isWs(ch)) {
          i += 1
          continue
        }
        if (isLineCommentAt(header, i)) {
          i += 2
          while (i < len && header.charCodeAt(i) !== 10) i += 1
          continue
        }
        if (isBlockCommentAt(header, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(header, i)) i += 1
          if (i < len) i += 2
          continue
        }
        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(header, i, ch)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '`') {
          i += 1
          while (i < len) {
            if (header[i] === '\\') {
              i += 2
              continue
            }
            if (header[i] === '`') {
              i += 1
              break
            }
            if (header[i] === '$' && header[i + 1] === '{') {
              i = skipBalanced(header, i + 1, '{', '}')
              continue
            }
            i += 1
          }
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
          const end = scanRegexEnd(header, i)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '(') {
          i = skipBalanced(header, i, '(', ')')
          prevKind = 'punct'
          prevVal = ')'
          prevWasControlClose = pendingControl
          pendingControl = false
          continue
        }
        if (ch === '[') {
          i = skipBalanced(header, i, '[', ']')
          prevKind = 'punct'
          prevVal = ']'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '{') {
          i = skipBalanced(header, i, '{', '}')
          prevKind = 'punct'
          prevVal = '}'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === ';') {
          semis.push(i)
          i += 1
          prevKind = 'punct'
          prevVal = ';'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (isIdentStart(ch)) {
          const start = i
          while (i < len && isIdentPart(header[i])) i += 1
          const word = header.slice(start, i)
          const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')
          pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
          prevKind = 'ident'
          prevVal = word
          prevWasControlClose = false
          continue
        }
        if (isDigit(ch)) {
          i += 1
          while (i < len && (isIdentPart(header[i]) || header[i] === '.')) i += 1
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        const multi = matchMultiOp(header, i)
        if (multi) {
          i += multi.length
          prevKind = 'punct'
          prevVal = multi
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        i += 1
        prevKind = 'punct'
        prevVal = ch
        prevWasControlClose = false
        pendingControl = false
      }
      return semis
    }

    function scanSingleStatementEnd(code, startPos, stopBeforeWhile) {
      const len = code.length
      let i = skipWsAndCommentsRaw(code, startPos)
      if (i >= len) return len
      if (code[i] === ';') return i + 1
      if (code[i] === '{') return skipBalanced(code, i, '{', '}')
      if (isIdentStart(code[i])) {
        const wStart = i
        let wEnd = i
        while (wEnd < len && isIdentPart(code[wEnd])) wEnd += 1
        const word = code.slice(wStart, wEnd)
        const afterWord = skipWsAndCommentsRaw(code, wEnd)
        if (code[afterWord] === ':' && word !== 'default') {
          return scanSingleStatementEnd(code, afterWord + 1, stopBeforeWhile)
        }
        if (word === 'if' || word === 'while' || word === 'with') {
          if (code[afterWord] === '(') {
            const afterCond = skipBalanced(code, afterWord, '(', ')')
            let end = scanSingleStatementEnd(code, afterCond, false)
            if (word === 'if') {
              const nextPos = skipWsAndCommentsRaw(code, end)
              if (code.startsWith('else', nextPos) && !isIdentPart(code[nextPos + 4])) {
                end = scanSingleStatementEnd(code, nextPos + 4, false)
              }
            }
            return end
          }
        } else if (word === 'for') {
          let headPos = afterWord
          if (code.startsWith('await', headPos) && !isIdentPart(code[headPos + 5])) {
            headPos = skipWsAndCommentsRaw(code, headPos + 5)
          }
          if (code[headPos] === '(') {
            const afterCond = skipBalanced(code, headPos, '(', ')')
            return scanSingleStatementEnd(code, afterCond, false)
          }
        } else if (word === 'do') {
          const afterBody = scanSingleStatementEnd(code, afterWord, true)
          let p = skipWsAndCommentsRaw(code, afterBody)
          if (code.startsWith('while', p) && !isIdentPart(code[p + 5])) {
            p = skipWsAndCommentsRaw(code, p + 5)
            if (code[p] === '(') {
              p = skipBalanced(code, p, '(', ')')
              const maybeSemi = skipWsAndCommentsRaw(code, p)
              if (code[maybeSemi] === ';') return maybeSemi + 1
              return p
            }
          }
          return afterBody
        } else if (word === 'switch') {
          if (code[afterWord] === '(') {
            const afterCond = skipBalanced(code, afterWord, '(', ')')
            const bracePos = skipWsAndCommentsRaw(code, afterCond)
            if (code[bracePos] === '{') return skipBalanced(code, bracePos, '{', '}')
          }
        } else if (word === 'try') {
          if (code[afterWord] === '{') {
            let p = skipBalanced(code, afterWord, '{', '}')
            let next = skipWsAndCommentsRaw(code, p)
            if (code.startsWith('catch', next) && !isIdentPart(code[next + 5])) {
              next = skipWsAndCommentsRaw(code, next + 5)
              if (code[next] === '(') next = skipWsAndCommentsRaw(code, skipBalanced(code, next, '(', ')'))
              if (code[next] === '{') {
                p = skipBalanced(code, next, '{', '}')
                next = skipWsAndCommentsRaw(code, p)
              }
            }
            if (code.startsWith('finally', next) && !isIdentPart(code[next + 7])) {
              next = skipWsAndCommentsRaw(code, next + 7)
              if (code[next] === '{') p = skipBalanced(code, next, '{', '}')
            }
            return p
          }
        }
      }
      let prevKind = ''
      let prevVal = ''
      let prevWasControlClose = false
      let pendingControl = false
      while (i < len) {
        const ch = code[i]
        if (ch === '\n') {
          const dangling = (prevKind === 'punct' && DANGLING_PUNCT.has(prevVal))
            || (prevKind === 'ident' && DANGLING_KEYWORDS.has(prevVal))
          if (prevKind && !dangling) {
            const nextPos = skipWsAndCommentsRaw(code, i + 1)
            const nextCh = code[nextPos]
            if (!nextCh || (nextCh !== '.' && nextCh !== '(' && nextCh !== '[' && nextCh !== '?' && nextCh !== ':' && nextCh !== '+' && nextCh !== '-' && nextCh !== '*' && nextCh !== '/' && nextCh !== '%' && nextCh !== '&' && nextCh !== '|' && nextCh !== '^' && nextCh !== '=' && nextCh !== ',')) {
              return i
            }
          }
          i += 1
          continue
        }
        if (isWs(ch)) {
          i += 1
          continue
        }
        if (isLineCommentAt(code, i)) {
          i += 2
          while (i < len && code.charCodeAt(i) !== 10) i += 1
          continue
        }
        if (isBlockCommentAt(code, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(code, i)) i += 1
          if (i < len) i += 2
          continue
        }
        if (ch === ';') return i + 1
        if (ch === '}') return i
        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(code, i, ch)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '`') {
          i += 1
          while (i < len) {
            if (code[i] === '\\') {
              i += 2
              continue
            }
            if (code[i] === '`') {
              i += 1
              break
            }
            if (code[i] === '$' && code[i + 1] === '{') {
              i = skipBalanced(code, i + 1, '{', '}')
              continue
            }
            i += 1
          }
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
          const end = scanRegexEnd(code, i)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '(') {
          i = skipBalanced(code, i, '(', ')')
          prevKind = 'punct'
          prevVal = ')'
          prevWasControlClose = pendingControl
          pendingControl = false
          continue
        }
        if (ch === '[') {
          i = skipBalanced(code, i, '[', ']')
          prevKind = 'punct'
          prevVal = ']'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '{') {
          i = skipBalanced(code, i, '{', '}')
          prevKind = 'punct'
          prevVal = '}'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (isIdentStart(ch)) {
          const start = i
          while (i < len && isIdentPart(code[i])) i += 1
          const word = code.slice(start, i)
          const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')
          if (stopBeforeWhile && !isMember && word === 'while' && prevKind) {
            return start
          }
          pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
          prevKind = 'ident'
          prevVal = word
          prevWasControlClose = false
          continue
        }
        if (isDigit(ch)) {
          i += 1
          while (i < len && (isIdentPart(code[i]) || code[i] === '.')) i += 1
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        const multi = matchMultiOp(code, i)
        if (multi) {
          i += multi.length
          prevKind = 'punct'
          prevVal = multi
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        i += 1
        prevKind = 'punct'
        prevVal = ch
        prevWasControlClose = false
        pendingControl = false
      }
      return len
    }

    function looksLikeComponentInit(src, eqEnd) {
      const i = skipWsAndCommentsRaw(src, eqEnd)
      if (i >= src.length) return false
      if (src.startsWith('function', i) && !isIdentPart(src[i + 8])) return true
      if (src.startsWith('async', i) && !isIdentPart(src[i + 5])) return true
      if (src[i] === '(') {
        const afterParen = skipWsAndCommentsRaw(src, skipBalanced(src, i, '(', ')'))
        if (src.startsWith('=>', afterParen)) return true
      }
      if (isIdentStart(src[i])) {
        let j = i
        while (j < src.length && isIdentPart(src[j])) j += 1
        const afterIdent = skipWsAndCommentsRaw(src, j)
        if (src.startsWith('=>', afterIdent)) return true
      }
      return false
    }

    function skipImportStatementRaw(src, start) {
      const len = src.length
      let i = skipWsAndCommentsRaw(src, start + 6)
      if (i >= len) return len
      if (src[i] === '(' || src[i] === '.') return -1
      while (i < len) {
        const ch = src[i]
        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(src, i, ch)
          if (end < 0) return len
          i = end
          while (i < len && (src[i] === ' ' || src[i] === '\t')) i += 1
          if (src[i] === ';') i += 1
          return i
        }
        if (ch === ';') return i + 1
        if (ch === '{') {
          i = skipBalanced(src, i, '{', '}')
          continue
        }
        if (isLineCommentAt(src, i)) {
          i += 2
          while (i < len && src.charCodeAt(i) !== 10) i += 1
          continue
        }
        if (isBlockCommentAt(src, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(src, i)) i += 1
          if (i < len) i += 2
          continue
        }
        i += 1
      }
      return i
    }

    function prescanSource(src) {
      const localComponents = new Set()
      const topLevelComponents = []
      const topLevelSet = new Set()
      let titleDirective = ''
      let sawCode = false
      const len = src.length
      let i = 0
      let braceDepth = 0
      let parenDepth = 0
      let prevKind = ''
      let prevVal = ''
      let prevWasControlClose = false
      const parenStack = []
      let pendingControl = false

      while (i < len) {
        const ch = src[i]
        if (isWs(ch)) {
          i += 1
          continue
        }
        if (isLineCommentAt(src, i)) {
          const bodyStart = i + 2
          let end = bodyStart
          while (end < len && src.charCodeAt(end) !== 10) end += 1
          if (!sawCode && !titleDirective) {
            const m = /^\s*@title\s+(.+?)\s*$/.exec(src.slice(bodyStart, end))
            if (m) titleDirective = m[1]
          }
          i = end
          continue
        }
        if (isBlockCommentAt(src, i)) {
          i += 2
          while (i < len && !isBlockCommentEndAt(src, i)) i += 1
          if (i < len) i += 2
          continue
        }
        sawCode = true

        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(src, i, ch)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '`') {
          i += 1
          while (i < len) {
            if (src[i] === '\\') {
              i += 2
              continue
            }
            if (src[i] === '`') {
              i += 1
              break
            }
            if (src[i] === '$' && src[i + 1] === '{') {
              i = skipBalanced(src, i + 1, '{', '}')
              continue
            }
            i += 1
          }
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
          const end = scanRegexEnd(src, i)
          i = end < 0 ? len : end
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (isIdentStart(ch)) {
          let j = i + 1
          while (j < len && isIdentPart(src[j])) j += 1
          const word = src.slice(i, j)
          const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')

          if (!isMember && braceDepth === 0 && parenDepth === 0 && word === 'import') {
            const afterImport = skipImportStatementRaw(src, i)
            if (afterImport > 0) {
              i = afterImport
              prevKind = 'punct'
              prevVal = ';'
              prevWasControlClose = false
              pendingControl = false
              continue
            }
          }

          if (!isMember && (word === 'function' || word === 'class')) {
            let k = skipWsAndCommentsRaw(src, j)
            if (word === 'function' && src[k] === '*') k = skipWsAndCommentsRaw(src, k + 1)
            if (isIdentStart(src[k])) {
              let nEnd = k + 1
              while (nEnd < len && isIdentPart(src[nEnd])) nEnd += 1
              const name = src.slice(k, nEnd)
              const afterName = skipWsAndCommentsRaw(src, nEnd)
              if (isUpper(name[0]) && (word === 'class' ? (src[afterName] === '{' || src.startsWith('extends', afterName)) : src[afterName] === '(')) {
                localComponents.add(name)
                if (braceDepth === 0 && parenDepth === 0 && !topLevelSet.has(name)) {
                  topLevelSet.add(name)
                  topLevelComponents.push(name)
                }
              }
            }
          } else if (!isMember && (word === 'const' || word === 'let' || word === 'var')) {
            const k = skipWsAndCommentsRaw(src, j)
            if (isIdentStart(src[k])) {
              let nEnd = k + 1
              while (nEnd < len && isIdentPart(src[nEnd])) nEnd += 1
              const name = src.slice(k, nEnd)
              const afterName = skipWsAndCommentsRaw(src, nEnd)
              if (isUpper(name[0]) && src[afterName] === '=') {
                const isCompFn = looksLikeComponentInit(src, afterName + 1)
                if (isCompFn || !isAllCapsConst(name)) {
                  localComponents.add(name)
                }
                if (isCompFn && braceDepth === 0 && parenDepth === 0 && !topLevelSet.has(name)) {
                  topLevelSet.add(name)
                  topLevelComponents.push(name)
                }
              }
            }
          }

          pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
          prevKind = 'ident'
          prevVal = word
          prevWasControlClose = false
          i = j
          continue
        }

        if (isDigit(ch)) {
          let j = i + 1
          while (j < len && (isIdentPart(src[j]) || src[j] === '.')) j += 1
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          i = j
          continue
        }

        if (ch === '(') {
          parenStack.push(pendingControl)
          pendingControl = false
          parenDepth += 1
          prevKind = 'punct'
          prevVal = '('
          prevWasControlClose = false
          i += 1
          continue
        }
        if (ch === ')') {
          const wasCtrl = parenStack.length > 0 ? parenStack.pop() : false
          if (parenDepth > 0) parenDepth -= 1
          prevKind = 'punct'
          prevVal = ')'
          prevWasControlClose = wasCtrl
          pendingControl = false
          i += 1
          continue
        }
        if (ch === '{') {
          braceDepth += 1
          prevKind = 'punct'
          prevVal = '{'
          prevWasControlClose = false
          pendingControl = false
          i += 1
          continue
        }
        if (ch === '}') {
          if (braceDepth > 0) braceDepth -= 1
          prevKind = 'punct'
          prevVal = '}'
          prevWasControlClose = false
          pendingControl = false
          i += 1
          continue
        }

        const multi = matchMultiOp(src, i)
        if (multi) {
          prevKind = 'punct'
          prevVal = multi
          prevWasControlClose = false
          pendingControl = false
          i += multi.length
          continue
        }

        prevKind = 'punct'
        prevVal = ch
        prevWasControlClose = false
        pendingControl = false
        i += 1
      }

      return { localComponents, topLevelComponents, titleDirective }
    }

    function createCompileError(message, line) {
      const err = new Error(message)
      err.compileLine = line
      return err
    }

    const TRUNCATED_TOKEN = { __truncated: true }

    function createParser(src, streaming, prescan) {
      const len = src.length
      let pos = 0
      let line = 1
      let repaired = false
      let title = prescan.titleDirective || ''
      const titleFromDirective = Boolean(prescan.titleDirective)
      const stateKeys = []
      const stateKeySet = new Set()
      const localComponents = prescan.localComponents
      const topLevelComponents = prescan.topLevelComponents
      const usedJsxComponents = new Set()
      let defaultExportName = ''
      let hasTopLevelReturn = false
      let topJsxCount = 0

      function recordStateKey(k) {
        if (k && !stateKeySet.has(k)) {
          stateKeySet.add(k)
          stateKeys.push(k)
        }
      }

      function fail(msg, errLine) {
        throw createCompileError(msg, errLine || line)
      }

      function skipTrivia(preserveNewlines) {
        let out = ''
        let sawNewline = false
        while (pos < len) {
          const ch = src[pos]
          if (isWs(ch)) {
            if (ch === '\n') {
              line += 1
              sawNewline = true
            }
            if (preserveNewlines) out += ch
            pos += 1
          } else if (isLineCommentAt(src, pos)) {
            pos += 2
            while (pos < len && src.charCodeAt(pos) !== 10) pos += 1
          } else if (isBlockCommentAt(src, pos)) {
            const startLine = line
            pos += 2
            let closed = false
            while (pos < len) {
              if (isBlockCommentEndAt(src, pos)) {
                pos += 2
                closed = true
                break
              }
              if (src.charCodeAt(pos) === 10) {
                line += 1
                sawNewline = true
                if (preserveNewlines) out += '\n'
              }
              pos += 1
            }
            if (!closed) {
              if (streaming) {
                repaired = true
              } else {
                fail('Unterminated block comment', startLine)
              }
            } else if (preserveNewlines) {
              out += ' '
            }
          } else {
            break
          }
        }
        return { text: out, sawNewline }
      }

      function parseStringLiteral(quote, allowTruncate) {
        const start = pos
        const startLine = line
        pos += 1
        while (pos < len) {
          const ch = src[pos]
          if (ch === '\\') {
            if (pos + 1 >= len) {
              pos = len
              if (allowTruncate) {
                repaired = true
                return TRUNCATED_TOKEN
              }
              fail('Unterminated string literal', startLine)
            }
            if (src.charCodeAt(pos + 1) === 10) line += 1
            pos += 2
            continue
          }
          if (ch === quote) {
            pos += 1
            return src.slice(start, pos)
          }
          if (ch === '\n') {
            if (allowTruncate) {
              repaired = true
              return TRUNCATED_TOKEN
            }
            fail('Unterminated string literal', startLine)
          }
          pos += 1
        }
        if (allowTruncate) {
          repaired = true
          return TRUNCATED_TOKEN
        }
        fail('Unterminated string literal', startLine)
      }

      function parseRegexLiteral(allowTruncate) {
        const start = pos
        const startLine = line
        pos += 1
        let inClass = false
        while (pos < len) {
          const ch = src[pos]
          if (ch === '\\') {
            if (pos + 1 >= len) {
              pos = len
              if (allowTruncate) {
                repaired = true
                return TRUNCATED_TOKEN
              }
              fail('Unterminated regular expression', startLine)
            }
            pos += 2
            continue
          }
          if (ch === '\n') {
            if (allowTruncate) {
              repaired = true
              return TRUNCATED_TOKEN
            }
            fail('Unterminated regular expression', startLine)
          }
          if (ch === '[') {
            inClass = true
          } else if (ch === ']') {
            inClass = false
          } else if (ch === '/' && !inClass) {
            pos += 1
            while (pos < len && isIdentPart(src[pos])) pos += 1
            return src.slice(start, pos)
          }
          pos += 1
        }
        if (allowTruncate) {
          repaired = true
          return TRUNCATED_TOKEN
        }
        fail('Unterminated regular expression', startLine)
      }

      function parseTemplateLiteral(allowTruncate) {
        const startLine = line
        let out = '`'
        pos += 1
        while (pos < len) {
          const ch = src[pos]
          if (ch === '\\') {
            if (pos + 1 >= len) {
              pos = len
              if (allowTruncate) {
                repaired = true
                return TRUNCATED_TOKEN
              }
              fail('Unterminated template literal', startLine)
            }
            if (src.charCodeAt(pos + 1) === 10) line += 1
            out += src.slice(pos, pos + 2)
            pos += 2
            continue
          }
          if (ch === '`') {
            out += '`'
            pos += 1
            return out
          }
          if (ch === '$' && src[pos + 1] === '{') {
            out += '${'
            pos += 2
            const expr = parseJsSegment('}', false, allowTruncate)
            if (expr === TRUNCATED_TOKEN) return TRUNCATED_TOKEN
            out += expr + '}'
            continue
          }
          if (ch === '\n') line += 1
          out += ch
          pos += 1
        }
        if (allowTruncate) {
          repaired = true
          return TRUNCATED_TOKEN
        }
        fail('Unterminated template literal', startLine)
      }

      function parseNumberLiteral() {
        const start = pos
        if (src[pos] === '0' && (src[pos + 1] === 'x' || src[pos + 1] === 'X' || src[pos + 1] === 'b' || src[pos + 1] === 'B' || src[pos + 1] === 'o' || src[pos + 1] === 'O')) {
          pos += 2
          while (pos < len && (isIdentPart(src[pos]))) pos += 1
          return src.slice(start, pos)
        }
        while (pos < len && (isDigit(src[pos]) || src[pos] === '_')) pos += 1
        if (src[pos] === '.' && isDigit(src[pos + 1])) {
          pos += 1
          while (pos < len && (isDigit(src[pos]) || src[pos] === '_')) pos += 1
        }
        if (src[pos] === 'e' || src[pos] === 'E') {
          pos += 1
          if (src[pos] === '+' || src[pos] === '-') pos += 1
          while (pos < len && (isDigit(src[pos]) || src[pos] === '_')) pos += 1
        }
        if (src[pos] === 'n') pos += 1
        return src.slice(start, pos)
      }

      function parseJsxAttrString(quote) {
        const startLine = line
        pos += 1
        const start = pos
        while (pos < len) {
          const ch = src[pos]
          if (ch === quote) {
            const raw = src.slice(start, pos)
            pos += 1
            return decodeHtmlEntities(raw)
          }
          if (ch === '\n') line += 1
          pos += 1
        }
        if (streaming) {
          repaired = true
          return TRUNCATED_TOKEN
        }
        fail('Unterminated JSX attribute string', startLine)
      }

      function parseJsxTagName() {
        const start = pos
        if (!isIdentStart(src[pos])) return ''
        while (pos < len && isIdentPart(src[pos])) pos += 1
        while (pos < len && src[pos] === '.' && isIdentStart(src[pos + 1])) {
          pos += 1
          while (pos < len && isIdentPart(src[pos])) pos += 1
        }
        return src.slice(start, pos)
      }

      function formatJsxTagRef(tagName) {
        if (!tagName) return '__rt.Fragment'
        const dotIdx = tagName.indexOf('.')
        const root = dotIdx === -1 ? tagName : tagName.slice(0, dotIdx)
        if (isUpper(root[0])) {
          usedJsxComponents.add(root)
          if (localComponents.has(root)) return tagName
          return JSON.stringify(tagName)
        }
        return JSON.stringify(tagName)
      }

      function buildPropsCode(entries) {
        if (entries.length === 0) return 'null'
        let hasSpread = false
        for (let i = 0; i < entries.length; i += 1) {
          if (entries[i].spread) {
            hasSpread = true
            break
          }
        }
        if (!hasSpread) {
          const parts = entries.map(e => `${JSON.stringify(e.key)}: ${e.val}`)
          return `{ ${parts.join(', ')} }`
        }
        const chunks = []
        let regular = []
        for (let i = 0; i < entries.length; i += 1) {
          const e = entries[i]
          if (e.spread) {
            if (regular.length > 0) {
              chunks.push(`{ ${regular.join(', ')} }`)
              regular = []
            }
            chunks.push(`(${e.val})`)
          } else {
            regular.push(`${JSON.stringify(e.key)}: ${e.val}`)
          }
        }
        if (regular.length > 0) {
          chunks.push(`{ ${regular.join(', ')} }`)
        }
        return `Object.assign({}, ${chunks.join(', ')})`
      }

      function parseJsxElement(inChildContext) {
        const openLine = line
        pos += 1
        if (pos >= len) {
          if (streaming) {
            repaired = true
            return inChildContext ? null : 'null'
          }
          fail('Unexpected end of JSX tag', openLine)
        }

        let isFragment = false
        let tagName = ''
        if (src[pos] === '>') {
          isFragment = true
          pos += 1
        } else {
          tagName = parseJsxTagName()
          if (!tagName) {
            if (streaming) {
              repaired = true
              pos = len
              return inChildContext ? null : 'null'
            }
            fail('Expected JSX tag name', openLine)
          }
        }

        const propEntries = []
        let selfClosing = false
        let cardTitleCandidate = ''

        if (!isFragment) {
          while (true) {
            skipTrivia(false)
            if (pos >= len) {
              if (streaming) {
                repaired = true
                return inChildContext ? null : 'null'
              }
              fail(`Unclosed JSX opening tag <${tagName}>`, openLine)
            }
            if (src[pos] === '>') {
              pos += 1
              break
            }
            if (src[pos] === '/') {
              if (pos + 1 >= len) {
                if (streaming) {
                  repaired = true
                  pos = len
                  return inChildContext ? null : 'null'
                }
                fail(`Unclosed JSX opening tag <${tagName}>`, openLine)
              }
              if (src[pos + 1] === '>') {
                pos += 2
                selfClosing = true
                break
              }
              fail(`Unexpected '/' in JSX tag <${tagName}>`, line)
            }
            if (src[pos] === '{') {
              pos += 1
              skipTrivia(false)
              if (pos >= len) {
                if (streaming) {
                  repaired = true
                  return inChildContext ? null : 'null'
                }
                fail(`Unclosed spread attribute in <${tagName}>`, line)
              }
              if (!src.startsWith('...', pos)) {
                if (streaming && pos + 3 >= len) {
                  repaired = true
                  pos = len
                  return inChildContext ? null : 'null'
                }
                fail(`Expected '...' in JSX spread attribute on <${tagName}>`, line)
              }
              pos += 3
              const spreadExpr = parseJsSegment('}', false, streaming)
              if (spreadExpr === TRUNCATED_TOKEN) {
                return inChildContext ? null : 'null'
              }
              if (!spreadExpr.trim()) {
                if (streaming) {
                  repaired = true
                  pos = len
                  return inChildContext ? null : 'null'
                }
                fail(`Empty JSX spread attribute on <${tagName}>`, line)
              }
              propEntries.push({ spread: true, val: spreadExpr.trim() })
              continue
            }

            if (!isIdentStart(src[pos])) {
              if (streaming) {
                repaired = true
                pos = len
                return inChildContext ? null : 'null'
              }
              fail(`Unexpected character '${src[pos]}' in JSX tag <${tagName}>`, line)
            }

            const attrStart = pos
            while (pos < len && isJsxAttrPart(src[pos])) pos += 1
            const attrName = src.slice(attrStart, pos)
            skipTrivia(false)

            if (pos >= len) {
              if (streaming) {
                repaired = true
                return inChildContext ? null : 'null'
              }
              fail(`Unclosed JSX opening tag <${tagName}>`, openLine)
            }

            if (src[pos] === '=') {
              pos += 1
              skipTrivia(false)
              if (pos >= len) {
                if (streaming) {
                  repaired = true
                  return inChildContext ? null : 'null'
                }
                fail(`Missing attribute value for '${attrName}' on <${tagName}>`, line)
              }
              const vch = src[pos]
              if (vch === '"' || vch === "'") {
                const decoded = parseJsxAttrString(vch)
                if (decoded === TRUNCATED_TOKEN) {
                  return inChildContext ? null : 'null'
                }
                if (tagName === 'Card' && attrName === 'title' && !cardTitleCandidate && decoded.trim()) {
                  cardTitleCandidate = decoded.trim()
                }
                propEntries.push({ spread: false, key: attrName, val: JSON.stringify(decoded) })
              } else if (vch === '{') {
                pos += 1
                const exprCode = parseJsSegment('}', false, streaming)
                if (exprCode === TRUNCATED_TOKEN) {
                  return inChildContext ? null : 'null'
                }
                const trimmed = exprCode.trim()
                if (!trimmed) {
                  if (streaming) {
                    repaired = true
                    pos = len
                    return inChildContext ? null : 'null'
                  }
                  fail(`Empty attribute expression for '${attrName}' on <${tagName}>`, line)
                }
                if (tagName === 'Card' && attrName === 'title' && !cardTitleCandidate) {
                  const litMatch = /^(['"])((?:\\.|[^\\])*)\1$/.exec(trimmed)
                  if (litMatch) {
                    try {
                      const parsed = JSON.parse(litMatch[1] === '"' ? trimmed : `"${litMatch[2].replace(/"/g, '\\"')}"`)
                      if (typeof parsed === 'string' && parsed.trim()) cardTitleCandidate = parsed.trim()
                    } catch {}
                  }
                }
                propEntries.push({ spread: false, key: attrName, val: `(${trimmed})` })
              } else {
                if (streaming) {
                  repaired = true
                  pos = len
                  return inChildContext ? null : 'null'
                }
                fail(`Invalid attribute value for '${attrName}' on <${tagName}>`, line)
              }
            } else {
              propEntries.push({ spread: false, key: attrName, val: 'true' })
            }
          }
        }

        if (!titleFromDirective && !title && cardTitleCandidate) {
          title = cardTitleCandidate
        }

        const children = []
        let headingText = ''

        if (!selfClosing) {
          while (true) {
            if (pos >= len) {
              if (streaming) {
                repaired = true
                break
              }
              fail(`Unclosed JSX element <${isFragment ? '' : tagName}>`, openLine)
            }
            const ch = src[pos]
            if (ch === '<') {
              if (pos + 1 >= len) {
                if (streaming) {
                  repaired = true
                  pos = len
                  break
                }
                fail(`Unclosed JSX element <${isFragment ? '' : tagName}>`, openLine)
              }
              if (src[pos + 1] === '/') {
                const closeLine = line
                pos += 2
                skipTrivia(false)
                if (pos >= len) {
                  if (streaming) {
                    repaired = true
                    break
                  }
                  fail(`Unclosed JSX closing tag for <${isFragment ? '' : tagName}>`, closeLine)
                }
                let closeName = ''
                if (src[pos] !== '>') {
                  closeName = parseJsxTagName()
                  skipTrivia(false)
                }
                if (pos >= len) {
                  if (streaming) {
                    repaired = true
                    break
                  }
                  fail(`Unclosed JSX closing tag </${closeName}>`, closeLine)
                }
                if (src[pos] !== '>') {
                  if (streaming) {
                    repaired = true
                    pos = len
                    break
                  }
                  fail(`Expected '>' in closing tag </${closeName}>`, closeLine)
                }
                pos += 1
                const expected = isFragment ? '' : tagName
                if (closeName !== expected) {
                  fail(`Mismatched closing tag </${closeName}> (expected </${expected}>)`, closeLine)
                }
                break
              }

              const childNode = parseJsxElement(true)
              if (childNode !== null) {
                children.push(childNode)
              }
              continue
            }

            if (ch === '{') {
              pos += 1
              const childExpr = parseJsSegment('}', false, streaming)
              if (childExpr === TRUNCATED_TOKEN) {
                repaired = true
                break
              }
              const trimmed = childExpr.trim()
              if (trimmed) {
                children.push(`(${trimmed})`)
              }
              continue
            }

            const textStart = pos
            while (pos < len && src[pos] !== '<' && src[pos] !== '{') {
              if (src.charCodeAt(pos) === 10) line += 1
              pos += 1
            }
            const cleaned = cleanJsxText(src.slice(textStart, pos))
            if (cleaned) {
              if (tagName === 'Heading' && !headingText) headingText = cleaned.trim()
              children.push(JSON.stringify(cleaned))
            }
          }
        }

        if (!titleFromDirective && !title && tagName === 'Heading' && headingText) {
          title = headingText
        }

        const tagRef = formatJsxTagRef(isFragment ? '' : tagName)
        const propsCode = buildPropsCode(propEntries)
        if (children.length === 0) {
          return `__rt.h(${tagRef}, ${propsCode})`
        }
        return `__rt.h(${tagRef}, ${propsCode}, ${children.join(', ')})`
      }

      function tryReadHookCall(hookKey, hookKeyKind, allowTruncate) {
        const savedPos = pos
        const savedLine = line
        const trivia = skipTrivia(true)
        if (pos >= len || !isIdentStart(src[pos])) {
          pos = savedPos
          line = savedLine
          return null
        }
        const idStart = pos
        while (pos < len && isIdentPart(src[pos])) pos += 1
        let name = src.slice(idStart, pos)
        if (name === 'React') {
          skipTrivia(false)
          if (src[pos] === '.') {
            pos += 1
            skipTrivia(false)
            const mStart = pos
            while (pos < len && isIdentPart(src[pos])) pos += 1
            name = src.slice(mStart, pos)
          } else {
            pos = savedPos
            line = savedLine
            return null
          }
        }
        if (name !== 'useState' && name !== 'useReducer' && name !== 'useRef') {
          pos = savedPos
          line = savedLine
          return null
        }
        skipTrivia(false)
        if (src[pos] !== '(') {
          pos = savedPos
          line = savedLine
          return null
        }
        pos += 1
        const argsCode = parseJsSegment(')', false, allowTruncate)
        if (argsCode === TRUNCATED_TOKEN) return TRUNCATED_TOKEN

        let resolvedKey = null
        if (name === 'useRef') {
          if (hookKeyKind === 'scalar' && hookKey) resolvedKey = hookKey
        } else if (hookKeyKind === 'array' && hookKey) {
          resolvedKey = hookKey
        }
        if (resolvedKey) recordStateKey(resolvedKey)
        const keyLit = resolvedKey ? JSON.stringify(resolvedKey) : 'null'
        const trimmedArgs = argsCode.trim()

        if (name === 'useReducer') {
          return `${trivia.text}__rt.useReducer(${keyLit}${trimmedArgs ? ', ' + trimmedArgs : ''})`
        }
        return `${trivia.text}__rt.${name}(${keyLit}, ${trimmedArgs || 'undefined'})`
      }

      function peekArrayDestructFirstIdent() {
        let i = skipWsAndCommentsRaw(src, pos + 1)
        if (i >= len || !isIdentStart(src[i])) return null
        const start = i
        while (i < len && isIdentPart(src[i])) i += 1
        return src.slice(start, i)
      }

      function skipImportStatement() {
        const startPos = pos
        const after = skipImportStatementRaw(src, startPos - 6)
        if (after < 0) return false
        const newlines = countNewlines(src, pos, after)
        line += newlines
        pos = after
        return true
      }

      function isIncompleteStatementTail(prevKind, prevVal, sawTokens) {
        if (!sawTokens) return false
        if (prevKind === 'punct' && DANGLING_PUNCT.has(prevVal)) return true
        if (prevKind === 'ident' && DANGLING_KEYWORDS.has(prevVal)) return true
        return false
      }

      function parseJsSegment(stopChar, isTopLevel, dropOnEof) {
        let out = ''
        let prevKind = ''
        let prevVal = ''
        let prevWasControlClose = false
        let pendingControl = false
        let atStmtStart = isTopLevel || stopChar === '}'
        let stmtStartOutLen = 0
        let stmtOpenDelimCount = 0
        let stmtSawTokens = false
        const parenStack = []
        const openDelims = []
        let inVarDecl = false
        let varDeclStage = ''
        let varHookKey = null
        let varHookKeyKind = null
        let afterDeclKeyword = false
        let pendingExport = false
        let pendingExportDefault = false

        function markStmtBoundary() {
          atStmtStart = true
          stmtStartOutLen = out.length
          stmtOpenDelimCount = openDelims.length
          stmtSawTokens = false
          inVarDecl = false
          varDeclStage = ''
          varHookKey = null
          varHookKeyKind = null
          afterDeclKeyword = false
          pendingExport = false
          pendingExportDefault = false
        }

        function rollbackStmtAndClose() {
          out = out.slice(0, stmtStartOutLen)
          openDelims.length = stmtOpenDelimCount
          while (openDelims.length > 0) {
            const d = openDelims.pop()
            out += d === '(' ? ')' : d === '[' ? ']' : '}'
          }
          return out
        }

        while (true) {
          const trivia = skipTrivia(true)
          const hadNewline = trivia.sawNewline

          if (pos >= len) {
            if (stopChar) {
              if (dropOnEof) {
                repaired = true
                return TRUNCATED_TOKEN
              }
              if (!streaming) {
                fail(`Unexpected end of input (expected '${stopChar}')`, line)
              }
              repaired = true
            }
            if (streaming) {
              if (openDelims.length > 0 || isIncompleteStatementTail(prevKind, prevVal, stmtSawTokens)) {
                repaired = true
                if (isIncompleteStatementTail(prevKind, prevVal, stmtSawTokens)) {
                  return rollbackStmtAndClose()
                }
                while (openDelims.length > 0) {
                  const d = openDelims.pop()
                  out += d === '(' ? ')' : d === '[' ? ']' : '}'
                }
              }
              return out
            }
            if (openDelims.length > 0) {
              const unclosed = openDelims[openDelims.length - 1]
              fail(`Unclosed '${unclosed}'`, line)
            }
            out += trivia.text
            return out
          }

          const ch = src[pos]

          if (stopChar && openDelims.length === 0 && ch === stopChar) {
            out += trivia.text
            pos += 1
            return out
          }

          const atZeroDepth = openDelims.length === 0
          const exprStart = canStartExprAfter(prevKind, prevVal, prevWasControlClose)

          if (atZeroDepth && hadNewline && !exprStart && stmtSawTokens && (isTopLevel || stopChar === '}')) {
            if (ch !== '.' && ch !== '(' && ch !== '[' && ch !== '?' && ch !== ':' && ch !== '+' && ch !== '-' && ch !== '*' && ch !== '/' && ch !== '%' && ch !== '&' && ch !== '|' && ch !== '^' && ch !== '=' && ch !== '!' && ch !== ',' && ch !== ';') {
              const isJsxAtNewline = ch === '<' && looksLikeJsxOpen(src, pos, streaming, false)
              if (ch !== '<' || isJsxAtNewline) {
                if (inVarDecl && varDeclStage === 'init') {
                  inVarDecl = false
                  varDeclStage = ''
                  varHookKey = null
                  varHookKeyKind = null
                }
                if (isTopLevel && isJsxAtNewline) {
                  out += trivia.text
                  markStmtBoundary()
                } else if (isIdentStart(ch)) {
                  const wEnd = (() => {
                    let k = pos
                    while (k < len && isIdentPart(src[k])) k += 1
                    return k
                  })()
                  const nextWord = src.slice(pos, wEnd)
                  if (nextWord !== 'in' && nextWord !== 'instanceof' && nextWord !== 'of' && nextWord !== 'else' && nextWord !== 'catch' && nextWord !== 'finally' && nextWord !== 'while') {
                    out += trivia.text
                    markStmtBoundary()
                  } else {
                    out += trivia.text
                  }
                } else {
                  out += trivia.text
                }
              } else {
                out += trivia.text
              }
            } else {
              out += trivia.text
            }
          } else {
            out += trivia.text
          }

          if (ch === '<') {
            const allowJsx = exprStart || (isTopLevel && atZeroDepth && atStmtStart)
            if (allowJsx && looksLikeJsxOpen(src, pos, streaming, exprStart)) {
              const isBareTopJsx = isTopLevel && atZeroDepth && atStmtStart && !pendingExportDefault
              const jsxCode = parseJsxElement(false)
              if (pendingExportDefault) {
                defaultExportName = '__LiveUiDefault'
                out += `const __LiveUiDefault = ${jsxCode};`
                markStmtBoundary()
                prevKind = 'punct'
                prevVal = ';'
                prevWasControlClose = false
                continue
              }
              if (isBareTopJsx) {
                const varName = `__jsx_${topJsxCount}`
                topJsxCount += 1
                out += `const ${varName} = ${jsxCode};`
                markStmtBoundary()
                prevKind = 'punct'
                prevVal = ';'
                prevWasControlClose = false
                continue
              }
              out += jsxCode
              stmtSawTokens = true
              atStmtStart = false
              prevKind = 'jsx'
              prevVal = ''
              prevWasControlClose = false
              pendingControl = false
              continue
            }
          }

          if (ch === '"' || ch === "'") {
            const lit = parseStringLiteral(ch, streaming || dropOnEof)
            if (lit === TRUNCATED_TOKEN) {
              if (dropOnEof) return TRUNCATED_TOKEN
              return rollbackStmtAndClose()
            }
            out += lit
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'lit'
            prevVal = ''
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === '`') {
            const tpl = parseTemplateLiteral(streaming || dropOnEof)
            if (tpl === TRUNCATED_TOKEN) {
              if (dropOnEof) return TRUNCATED_TOKEN
              return rollbackStmtAndClose()
            }
            out += tpl
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'lit'
            prevVal = ''
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
            const re = parseRegexLiteral(streaming || dropOnEof)
            if (re === TRUNCATED_TOKEN) {
              if (dropOnEof) return TRUNCATED_TOKEN
              return rollbackStmtAndClose()
            }
            out += re
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'lit'
            prevVal = ''
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (isDigit(ch) || (ch === '.' && isDigit(src[pos + 1]))) {
            const num = parseNumberLiteral()
            out += num
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'lit'
            prevVal = ''
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (isIdentStart(ch)) {
            const idStart = pos
            while (pos < len && isIdentPart(src[pos])) pos += 1
            const word = src.slice(idStart, pos)
            const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')

            if (!isMember && isTopLevel && atZeroDepth && atStmtStart && word === 'import') {
              if (skipImportStatement()) {
                markStmtBoundary()
                prevKind = 'punct'
                prevVal = ';'
                prevWasControlClose = false
                continue
              }
            }

            if (!isMember && isTopLevel && atZeroDepth && atStmtStart && word === 'export') {
              pendingExport = true
              const afterExp = skipWsAndCommentsRaw(src, pos)
              if (src[afterExp] === '{') {
                const endBrace = skipBalanced(src, afterExp, '{', '}')
                line += countNewlines(src, pos, endBrace)
                pos = endBrace
                if (src[pos] === ';') pos += 1
                markStmtBoundary()
                prevKind = 'punct'
                prevVal = ';'
                prevWasControlClose = false
                continue
              }
              continue
            }

            if (!isMember && pendingExport && word === 'default') {
              pendingExport = false
              pendingExportDefault = true
              continue
            }

            if (pendingExportDefault) {
              if (word === 'function' || word === 'async' || word === 'class') {
                let look = pos
                if (word === 'async') {
                  const nextWStart = skipWsAndCommentsRaw(src, pos)
                  if (src.startsWith('function', nextWStart) && !isIdentPart(src[nextWStart + 8])) {
                    look = nextWStart + 8
                  } else {
                    pendingExportDefault = false
                    defaultExportName = '__LiveUiDefault'
                    out += 'const __LiveUiDefault = async'
                    stmtSawTokens = true
                    atStmtStart = false
                    prevKind = 'ident'
                    prevVal = 'async'
                    continue
                  }
                }
                let nameStart = skipWsAndCommentsRaw(src, look)
                if (word === 'function' && src[nameStart] === '*') {
                  nameStart = skipWsAndCommentsRaw(src, nameStart + 1)
                }
                if (isIdentStart(src[nameStart])) {
                  let nameEnd = nameStart
                  while (nameEnd < len && isIdentPart(src[nameEnd])) nameEnd += 1
                  defaultExportName = src.slice(nameStart, nameEnd)
                  pendingExportDefault = false
                  out += word
                  stmtSawTokens = true
                  atStmtStart = false
                  prevKind = 'ident'
                  prevVal = word
                  continue
                }
                defaultExportName = '__LiveUiDefault'
                pendingExportDefault = false
                if (word === 'class') {
                  out += 'const __LiveUiDefault = class'
                } else {
                  out += `${word} __LiveUiDefault`
                }
                stmtSawTokens = true
                atStmtStart = false
                prevKind = 'ident'
                prevVal = '__LiveUiDefault'
                continue
              }
              defaultExportName = '__LiveUiDefault'
              pendingExportDefault = false
              out += `const __LiveUiDefault = ${word}`
              stmtSawTokens = true
              atStmtStart = false
              prevKind = 'ident'
              prevVal = word
              continue
            }

            if (pendingExport) {
              pendingExport = false
            }

            if (!isMember && isTopLevel && atZeroDepth && word === 'return') {
              hasTopLevelReturn = true
            }

            if (!isMember && (word === 'useState' || word === 'useReducer' || word === 'useRef' || word === 'React')) {
              const savedPos = pos
              const savedLine = line
              pos = idStart
              const hKey = inVarDecl && varDeclStage === 'afterEq' ? varHookKey : null
              const hKind = inVarDecl && varDeclStage === 'afterEq' ? varHookKeyKind : null
              const rewritten = tryReadHookCall(hKey, hKind, streaming || dropOnEof)
              if (rewritten === TRUNCATED_TOKEN) {
                if (dropOnEof) return TRUNCATED_TOKEN
                return rollbackStmtAndClose()
              }
              if (rewritten !== null) {
                out += rewritten
                stmtSawTokens = true
                atStmtStart = false
                if (inVarDecl && varDeclStage === 'afterEq') varDeclStage = 'init'
                prevKind = 'punct'
                prevVal = ')'
                prevWasControlClose = false
                pendingControl = false
                continue
              }
              pos = savedPos
              line = savedLine
            }

            if (!isMember && atZeroDepth && (word === 'const' || word === 'let' || word === 'var')) {
              inVarDecl = true
              varDeclStage = 'lhs'
              varHookKey = null
              varHookKeyKind = null
              afterDeclKeyword = true
            } else if (inVarDecl && atZeroDepth && varDeclStage === 'lhs' && afterDeclKeyword) {
              varHookKey = word
              varHookKeyKind = 'scalar'
              afterDeclKeyword = false
            } else if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') {
              varDeclStage = 'init'
            }

            out += word
            stmtSawTokens = true
            atStmtStart = false
            pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
            prevKind = 'ident'
            prevVal = word
            prevWasControlClose = false
            continue
          }

          if (pendingExportDefault) {
            defaultExportName = '__LiveUiDefault'
            pendingExportDefault = false
            out += 'const __LiveUiDefault = '
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'punct'
            prevVal = '='
          }

          if (ch === '(') {
            if (isTopLevel && atZeroDepth && atStmtStart) {
              const innerStart = skipWsAndCommentsRaw(src, pos + 1)
              if (src[innerStart] === '<' && looksLikeJsxOpen(src, innerStart, streaming, true)) {
                pos += 1
                const parenBody = parseJsSegment(')', false, false)
                if (parenBody === TRUNCATED_TOKEN) {
                  return out
                }
                const varName = `__jsx_${topJsxCount}`
                topJsxCount += 1
                out += `const ${varName} = (${parenBody});`
                markStmtBoundary()
                prevKind = 'punct'
                prevVal = ';'
                prevWasControlClose = false
                continue
              }
            }
            parenStack.push(pendingControl)
            pendingControl = false
            openDelims.push('(')
            if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') varDeclStage = 'init'
            out += '('
            pos += 1
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'punct'
            prevVal = '('
            prevWasControlClose = false
            continue
          }

          if (ch === ')') {
            if (openDelims.length === 0 || openDelims[openDelims.length - 1] !== '(') {
              fail("Unexpected ')'", line)
            }
            openDelims.pop()
            const wasCtrl = parenStack.length > 0 ? parenStack.pop() : false
            out += ')'
            pos += 1
            prevKind = 'punct'
            prevVal = ')'
            prevWasControlClose = wasCtrl
            pendingControl = false
            continue
          }

          if (ch === '[') {
            if (inVarDecl && atZeroDepth && varDeclStage === 'lhs' && afterDeclKeyword) {
              varHookKey = peekArrayDestructFirstIdent()
              varHookKeyKind = varHookKey ? 'array' : null
              afterDeclKeyword = false
            } else if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') {
              varDeclStage = 'init'
            }
            openDelims.push('[')
            out += '['
            pos += 1
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'punct'
            prevVal = '['
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === ']') {
            if (openDelims.length === 0 || openDelims[openDelims.length - 1] !== '[') {
              fail("Unexpected ']'", line)
            }
            openDelims.pop()
            out += ']'
            pos += 1
            prevKind = 'punct'
            prevVal = ']'
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === '{') {
            if (inVarDecl && atZeroDepth && varDeclStage === 'lhs' && afterDeclKeyword) {
              varHookKey = null
              varHookKeyKind = null
              afterDeclKeyword = false
            } else if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') {
              varDeclStage = 'init'
            }
            const isBlockBody = !exprStart || prevWasControlClose || prevVal === '=>' || prevVal === 'try' || prevVal === 'finally' || prevVal === 'else' || prevVal === 'do' || (isTopLevel && atZeroDepth && atStmtStart)
            if (isBlockBody) {
              pos += 1
              const body = parseJsSegment('}', false, dropOnEof)
              if (body === TRUNCATED_TOKEN) {
                if (dropOnEof) return TRUNCATED_TOKEN
                out += '{}'
                while (openDelims.length > 0) {
                  const d = openDelims.pop()
                  out += d === '(' ? ')' : d === '[' ? ']' : '}'
                }
                return out
              }
              out += `{${body}}`
              stmtSawTokens = true
              atStmtStart = isTopLevel && atZeroDepth && prevVal !== '=>'
              if (atStmtStart) markStmtBoundary()
              prevKind = 'punct'
              prevVal = '}'
              prevWasControlClose = false
              pendingControl = false
              continue
            }
            openDelims.push('{')
            out += '{'
            pos += 1
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'punct'
            prevVal = '{'
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === '}') {
            if (openDelims.length === 0 || openDelims[openDelims.length - 1] !== '{') {
              fail("Unexpected '}'", line)
            }
            openDelims.pop()
            out += '}'
            pos += 1
            prevKind = 'punct'
            prevVal = '}'
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === ';') {
            out += ';'
            pos += 1
            if (atZeroDepth) markStmtBoundary()
            prevKind = 'punct'
            prevVal = ';'
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          const multi = matchMultiOp(src, pos)
          if (multi) {
            if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') varDeclStage = 'init'
            out += multi
            pos += multi.length
            stmtSawTokens = true
            atStmtStart = false
            prevKind = 'punct'
            prevVal = multi
            prevWasControlClose = false
            pendingControl = false
            continue
          }

          if (ch === '=' && inVarDecl && atZeroDepth && varDeclStage === 'lhs') {
            varDeclStage = 'afterEq'
          } else if (ch === ',' && inVarDecl && atZeroDepth && varDeclStage === 'init') {
            varDeclStage = 'lhs'
            varHookKey = null
            varHookKeyKind = null
            afterDeclKeyword = true
          } else if (inVarDecl && atZeroDepth && varDeclStage === 'afterEq') {
            varDeclStage = 'init'
          }

          out += ch
          pos += 1
          stmtSawTokens = true
          atStmtStart = false
          prevKind = 'punct'
          prevVal = ch
          prevWasControlClose = false
          pendingControl = false
        }
      }

      function pickRootComponent() {
        if (defaultExportName) return defaultExportName
        for (let i = 0; i < PREFERRED_ROOT_NAMES.length; i += 1) {
          if (topLevelComponents.includes(PREFERRED_ROOT_NAMES[i])) {
            return PREFERRED_ROOT_NAMES[i]
          }
        }
        const unusedRoots = topLevelComponents.filter(name => !usedJsxComponents.has(name))
        if (unusedRoots.length > 0) return unusedRoots[0]
        if (topLevelComponents.length > 0) return topLevelComponents[topLevelComponents.length - 1]
        return ''
      }

      return {
        run() {
          const transformed = parseJsSegment('', true, false)
          let footer = ''
          if (!hasTopLevelReturn) {
            if (topJsxCount === 1) {
              footer = '\nreturn __jsx_0;'
            } else if (topJsxCount > 1) {
              const refs = []
              for (let i = 0; i < topJsxCount; i += 1) refs.push(`__jsx_${i}`)
              footer = `\nreturn __rt.h(__rt.Fragment, null, ${refs.join(', ')});`
            } else {
              const rootComp = pickRootComponent()
              if (rootComp) {
                footer = `\nreturn typeof ${rootComp} === "function" ? __rt.h(${rootComp}, null) : ${rootComp};`
              } else {
                footer = '\nreturn null;'
              }
            }
          }
          return {
            body: transformed + footer,
            repaired,
            stateKeys,
            title,
          }
        },
      }
    }

    function injectLoopGuards(code) {
      const len = code.length
      let out = ''
      let i = 0
      let prevKind = ''
      let prevVal = ''
      let prevWasControlClose = false
      let pendingControl = false
      const parenStack = []
      const braceStack = []
      let skipNextWhile = false

      while (i < len) {
        const ch = code[i]
        if (isWs(ch)) {
          out += ch
          i += 1
          continue
        }
        if (isLineCommentAt(code, i)) {
          const start = i
          i += 2
          while (i < len && code.charCodeAt(i) !== 10) i += 1
          out += code.slice(start, i)
          continue
        }
        if (isBlockCommentAt(code, i)) {
          const start = i
          i += 2
          while (i < len && !isBlockCommentEndAt(code, i)) i += 1
          if (i < len) i += 2
          out += code.slice(start, i)
          continue
        }
        if (ch === '"' || ch === "'") {
          const end = scanStringEnd(code, i, ch)
          const stop = end < 0 ? len : end
          out += code.slice(i, stop)
          i = stop
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '`') {
          let segStart = i
          let closed = false
          i += 1
          while (i < len) {
            if (code[i] === '\\') {
              i += 2
              continue
            }
            if (code[i] === '`') {
              i += 1
              out += code.slice(segStart, i)
              closed = true
              break
            }
            if (code[i] === '$' && code[i + 1] === '{') {
              const exprStart = i + 2
              const exprEnd = skipBalanced(code, i + 1, '{', '}')
              out += code.slice(segStart, exprStart)
              const hasClose = exprEnd > exprStart && code[exprEnd - 1] === '}'
              out += injectLoopGuards(code.slice(exprStart, hasClose ? exprEnd - 1 : exprEnd))
              if (hasClose) out += '}'
              i = exprEnd
              segStart = i
              continue
            }
            i += 1
          }
          if (!closed && segStart < len) {
            out += code.slice(segStart, len)
          }
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '/' && canStartRegex(prevKind, prevVal, prevWasControlClose)) {
          const end = scanRegexEnd(code, i)
          const stop = end < 0 ? len : end
          out += code.slice(i, stop)
          i = stop
          prevKind = 'lit'
          prevVal = ''
          prevWasControlClose = false
          pendingControl = false
          continue
        }

        if (isIdentStart(ch)) {
          const start = i
          while (i < len && isIdentPart(code[i])) i += 1
          const word = code.slice(start, i)
          const isMember = prevKind === 'punct' && (prevVal === '.' || prevVal === '?.')
          const nextNonWs = skipWsAndCommentsRaw(code, i)
          const isPropKey = code[nextNonWs] === ':' && prevKind === 'punct' && (prevVal === '{' || prevVal === ',')

          if (!isMember && !isPropKey && word === 'do') {
            if (code[nextNonWs] === '{') {
              out += code.slice(start, nextNonWs + 1)
              out += ' __rt.tick();'
              braceStack.push('do')
              i = nextNonWs + 1
              prevKind = 'punct'
              prevVal = '{'
              prevWasControlClose = false
              pendingControl = false
              continue
            }
            if (nextNonWs < len) {
              const stmtEnd = scanSingleStatementEnd(code, nextNonWs, true)
              const bodyCode = injectLoopGuards(code.slice(nextNonWs, stmtEnd))
              const needsSemi = bodyCode.trimEnd().length > 0 && !/[;}]$/.test(bodyCode.trimEnd())
              out += `${word} { __rt.tick(); ${bodyCode}${needsSemi ? ';' : ''} }`
              skipNextWhile = true
              i = stmtEnd
              prevKind = 'punct'
              prevVal = '}'
              prevWasControlClose = false
              pendingControl = false
              continue
            }
          }

          if (!isMember && !isPropKey && (word === 'for' || word === 'while')) {
            if (word === 'while' && skipNextWhile) {
              skipNextWhile = false
              out += word
              prevKind = 'ident'
              prevVal = word
              prevWasControlClose = false
              pendingControl = true
              continue
            }
            skipNextWhile = false
            let headPos = nextNonWs
            if (word === 'for' && code.startsWith('await', headPos) && !isIdentPart(code[headPos + 5])) {
              headPos = skipWsAndCommentsRaw(code, headPos + 5)
            }
            if (code[headPos] === '(') {
              const afterParen = skipBalanced(code, headPos, '(', ')')
              const bodyPos = skipWsAndCommentsRaw(code, afterParen)
              const hasCloseParen = afterParen > headPos + 1 && code[afterParen - 1] === ')'
              const headerInner = code.slice(headPos + 1, hasCloseParen ? afterParen - 1 : afterParen)
              if (code[bodyPos] === '{') {
                out += code.slice(start, headPos + 1)
                out += injectLoopGuards(headerInner)
                out += code.slice(hasCloseParen ? afterParen - 1 : afterParen, bodyPos + 1)
                out += ' __rt.tick();'
                braceStack.push('block')
                i = bodyPos + 1
                prevKind = 'punct'
                prevVal = '{'
                prevWasControlClose = false
                pendingControl = false
                continue
              }
              if (word === 'while') {
                const guardedCond = injectLoopGuards(headerInner)
                out += code.slice(start, headPos + 1)
                out += `(__rt.tick(), (${guardedCond}))`
                out += hasCloseParen ? ')' : ''
                i = afterParen
                prevKind = 'punct'
                prevVal = ')'
                prevWasControlClose = true
                pendingControl = false
                continue
              }
              const semis = splitForClauses(headerInner)
              if (semis.length === 2) {
                const initPart = injectLoopGuards(headerInner.slice(0, semis[0]))
                const testRaw = headerInner.slice(semis[0] + 1, semis[1])
                const updatePart = injectLoopGuards(headerInner.slice(semis[1] + 1))
                const guardedTest = testRaw.trim()
                  ? `(__rt.tick(), (${injectLoopGuards(testRaw)}))`
                  : '(__rt.tick(), true)'
                out += code.slice(start, headPos + 1)
                out += `${initPart};${guardedTest};${updatePart}`
                out += hasCloseParen ? ')' : ''
                i = afterParen
                prevKind = 'punct'
                prevVal = ')'
                prevWasControlClose = true
                pendingControl = false
                continue
              }
              if (code[bodyPos] === ';') {
                out += code.slice(start, headPos + 1)
                out += injectLoopGuards(headerInner)
                out += code.slice(hasCloseParen ? afterParen - 1 : afterParen, bodyPos)
                out += ' { __rt.tick(); }'
                i = bodyPos + 1
                prevKind = 'punct'
                prevVal = '}'
                prevWasControlClose = false
                pendingControl = false
                continue
              }
              const stmtEnd = scanSingleStatementEnd(code, bodyPos, false)
              out += code.slice(start, headPos + 1)
              out += injectLoopGuards(headerInner)
              out += hasCloseParen ? ')' : ''
              out += ` { __rt.tick(); ${injectLoopGuards(code.slice(bodyPos, stmtEnd))} }`
              i = stmtEnd
              prevKind = 'punct'
              prevVal = '}'
              prevWasControlClose = false
              pendingControl = false
              continue
            }
          }

          skipNextWhile = false
          out += word
          pendingControl = !isMember && CONTROL_COND_KEYWORDS.has(word)
          prevKind = 'ident'
          prevVal = word
          prevWasControlClose = false
          continue
        }

        if (ch === '(') {
          parenStack.push(pendingControl)
          pendingControl = false
          out += '('
          i += 1
          prevKind = 'punct'
          prevVal = '('
          prevWasControlClose = false
          continue
        }
        if (ch === ')') {
          const wasCtrl = parenStack.length > 0 ? parenStack.pop() : false
          out += ')'
          i += 1
          prevKind = 'punct'
          prevVal = ')'
          prevWasControlClose = wasCtrl
          pendingControl = false
          continue
        }
        if (ch === '{') {
          braceStack.push('block')
          out += '{'
          i += 1
          prevKind = 'punct'
          prevVal = '{'
          prevWasControlClose = false
          pendingControl = false
          continue
        }
        if (ch === '}') {
          const popped = braceStack.length > 0 ? braceStack.pop() : 'block'
          skipNextWhile = popped === 'do'
          out += '}'
          i += 1
          prevKind = 'punct'
          prevVal = '}'
          prevWasControlClose = false
          pendingControl = false
          continue
        }

        skipNextWhile = false
        const multi = matchMultiOp(code, i)
        if (multi) {
          out += multi
          i += multi.length
          prevKind = 'punct'
          prevVal = multi
          prevWasControlClose = false
          pendingControl = false
          continue
        }

        out += ch
        i += 1
        prevKind = 'punct'
        prevVal = ch
        prevWasControlClose = false
        pendingControl = false
      }

      return out
    }

    const PRELUDE = [
      'const useState = (init, key) => __rt.useState(key ?? null, init);',
      'const useReducer = (r, init, key) => __rt.useReducer(key ?? null, r, init);',
      'const useMemo = __rt.useMemo;',
      'const useCallback = __rt.useCallback;',
      'const useRef = (init, key) => __rt.useRef(key ?? null, init);',
      'const Fragment = __rt.Fragment;',
      'const actions = __rt.actions;',
      'const React = { useState, useReducer, useMemo, useCallback, useRef, Fragment, createElement: __rt.h };',
    ].join('\n')

    function compileLiveUi(source, options = {}) {
      if (typeof source !== 'string') {
        return { ok: false, error: 'Source must be a string', line: 1 }
      }
      if (utf8ByteLength(source) > MAX_SOURCE_BYTES) {
        return { ok: false, error: 'Source exceeds 128 KiB limit', line: 1 }
      }

      const streaming = Boolean(options && options.streaming)
      const normalized = source.replace(/\r\n?/g, '\n')
      if (!normalized.trim()) {
        if (streaming) {
          return {
            ok: true,
            code: `${PRELUDE}\n{\nreturn null;\n}`,
            repaired: false,
            stateKeys: [],
            title: '',
          }
        }
        return { ok: false, error: 'Source is empty', line: 1 }
      }

      try {
        const prescan = prescanSource(normalized)
        const parser = createParser(normalized, streaming, prescan)
        const result = parser.run()
        const guardedBody = injectLoopGuards(result.body)
        return {
          ok: true,
          code: `${PRELUDE}\n{\n${guardedBody}\n}`,
          repaired: result.repaired,
          stateKeys: result.stateKeys,
          title: result.title,
        }
      } catch (err) {
        return {
          ok: false,
          error: err && err.message ? String(err.message) : 'Compilation failed',
          line: err && typeof err.compileLine === 'number' && Number.isFinite(err.compileLine) ? err.compileLine : 1,
        }
      }
    }

    return { compileLiveUi }
  },
})
