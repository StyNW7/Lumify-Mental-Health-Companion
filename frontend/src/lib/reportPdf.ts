import type { jsPDF as JsPDF } from 'jspdf'

/**
 * Lumify wellbeing report as a designed A4 PDF, drawn with vectors (not a
 * screenshot of the page and not the browser's print dialog). Everything is
 * passed in already worded for the reader's language.
 */

export interface ReportPdf {
  t: (en: string, id: string) => string
  name: string
  periodLabel: string
  generatedLabel: string
  concern: { title: string; text: string } | null
  okText: string
  metrics: { label: string; value: string; hint: string; delta?: string; good?: boolean | null }[]
  trend: { day: string; score: number | null }[]
  mix: { label: string; color: string; count: number }[]
  summary: string[]
  focusAreas: string[]
  themes: { label: string; count: number }[]
  activity: { date: string; title: string; meta: string }[]
  notes: string
  recommendation: { title: string; text: string }
  provider: { name: string; kind: string; address?: string; phone?: string; distance?: string } | null
}

type RGB = [number, number, number]
const C = {
  brown: [82, 58, 40] as RGB,
  ink: [63, 48, 38] as RGB,
  ink2: [120, 104, 92] as RGB,
  muted: [161, 147, 137] as RGB,
  line: [231, 222, 210] as RGB,
  paper: [250, 249, 244] as RGB,
  sand: [245, 240, 232] as RGB,
  cream: [242, 245, 226] as RGB,
  apricot: [212, 149, 77] as RGB,
  apricotDeep: [184, 118, 58] as RGB,
  apricotSoft: [253, 248, 241] as RGB,
  sage: [111, 154, 107] as RGB,
  sageDeep: [93, 111, 82] as RGB,
  sageSoft: [230, 237, 225] as RGB,
  amberSoft: [247, 238, 216] as RGB,
  terracotta: [181, 101, 79] as RGB,
  terraDark: [142, 75, 57] as RGB,
  terraSoft: [245, 227, 221] as RGB,
  white: [255, 255, 255] as RGB,
}

const W = 210
const H = 297
const M = 16
const CW = W - M * 2
const BOTTOM = H - 22

/** Helvetica in PDF covers Latin-1; swap the few characters it cannot draw. */
function clean(s: string) {
  return s
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/×/g, 'x')
    .replace(/[‐-‒]/g, '-')
    .replace(/[^\u0000-ÿ–—‘’“”•…€]/g, '')
}

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

