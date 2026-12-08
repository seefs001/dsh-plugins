import React from 'react'
import { useHostTheme } from './context.js'
import { usageColorSequence } from './tokens.js'

function formatTick(value) {
  if (!Number.isFinite(value)) return ''
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
  if (abs >= 10_000) return `${(value / 1_000).toFixed(0)}k`
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}k`
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(Math.abs(value) < 10 ? 2 : 1)
}

function niceMax(rawMax) {
  if (!Number.isFinite(rawMax) || rawMax <= 0) return 1
  const exp = Math.floor(Math.log10(rawMax))
  const base = 10 ** exp
  const frac = rawMax / base
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10
  return nice * base
}

function resolveColor(tone, index, theme) {
  if (typeof tone === 'string') {
    if (tone in theme.chart.palette) return theme.chart.palette[tone]
    if (tone in theme.categories) return theme.categories[tone].fg
    if (tone === 'warn') return theme.status.warn
    if (tone.startsWith('#') || tone.startsWith('rgb') || tone.startsWith('hsl')) return tone
  }
  return theme.chart.sequence[index % theme.chart.sequence.length]
}

function ChartHeader({ title, subtitle, legend, theme }) {
  if (!title && !subtitle && (!legend || legend.length === 0)) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '6px 12px', marginBottom: 10 }}>
      <div>
        {title ? <div style={{ fontSize: 13, fontWeight: 600, color: theme.text.primary, lineHeight: '18px' }}>{title}</div> : null}
        {subtitle ? <div style={{ fontSize: 11, color: theme.text.tertiary, lineHeight: '16px', marginTop: 2 }}>{subtitle}</div> : null}
      </div>
      {legend && legend.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px' }}>
          {legend.map(item => (
            <span key={item.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: theme.text.secondary }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: item.color, flex: 'none' }} />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ChartCaption({ caption, theme }) {
  if (!caption) return null
  return <div style={{ fontSize: 11, color: theme.text.tertiary, marginTop: 8, lineHeight: '16px' }}>{caption}</div>
}

function useChartWidth(hasData) {
  const ref = React.useRef(null)
  const [width, setWidth] = React.useState(320)
  React.useLayoutEffect(() => {
    const svg = ref.current
    if (!svg) return undefined
    const update = value => { if (value > 0) setWidth(Math.round(value)) }
    update(svg.getBoundingClientRect().width)
    const observer = new ResizeObserver(entries => update(entries[0].contentRect.width))
    observer.observe(svg)
    return () => observer.disconnect()
  }, [hasData])
  return [ref, width]
}

function pointProps(index, label, setActive) {
  return {
    role: 'button', tabIndex: index === 0 ? 0 : -1, 'aria-label': label, 'data-cv-point': '', style: { cursor: 'pointer' },
    onFocus: () => setActive(index), onBlur: () => setActive(null), onClick: () => setActive(index),
    onPointerEnter: e => { if (e.pointerType === 'mouse') setActive(index) },
    onPointerLeave: e => { if (e.pointerType === 'mouse' && e.currentTarget !== document.activeElement) setActive(null) },
    onKeyDown: e => {
      const group = e.currentTarget.ownerSVGElement
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(index); return }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      const points = group.querySelectorAll('[data-cv-point]')
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? points.length - 1 : index + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1)
      points[Math.max(0, Math.min(points.length - 1, next))]?.focus()
    },
  }
}

function pointLabel(label, row, series, format) {
  return [label, ...series.map(s => `${s.label}: ${format(Number(row[s.key]) || 0)}`)].join(', ')
}

function PointValues({ row, index, series, format, theme }) {
  if (!row) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 6, padding: '6px 10px', borderRadius: theme.radius.sm, background: theme.fill.tertiary, fontSize: 12, color: theme.text.secondary }}>
      <strong style={{ color: theme.text.primary }}>{String(row.label ?? row.x ?? index)}</strong>
      {series.map(s => <span key={s.key}>{s.label}: <strong style={{ color: theme.text.primary, fontFamily: theme.typography.mono }}>{format(Number(row[s.key]) || 0)}</strong></span>)}
    </div>
  )
}

function shortLabel(label, width) {
  const chars = Array.from(label)
  let used = 0
  for (let i = 0; i < chars.length; i++) {
    used += chars[i].codePointAt(0) > 255 ? 11 : 7
    if (used > width - 4) return chars.slice(0, Math.max(0, i - 1)).join('') + '…'
  }
  return label
}

export function BarChart({
  data = [],
  series,
  title,
  subtitle,
  caption,
  xLabel,
  yLabel,
  height = 240,
  stacked = false,
  horizontal = false,
  referenceLines = [],
  valueFormatter,
  style,
}) {
  const theme = useHostTheme()
  const [hovered, setHovered] = React.useState(null)
  const [svgRef, viewW] = useChartWidth(Array.isArray(data) && data.length > 0)

  const resolvedSeries = React.useMemo(() => {
    if (Array.isArray(series) && series.length > 0) {
      return series.map((s, idx) => ({
        key: s.key,
        label: s.label ?? s.key,
        color: resolveColor(s.color ?? s.tone, idx, theme),
      }))
    }
    return [{ key: 'value', label: yLabel || 'Value', color: theme.chart.sequence[0] }]
  }, [series, theme, yLabel])

  if (!Array.isArray(data) || data.length === 0) return null

  const formatVal = valueFormatter ?? formatTick
  const rawMax = data.reduce((max, row) => {
    if (stacked || horizontal) {
      const sum = resolvedSeries.reduce((s, ser) => s + Math.max(0, Number(row[ser.key]) || 0), 0)
      return Math.max(max, sum)
    }
    return resolvedSeries.reduce((m, ser) => Math.max(m, Number(row[ser.key]) || 0), max)
  }, 0)
  const refMax = referenceLines.reduce((m, r) => Math.max(m, Number(r.value) || 0), 0)
  const yMax = niceMax(Math.max(rawMax, refMax))

  if (horizontal) {
    const maxValChars = data.reduce((m, row) => {
      const total = resolvedSeries.reduce((sum, s) => sum + Math.max(0, Number(row[s.key]) || 0), 0)
      return Math.max(m, String(formatVal(total)).length)
    }, 3)
    const labelW = Math.min(112, Math.round(viewW * 0.32))
    const valueW = Math.min(Math.round(viewW * 0.28), Math.max(48, maxValChars * 7 + 14))
    const rowH = 30
    const plotW = Math.max(1, viewW - labelW - valueW - 16)
    const svgH = Math.max(height, data.length * rowH + 28)
    return (
      <div style={{ width: '100%', ...style }}>
        <ChartHeader title={title} subtitle={subtitle} legend={resolvedSeries.length > 1 ? resolvedSeries : []} theme={theme} />
        <svg ref={svgRef} viewBox={`0 0 ${viewW} ${svgH}`} style={{ width: '100%', height: svgH, display: 'block' }}>
          {data.map((row, idx) => {
            const y = 8 + idx * rowH
            const label = String(row.label ?? row.x ?? idx)
            const total = resolvedSeries.reduce((sum, s) => sum + Math.max(0, Number(row[s.key]) || 0), 0)
            let cursor = labelW
            return (
              <g key={`${label}-${idx}`} {...pointProps(idx, pointLabel(label, row, resolvedSeries, valueFormatter ?? String), setHovered)}>
                <rect x={0} y={y} width={viewW} height={rowH} fill="transparent" />
                <text x={labelW - 8} y={y + 15} textAnchor="end" fill={theme.text.secondary} fontSize={11} fontFamily={theme.typography.sans}>
                  {shortLabel(label, labelW - 12)}
                </text>
                <rect x={labelW} y={y + 4} width={plotW} height={16} rx={3} fill={theme.fill.tertiary} />
                {resolvedSeries.map(ser => {
                  const val = Math.max(0, Number(row[ser.key]) || 0)
                  const w = (val / yMax) * plotW
                  const rect = <rect key={ser.key} x={cursor} y={y + 4} width={Math.max(0, w)} height={16} rx={3} fill={ser.color} opacity={hovered === null || hovered === idx ? 1 : 0.45} />
                  cursor += w
                  return rect
                })}
                <text x={labelW + plotW + 8} y={y + 16} fill={theme.text.primary} fontSize={11} fontFamily={theme.typography.mono}>
                  {shortLabel(String(formatVal(total)), valueW - 4)}
                </text>
              </g>
            )
          })}
          {xLabel ? <text x={labelW + plotW / 2} y={svgH - 4} textAnchor="middle" fill={theme.text.tertiary} fontSize={11}>{xLabel}</text> : null}
        </svg>
        <PointValues row={data[hovered]} index={hovered} series={resolvedSeries} format={valueFormatter ?? String} theme={theme} />
        <ChartCaption caption={caption} theme={theme} />
      </div>
    )
  }

  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const maxTickChars = ticks.reduce((m, t) => Math.max(m, String(formatVal(yMax * t)).length), 2)
  const padL = Math.max(yLabel ? 58 : 46, maxTickChars * 7 + (yLabel ? 28 : 16))
  const padR = 16
  const padT = 14
  const padB = xLabel ? 44 : 28
  const plotW = Math.max(1, viewW - padL - padR)
  const plotH = Math.max(120, height - padT - padB)
  const svgH = plotH + padT + padB
  const labelStep = Math.max(1, Math.ceil(data.length * 56 / plotW))
  const groupW = plotW / data.length
  const groupPad = Math.min(18, groupW * 0.24)
  const innerW = Math.max(4, groupW - groupPad)

  return (
    <div style={{ width: '100%', ...style }}>
      <ChartHeader title={title} subtitle={subtitle} legend={resolvedSeries.length > 1 ? resolvedSeries : []} theme={theme} />
      <svg ref={svgRef} viewBox={`0 0 ${viewW} ${svgH}`} style={{ width: '100%', height: svgH, display: 'block' }}>
        {ticks.map(t => {
          const y = padT + plotH * (1 - t)
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={viewW - padR} y2={y} stroke={theme.chart.palette.grid} strokeWidth={1} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill={theme.chart.palette.axis} fontSize={11} fontFamily={theme.typography.mono}>
                {formatVal(yMax * t)}
              </text>
            </g>
          )
        })}
        {referenceLines.map((ref, idx) => {
          const y = padT + plotH * (1 - Math.min(1, Math.max(0, (Number(ref.value) || 0) / yMax)))
          const stroke = resolveColor(ref.tone ?? ref.color ?? 'warn', idx, theme)
          return (
            <g key={`ref-${idx}`}>
              <line x1={padL} y1={y} x2={viewW - padR} y2={y} stroke={stroke} strokeWidth={1} strokeDasharray="4 3" />
              {ref.label ? <text x={viewW - padR} y={y - 4} textAnchor="end" fill={stroke} fontSize={11}>{ref.label}</text> : null}
            </g>
          )
        })}
        {data.map((row, idx) => {
          const x0 = padL + idx * groupW + groupPad / 2
          const label = String(row.label ?? row.x ?? idx)
          const showLabel = idx % labelStep === 0
          let stackY = padT + plotH
          return (
            <g key={`${label}-${idx}`} {...pointProps(idx, pointLabel(label, row, resolvedSeries, valueFormatter ?? String), setHovered)}>
              <rect x={padL + idx * groupW} y={padT} width={groupW} height={plotH} fill="transparent" />
              {stacked
                ? resolvedSeries.map(ser => {
                  const val = Math.max(0, Number(row[ser.key]) || 0)
                  const barH = (val / yMax) * plotH
                  stackY -= barH
                  return <rect key={ser.key} x={x0} y={stackY} width={innerW} height={Math.max(0, barH)} rx={2} fill={ser.color} opacity={hovered === null || hovered === idx ? 1 : 0.45} />
                })
                : resolvedSeries.map((ser, sIdx) => {
                  const count = resolvedSeries.length
                  const maxGap = count > 1 ? Math.min(3, Math.max(0, (innerW - count) / (count - 1))) : 0
                  const barW = Math.max(1, (innerW - maxGap * (count - 1)) / count)
                  const val = Math.max(0, Number(row[ser.key]) || 0)
                  const barH = (val / yMax) * plotH
                  return (
                    <rect
                      key={ser.key}
                      x={x0 + sIdx * (barW + maxGap)}
                      y={padT + plotH - barH}
                      width={barW}
                      height={Math.max(0, barH)}
                      rx={2}
                      fill={ser.color}
                      opacity={hovered === null || hovered === idx ? 1 : 0.45}
                    />
                  )
                })}
              {showLabel ? (
                <text x={x0 + innerW / 2} y={padT + plotH + 16} textAnchor="middle" fill={theme.chart.palette.axis} fontSize={11}>
                  {shortLabel(label, Math.min(groupW * labelStep, 2 * (x0 + innerW / 2), 2 * (viewW - x0 - innerW / 2)))}
                </text>
              ) : null}
            </g>
          )
        })}
        {yLabel ? (
          <text
            x={14}
            y={padT + plotH / 2}
            textAnchor="middle"
            fill={theme.text.tertiary}
            fontSize={11}
            transform={`rotate(-90 14 ${padT + plotH / 2})`}
          >
            {yLabel}
          </text>
        ) : null}
        {xLabel ? <text x={padL + plotW / 2} y={svgH - 6} textAnchor="middle" fill={theme.text.tertiary} fontSize={11}>{xLabel}</text> : null}
      </svg>
      <PointValues row={data[hovered]} index={hovered} series={resolvedSeries} format={valueFormatter ?? String} theme={theme} />
      <ChartCaption caption={caption} theme={theme} />
    </div>
  )
}

export function LineChart({
  data = [],
  series,
  title,
  subtitle,
  caption,
  xLabel,
  yLabel,
  height = 240,
  area = false,
  referenceLines = [],
  valueFormatter,
  style,
}) {
  const theme = useHostTheme()
  const [hovered, setHovered] = React.useState(null)
  const [svgRef, viewW] = useChartWidth(Array.isArray(data) && data.length > 0)

  const resolvedSeries = React.useMemo(() => {
    if (Array.isArray(series) && series.length > 0) {
      return series.map((s, idx) => ({
        key: s.key,
        label: s.label ?? s.key,
        color: resolveColor(s.color ?? s.tone, idx, theme),
      }))
    }
    return [{ key: 'value', label: yLabel || 'Value', color: theme.chart.sequence[0] }]
  }, [series, theme, yLabel])

  if (!Array.isArray(data) || data.length === 0) return null

  const formatVal = valueFormatter ?? formatTick
  let minVal = 0
  let maxVal = 0
  for (const row of data) {
    for (const ser of resolvedSeries) {
      const v = Number(row[ser.key])
      if (Number.isFinite(v)) {
        if (v < minVal) minVal = v
        if (v > maxVal) maxVal = v
      }
    }
  }
  for (const ref of referenceLines) {
    const v = Number(ref.value)
    if (Number.isFinite(v)) {
      if (v < minVal) minVal = v
      if (v > maxVal) maxVal = v
    }
  }
  const yMax = maxVal > 0 ? niceMax(maxVal) : (minVal < 0 ? 0 : 1)
  const yMin = minVal < 0 ? -niceMax(Math.abs(minVal)) : 0
  const span = Math.max(1e-9, yMax - yMin)

  const ticks = [0, 0.25, 0.5, 0.75, 1]
  const maxTickChars = ticks.reduce((m, t) => Math.max(m, String(formatVal(yMin + span * t)).length), 2)
  const padL = Math.max(yLabel ? 58 : 46, maxTickChars * 7 + (yLabel ? 28 : 16))
  const padR = 16
  const padT = 14
  const padB = xLabel ? 44 : 28
  const plotW = Math.max(1, viewW - padL - padR)
  const plotH = Math.max(120, height - padT - padB)
  const svgH = plotH + padT + padB
  const labelStep = Math.max(1, Math.ceil(Math.max(1, data.length - 1) * 60 / plotW))
  const xAt = idx => (data.length === 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW)
  const yAt = val => padT + plotH * (1 - (val - yMin) / span)

  return (
    <div style={{ width: '100%', ...style }}>
      <ChartHeader title={title} subtitle={subtitle} legend={resolvedSeries.length > 1 ? resolvedSeries : []} theme={theme} />
      <svg ref={svgRef} viewBox={`0 0 ${viewW} ${svgH}`} style={{ width: '100%', height: svgH, display: 'block' }}>
        {ticks.map(t => {
          const val = yMin + span * t
          const y = yAt(val)
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={viewW - padR} y2={y} stroke={theme.chart.palette.grid} strokeWidth={1} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill={theme.chart.palette.axis} fontSize={11} fontFamily={theme.typography.mono}>
                {formatVal(val)}
              </text>
            </g>
          )
        })}
        {referenceLines.map((ref, idx) => {
          const y = yAt(Number(ref.value) || 0)
          const stroke = resolveColor(ref.tone ?? ref.color ?? 'warn', idx, theme)
          return (
            <g key={`ref-${idx}`}>
              <line x1={padL} y1={y} x2={viewW - padR} y2={y} stroke={stroke} strokeWidth={1} strokeDasharray="4 3" />
              {ref.label ? <text x={viewW - padR} y={y - 4} textAnchor="end" fill={stroke} fontSize={11}>{ref.label}</text> : null}
            </g>
          )
        })}
        {resolvedSeries.map(ser => {
          const pts = data.map((row, idx) => ({ x: xAt(idx), y: yAt(Number(row[ser.key]) || 0) }))
          const linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
          const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${yAt(yMin).toFixed(1)} L ${pts[0].x.toFixed(1)} ${yAt(yMin).toFixed(1)} Z`
          return (
            <g key={ser.key}>
              {area ? <path d={areaPath} fill={ser.color} opacity={0.12} /> : null}
              <path d={linePath} fill="none" stroke={ser.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {pts.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={hovered === idx ? 4 : data.length <= 24 ? 2.5 : 0}
                  fill={ser.color}
                />
              ))}
            </g>
          )
        })}
        {hovered !== null ? (
          <line x1={xAt(hovered)} y1={padT} x2={xAt(hovered)} y2={padT + plotH} stroke={theme.stroke.primary} strokeWidth={1} strokeDasharray="2 2" />
        ) : null}
        {data.map((row, idx) => {
          const x = xAt(idx)
          const step = data.length > 1 ? plotW / (data.length - 1) : plotW
          const label = String(row.label ?? row.x ?? idx)
          const last = data.length - 1
          const showLabel = idx === last || (idx % labelStep === 0 && last - idx >= labelStep)
          return (
            <g key={`hit-${idx}`} {...pointProps(idx, pointLabel(label, row, resolvedSeries, valueFormatter ?? String), setHovered)}>
              <rect
                x={Math.max(padL, x - step / 2)}
                y={padT}
                width={Math.min(padL + plotW, x + step / 2) - Math.max(padL, x - step / 2)}
                height={plotH}
                fill="transparent"
              />
              {showLabel ? (
                <text x={x} y={padT + plotH + 16} textAnchor={data.length === 1 ? 'middle' : idx === 0 ? 'start' : idx === last ? 'end' : 'middle'} fill={theme.chart.palette.axis} fontSize={11}>
                  {shortLabel(label, Math.min(step * labelStep, 80))}
                </text>
              ) : null}
            </g>
          )
        })}
        {yLabel ? (
          <text x={14} y={padT + plotH / 2} textAnchor="middle" fill={theme.text.tertiary} fontSize={11} transform={`rotate(-90 14 ${padT + plotH / 2})`}>
            {yLabel}
          </text>
        ) : null}
        {xLabel ? <text x={padL + plotW / 2} y={svgH - 6} textAnchor="middle" fill={theme.text.tertiary} fontSize={11}>{xLabel}</text> : null}
      </svg>
      <PointValues row={data[hovered]} index={hovered} series={resolvedSeries} format={valueFormatter ?? String} theme={theme} />
      <ChartCaption caption={caption} theme={theme} />
    </div>
  )
}

export function PieChart({
  data = [],
  title,
  subtitle,
  caption,
  donut = true,
  size = 180,
  valueFormatter,
  style,
}) {
  const theme = useHostTheme()
  const [hovered, setHovered] = React.useState(null)
  const items = data.filter(d => Number(d?.value) > 0)
  if (items.length === 0) return null

  const total = items.reduce((s, d) => s + Number(d.value), 0)
  const formatVal = valueFormatter ?? String
  const r = size / 2 - 6
  const innerR = donut ? r * 0.56 : 0
  const cx = size / 2
  const cy = size / 2

  let angle = -Math.PI / 2
  const slices = items.map((item, idx) => {
    const val = Number(item.value)
    const frac = val / total
    const start = angle
    const end = angle + frac * Math.PI * 2
    angle = end
    const large = frac > 0.5 ? 1 : 0
    const x1 = cx + r * Math.cos(start)
    const y1 = cy + r * Math.sin(start)
    const x2 = cx + r * Math.cos(end)
    const y2 = cy + r * Math.sin(end)
    const color = resolveColor(item.color ?? item.tone, idx, theme)
    let d
    let fullRing = false
    if (frac >= 0.9999 && innerR > 0) {
      fullRing = true
      d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z M ${cx} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx - 0.01} ${cy - innerR} Z`
    } else if (frac >= 0.9999) {
      d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
    } else if (innerR > 0) {
      const ix1 = cx + innerR * Math.cos(end)
      const iy1 = cy + innerR * Math.sin(end)
      const ix2 = cx + innerR * Math.cos(start)
      const iy2 = cy + innerR * Math.sin(start)
      d = `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2} Z`
    } else {
      d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`
    }
    return { ...item, idx, val, frac, color, d, fullRing }
  })

  const active = hovered !== null ? slices[hovered] : null

  return (
    <div style={{ width: '100%', ...style }}>
      <ChartHeader title={title} subtitle={subtitle} theme={theme} />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: '100%', height: 'auto', flex: '0 1 auto' }}>
          {slices.map(s => (
            <path
              key={s.idx}
              d={s.d}
              fill={s.color}
              fillRule={s.fullRing ? 'evenodd' : undefined}
              opacity={hovered === null || hovered === s.idx ? 1 : 0.45}
              stroke={theme.bg.editor}
              strokeWidth={1.5}
              {...pointProps(s.idx, `${s.label}: ${(valueFormatter ?? String)(s.val)}, ${(s.frac * 100).toFixed(1)}%`, setHovered)}
            />
          ))}
          {donut ? (
            <g>
              <text x={cx} y={cy - 2} textAnchor="middle" fill={theme.text.primary} fontSize={14} fontWeight={600} fontFamily={theme.typography.mono}>
                {active ? formatVal(active.val) : formatVal(total)}
              </text>
              <text x={cx} y={cy + 14} textAnchor="middle" fill={theme.text.tertiary} fontSize={10}>
                {active ? `${(active.frac * 100).toFixed(1)}%` : 'Total'}
              </text>
            </g>
          ) : null}
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: '1 1 160px', minWidth: 0 }}>
          {slices.map(s => (
            <div
              key={s.idx}
              onMouseEnter={() => setHovered(s.idx)}
              onMouseLeave={() => setHovered(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                padding: '3px 6px',
                borderRadius: theme.radius.xs,
                background: hovered === s.idx ? theme.fill.secondary : 'transparent',
                cursor: 'default',
              }}
            >
              <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color, flex: 'none' }} />
              <span style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: theme.text.primary }}>{s.label}</span>
              <span style={{ fontFamily: theme.typography.mono, color: theme.text.secondary, flexShrink: 0 }}>{formatVal(s.val)}</span>
              <span style={{ fontFamily: theme.typography.mono, color: theme.text.tertiary, minWidth: 48, textAlign: 'right', flexShrink: 0 }}>{`${(s.frac * 100).toFixed(1)}%`}</span>
            </div>
          ))}
        </div>
      </div>
      <ChartCaption caption={caption} theme={theme} />
    </div>
  )
}