async function imageData(src: string): Promise<string | null> {
  try {
    const blob = await (await fetch(src)).blob()
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export async function buildReportPdf(data: ReportPdf): Promise<JsPDF> {
  const { jsPDF, GState } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const { t } = data
  const bear = await imageData('/images/brand/lumify-bear.png')
  doc.setProperties({
    title: clean(`Lumify - ${t('Wellbeing report', 'Laporan kesejahteraan')} - ${data.name}`),
    subject: t('Self-reported wellbeing summary', 'Ringkasan kesejahteraan yang dilaporkan sendiri'),
    creator: 'Lumify',
  })

  /* ---------- helpers ---------- */
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2])
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2])
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2])
  const font = (size: number, style: 'normal' | 'bold' = 'normal') => {
    doc.setFont('helvetica', style)
    doc.setFontSize(size)
  }
  const text = (s: string, x: number, y: number, opts?: Parameters<JsPDF['text']>[3]) => doc.text(clean(s), x, y, opts)
  const wrap = (s: string, width: number) => doc.splitTextToSize(clean(s), width) as string[]
  const lineH = (size: number) => size * 0.3528 * 1.45
  let y = 0

  const eyebrow = (s: string, x: number, yy: number, c: RGB = C.apricotDeep) => {
    font(7.5, 'bold')
    color(c)
    doc.setCharSpace(0.6)
    text(s.toUpperCase(), x, yy)
    doc.setCharSpace(0)
  }

  const runningHeader = () => {
    fill(C.apricot)
    doc.rect(0, 0, W, 2.2, 'F')
    if (bear) doc.addImage(bear, 'PNG', M, 7, 8, 8)
    font(10, 'bold')
    color(C.brown)
    text('Lumify', M + 10, 12.6)
    font(8)
    color(C.muted)
    text(`${data.name} · ${data.periodLabel}`, W - M, 12.6, { align: 'right' })
    stroke(C.line)
    doc.setLineWidth(0.2)
    doc.line(M, 18, W - M, 18)
    y = 26
  }

  const ensure = (h: number) => {
    if (y + h > BOTTOM) {
      doc.addPage()
      runningHeader()
    }
  }

  const sectionTitle = (title: string, sub?: string) => {
    ensure(sub ? 16 : 11)
    font(12.5, 'bold')
    color(C.brown)
    text(title, M, y)
    y += 2
    if (sub) {
      font(8.5)
      color(C.ink2)
      y += 3.6
      text(sub, M, y)
    }
    y += 6.5
  }

  const bullets = (items: string[], x: number, width: number, dot: RGB = C.apricot, size = 9.5) => {
    font(size)
    for (const item of items) {
      const lines = wrap(item, width - 5)
      ensure(lines.length * lineH(size) + 1.5)
      fill(dot)
      doc.circle(x + 1, y - 1.1, 0.75, 'F')
      color(C.ink)
      lines.forEach((l, i) => text(l, x + 4.5, y + i * lineH(size)))
      y += lines.length * lineH(size) + 1.6
    }
  }

  /* ---------- Page 1: cover header ---------- */
  fill(C.sand)
  doc.rect(0, 0, W, 50, 'F')
  fill(C.apricot)
  doc.rect(0, 0, W, 2.5, 'F')
  // Soft decorative circles echo the app's warm mesh.
  fill([239, 229, 214])
  doc.circle(W - 18, 6, 26, 'F')
  fill([243, 236, 225])
  doc.circle(W - 52, 50, 14, 'F')
  fill(C.sand)
  doc.rect(0, 50, W, 30, 'F')

  if (bear) doc.addImage(bear, 'PNG', M, 12, 17, 17)
  font(20, 'bold')
  color(C.brown)
  text('Lumify', M + 20, 21.5)
  font(8)
  color(C.muted)
  text('Detect. Support. Grow.', M + 20, 26.5)

  eyebrow(t('Wellbeing report', 'Laporan kesejahteraan'), M, 39)
  font(17, 'bold')
  color(C.brown)
  text(t('For your counsellor or psychologist', 'Untuk konselor atau psikologmu'), M, 46.5)

  // Identity card
  y = 56
  fill(C.white)
  stroke(C.line)
  doc.setLineWidth(0.25)
  doc.roundedRect(M, y, CW, 24, 3, 3, 'FD')
  const col = CW / 3
  const field = (label: string, value: string, x: number) => {
    eyebrow(label, x, y + 8, C.muted)
    font(10.5, 'bold')
    color(C.ink)
    const v = wrap(value, col - 8)
    text(v[0] ?? '', x, y + 14.5)
    if (v[1]) {
      font(8.5)
      color(C.ink2)
      text(v[1], x, y + 19)
    }
  }
  field(t('Name', 'Nama'), data.name || '-', M + 6)
  field(t('Period', 'Periode'), data.periodLabel, M + 6 + col)
  field(t('Prepared for', 'Disiapkan untuk'), data.provider?.name ?? t('Your chosen professional', 'Tenaga profesional pilihanmu'), M + 6 + col * 2)
  if (data.provider && wrap(data.provider.name, col - 8).length === 1) {
    font(8)
    color(C.ink2)
    text(data.provider.kind, M + 6 + col * 2, y + 19)
  }
  y += 24 + 4
  font(7.5)
  color(C.muted)
  text(`${t('Generated', 'Dibuat')} ${data.generatedLabel} · ${t('Confidential · self-reported · not a diagnosis', 'Rahasia · dilaporkan sendiri · bukan diagnosis')}`, M, y)
  y += 7

  /* ---------- Status ---------- */
  {
    const isConcern = !!data.concern
    font(9)
    const body = wrap(isConcern ? data.concern!.text : data.okText, CW - 20)
    const h = 9 + body.length * lineH(9) + (isConcern ? 5 : 0)
    fill(isConcern ? C.terraSoft : C.sageSoft)
    doc.roundedRect(M, y, CW, h, 3, 3, 'F')
    fill(isConcern ? C.terracotta : C.sage)
    doc.roundedRect(M, y, 2.2, h, 1.1, 1.1, 'F')
    let yy = y + 7
    if (isConcern) {
      font(10.5, 'bold')
      color(C.terraDark)
      text(data.concern!.title, M + 8, yy)
      yy += 5
    }
    font(9)
    color(isConcern ? C.terraDark : C.sageDeep)
    body.forEach((l, i) => text(l, M + 8, yy + i * lineH(9)))
    y += h + 7
  }

  /* ---------- Metrics ---------- */
  {
    const gap = 4
    const bw = (CW - gap * 3) / 4
    const bh = 27
    data.metrics.slice(0, 4).forEach((m, i) => {
      const x = M + i * (bw + gap)
      fill(C.white)
      stroke(C.line)
      doc.roundedRect(x, y, bw, bh, 2.5, 2.5, 'FD')
      eyebrow(m.label, x + 4, y + 6.5, C.muted)
      font(19, 'bold')
      color(C.brown)
      text(m.value, x + 4, y + 16)
      font(7.5)
      color(C.ink2)
      text(wrap(m.hint, bw - 8)[0] ?? '', x + 4, y + 21.5)
      if (m.delta) {
        font(7.5, 'bold')
        color(m.good === true ? C.sageDeep : m.good === false ? C.terracotta : C.muted)
        text(m.delta, x + bw - 4, y + 16, { align: 'right' })
      }
    })
    y += bh + 9
  }

  /* ---------- Trend chart ---------- */
  sectionTitle(t('Mood trend', 'Tren mood'), t('3-day average of check-ins · 0 heavy – 100 great', 'Rata-rata 3 hari dari check-in · 0 berat – 100 hebat'))
  {
    const ch = 52
    ensure(ch + 12)
    const x0 = M + 9
    const x1 = W - M
    const y0 = y
    const y1 = y + ch
    const ys = (v: number) => y1 - (v / 100) * ch
    fill([246, 236, 232])
    doc.rect(x0, ys(30), x1 - x0, ys(0) - ys(30), 'F')
    fill([250, 244, 228])
    doc.rect(x0, ys(60), x1 - x0, ys(30) - ys(60), 'F')
    fill([238, 243, 234])
    doc.rect(x0, ys(100), x1 - x0, ys(60) - ys(100), 'F')
    stroke(C.line)
    doc.setLineWidth(0.15)
    font(7)
    color(C.muted)
    for (const v of [0, 25, 50, 75, 100]) {
      doc.line(x0, ys(v), x1, ys(v))
      text(String(v), x0 - 2, ys(v) + 1, { align: 'right' })
    }
    const pts = data.trend
      .map((d, i) => ({ i, v: d.score }))
      .filter((p): p is { i: number; v: number } => p.v !== null)
    const xs = (i: number) => x0 + (data.trend.length <= 1 ? (x1 - x0) / 2 : (i / (data.trend.length - 1)) * (x1 - x0))
    if (pts.length) {
      // Area under the line
      const area: [number, number][] = pts.map((p) => [xs(p.i), ys(p.v)])
      fill([240, 220, 192])
      doc.setGState(new GState({ opacity: 0.55 }))
      const poly = [[area[0][0], y1], ...area, [area[area.length - 1][0], y1]] as [number, number][]
      doc.lines(
        poly.slice(1).map((p, k) => [p[0] - poly[k][0], p[1] - poly[k][1]]),
        poly[0][0],
        poly[0][1],
        [1, 1],
        'F',
        true,
      )
      doc.setGState(new GState({ opacity: 1 }))
      stroke(C.apricotDeep)
      doc.setLineWidth(0.7)
      for (let k = 1; k < area.length; k++) doc.line(area[k - 1][0], area[k - 1][1], area[k][0], area[k][1])
      fill(C.apricotDeep)
      for (const [px, py] of area) doc.circle(px, py, 0.65, 'F')
    } else {
      font(9)
      color(C.ink2)
      text(t('No check-ins in this period.', 'Belum ada check-in di periode ini.'), (x0 + x1) / 2, (y0 + y1) / 2, { align: 'center' })
    }
    font(7)
    color(C.muted)
    const n = data.trend.length
    if (n) {
      text(data.trend[0].day, x0, y1 + 4.5)
      text(data.trend[Math.floor((n - 1) / 2)].day, (x0 + x1) / 2, y1 + 4.5, { align: 'center' })
      text(data.trend[n - 1].day, x1, y1 + 4.5, { align: 'right' })
    }
    y = y1 + 9
    // Legend
    const legend: [RGB, string][] = [
      [C.sage, t('Steady (60–100)', 'Stabil (60–100)')],
      [[226, 190, 110], t('Stressed (30–60)', 'Tertekan (30–60)')],
      [C.terracotta, t('Heavy (0–30)', 'Berat (0–30)')],
    ]
    let lx = M + 9
    font(7.5)
    for (const [c, l] of legend) {
      fill(c)
      doc.roundedRect(lx, y - 2.4, 3, 3, 0.6, 0.6, 'F')
      color(C.ink2)
      text(l, lx + 4.5, y)
      lx += doc.getTextWidth(clean(l)) + 11
    }
    y += 8
  }

  /* ---------- Mood mix ---------- */
  {
    const total = data.mix.reduce((a, m) => a + m.count, 0)
    sectionTitle(t('Mood mix', 'Komposisi mood'), t(`${total} check-ins in this period`, `${total} check-in di periode ini`))
    ensure(20)
    if (total) {
      let bx = M
      for (const m of data.mix) {
        const w = (m.count / total) * CW
        if (w <= 0) continue
        fill(hexToRgb(m.color))
        doc.rect(bx, y, w, 5, 'F')
        bx += w
      }
      y += 10
      const cw = CW / data.mix.length
      data.mix.forEach((m, i) => {
        const x = M + i * cw
        fill(hexToRgb(m.color))
        doc.circle(x + 1.5, y - 1.1, 1.3, 'F')
        font(8)
        color(C.ink2)
        text(m.label, x + 4.5, y)
        font(9.5, 'bold')
        color(C.brown)
        text(`${m.count}  (${Math.round((m.count / total) * 100)}%)`, x + 4.5, y + 4.8)
      })
      y += 12
    } else {
      font(9)
      color(C.ink2)
      text(t('No check-ins yet.', 'Belum ada check-in.'), M, y + 3)
      y += 10
    }
  }

  /* ---------- Summary & focus ---------- */
  sectionTitle(t('Summary notes', 'Catatan ringkasan'), t('Generated from check-ins, journals and focus data with simple rules', 'Disusun dari check-in, jurnal, dan data fokus dengan aturan sederhana'))
  bullets(data.summary, M, CW)
  y += 3
  {
    font(9.5)
    const lines = data.focusAreas.flatMap((f) => wrap(`-> ${f}`, CW - 14))
    const h = 12 + lines.length * lineH(9.5)
    ensure(h + 4)
    fill(C.cream)
    doc.roundedRect(M, y, CW, h, 3, 3, 'F')
    eyebrow(t('Suggested focus for the session', 'Fokus yang disarankan untuk sesi'), M + 6, y + 7, C.sageDeep)
    font(9.5)
    color(C.brown)
    lines.forEach((l, i) => text(l, M + 6, y + 12.5 + i * lineH(9.5)))
    y += h + 9
  }

  /* ---------- Recommendation ---------- */
  {
    font(9)
    const body = wrap(data.recommendation.text, CW - 16)
    const providerLines = data.provider
      ? [data.provider.name, [data.provider.kind, data.provider.distance, data.provider.phone].filter(Boolean).join(' · '), data.provider.address ?? ''].filter(Boolean)
      : []
    const h = 16 + body.length * lineH(9) + (providerLines.length ? 7 + providerLines.length * 4.6 : 0)
    ensure(h + 4)
    fill(C.brown)
    doc.roundedRect(M, y, CW, h, 3, 3, 'F')
    eyebrow(t('Recommended next step', 'Langkah selanjutnya yang disarankan'), M + 8, y + 7.5, [233, 201, 156])
    font(11, 'bold')
    color(C.white)
    text(data.recommendation.title, M + 8, y + 13)
    font(9)
    color([237, 227, 216])
    body.forEach((l, i) => text(l, M + 8, y + 18.5 + i * lineH(9)))
    if (providerLines.length) {
      let py = y + 18.5 + body.length * lineH(9) + 3
      providerLines.forEach((l, i) => {
        font(i === 0 ? 9.5 : 8.5, i === 0 ? 'bold' : 'normal')
        color(i === 0 ? C.white : [220, 201, 182])
        text(l, M + 8, py)
        py += 4.6
      })
    }
    y += h + 11
  }

  /* ---------- Themes ---------- */
  if (data.themes.length) {
    sectionTitle(t('What weighs on me', 'Yang membebaniku'), t('Themes found in my journal entries', 'Tema yang muncul di jurnalku'))
    ensure(12)
    y += 1.5
    let cx = M
    font(8.5)
    for (const [i, th] of data.themes.slice(0, 10).entries()) {
      const label = `${th.label}  x${th.count}`
      const w = doc.getTextWidth(clean(label)) + 7
      if (cx + w > W - M) {
        cx = M
        y += 9
        ensure(9)
      }
      fill(i < 3 ? C.terracotta : C.sand)
      doc.roundedRect(cx, y - 4.6, w, 6.8, 3.4, 3.4, 'F')
      color(i < 3 ? C.white : C.brown)
      text(label, cx + 3.5, y)
      cx += w + 2.5
    }
    y += 11
  }

  /* ---------- Activity ---------- */
  if (data.activity.length) {
    sectionTitle(t('Self-care activity', 'Aktivitas perawatan diri'))
    ensure(10)
    font(7.5, 'bold')
    color(C.muted)
    text(t('DATE', 'TANGGAL'), M, y)
    text(t('ACTIVITY', 'AKTIVITAS'), M + 42, y)
    text(t('DETAIL', 'DETAIL'), M + 100, y)
    y += 2.5
    stroke(C.line)
    doc.setLineWidth(0.2)
    doc.line(M, y, W - M, y)
    y += 5
    for (const a of data.activity) {
      ensure(7)
      font(8.5)
      color(C.ink2)
      text(a.date, M, y)
      font(8.5, 'bold')
      color(C.ink)
      text(a.title, M + 42, y)
      font(8.5)
      color(C.ink2)
      text(wrap(a.meta, CW - 100)[0] ?? '', M + 100, y)
      y += 2.8
      stroke(C.line)
      doc.line(M, y, W - M, y)
      y += 4.6
    }
    y += 5
  }

  /* ---------- Notes ---------- */
  sectionTitle(t('In my own words', 'Dengan kata-kataku sendiri'), t('What I want to say in the session', 'Yang ingin kusampaikan dalam sesi'))
  {
    font(9.5)
    const lines = data.notes.trim() ? wrap(data.notes.trim(), CW - 12) : []
    const rows = Math.max(5, lines.length)
    const rh = 7
    ensure(Math.min(rows, 12) * rh + 8)
    const h = rows * rh + 6
    if (y + h > BOTTOM) {
      // Very long notes continue on the next page.
      doc.addPage()
      runningHeader()
    }
    fill([252, 251, 246])
    stroke(C.line)
    doc.roundedRect(M, y, CW, h, 3, 3, 'FD')
    doc.setLineWidth(0.15)
    for (let r = 1; r <= rows; r++) doc.line(M + 6, y + 3 + r * rh, W - M - 6, y + 3 + r * rh)
    font(9.5)
    color(C.ink)
    lines.forEach((l, i) => text(l, M + 6, y + 1.8 + (i + 1) * rh))
    y += h + 9
  }

  /* ---------- Footer on every page ---------- */
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    stroke(C.line)
    doc.setLineWidth(0.2)
    doc.line(M, H - 15, W - M, H - 15)
    font(7)
    color(C.muted)
    text(t('Self-reported data from Lumify. Not a diagnosis.', 'Data yang dilaporkan sendiri dari Lumify. Bukan diagnosis.'), M, H - 10.5)
    text(t('In crisis: 112 · SEJIWA 119 ext. 8', 'Dalam krisis: 112 · SEJIWA 119 ext. 8'), M, H - 7)
    text(`${t('Page', 'Halaman')} ${p} / ${pages}`, W - M, H - 10.5, { align: 'right' })
  }
  doc.setPage(1)
  return doc
}