export function UsageBar({ segments = [], total, title, showLegend = true, height = 8, style }) {
  const theme = useHostTheme()
  const [active, setActive] = React.useState(null)
  const valid = segments.filter(s => Number(s?.value) > 0)
  if (valid.length === 0) return null
  const sum = valid.reduce((acc, s) => acc + Number(s.value), 0)
  const denom = Math.max(sum, Number(total) || 0, 1)

  return (
    <div style={{ width: '100%', ...style }}>
      {title ? <div style={{ fontSize: 12, fontWeight: 500, color: theme.text.secondary, marginBottom: 6 }}>{title}</div> : null}
      <div style={{ display: 'flex', width: '100%', height, borderRadius: theme.radius.full, overflow: 'hidden', background: theme.fill.secondary, gap: 1 }}>
        {valid.map((seg, idx) => {
          const colorKey = seg.color ?? usageColorSequence[idx % usageColorSequence.length]
          const bg = resolveColor(colorKey, idx, theme)
          const val = Number(seg.value)
          const label = [seg.label, seg.displayValue ?? String(seg.value)].filter(Boolean).join(': ')
          const segmentStyle = { flex: `${val} 1 0%`, background: bg, minWidth: 2 }
          return showLegend ? <div key={seg.label ?? idx} title={label} style={segmentStyle} /> : (
            <button key={seg.label ?? idx} type="button" aria-label={label} title={label} onClick={() => setActive(idx)} onFocus={() => setActive(idx)} style={{ ...segmentStyle, border: 0, padding: 0, cursor: 'pointer' }} />
          )
        })}
        {denom > sum ? <div style={{ flex: `${denom - sum} 1 0%` }} /> : null}
      </div>
      {!showLegend && valid[active] ? <div style={{ marginTop: 6, fontSize: 12, color: theme.text.secondary }}>{[valid[active].label, valid[active].displayValue ?? String(valid[active].value)].filter(Boolean).join(': ')}</div> : null}
      {showLegend ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 8, fontSize: 11, color: theme.text.secondary }}>
          {valid.map((seg, idx) => {
            const colorKey = seg.color ?? usageColorSequence[idx % usageColorSequence.length]
            const bg = resolveColor(colorKey, idx, theme)
            return (
              <span key={seg.label ?? idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: bg }} />
                <span>{seg.label}</span>
                <span style={{ color: theme.text.tertiary, fontFamily: theme.typography.mono }}>{seg.displayValue ?? String(seg.value)}</span>
              </span>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
