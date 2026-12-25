import { useEffect, useRef } from 'react'

// Pengunjung bisa mencoret di meja dengan mouse/pen: garis kapur putih yang memudar setelah beberapa detik.
// Sentuhan (HP) sengaja tidak menggambar supaya scroll tetap jalan.

type Stroke = { pts: [number, number][]; end: number } // end = 0 selama masih digambar

const HOLD = 2600, FADE = 1600 // ms: tetap terlihat, lalu memudar

export default function DoodlePad({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const strokes: Stroke[] = []
    let cur: Stroke | null = null, raf = 0

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(cv.clientWidth * dpr)
      cv.height = Math.round(cv.clientHeight * dpr)
    }
    const at = (e: PointerEvent): [number, number] => {
      const r = cv.getBoundingClientRect()
      return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height]
    }
    const frame = (now: number) => {
      raf = 0
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.lineWidth = 3.2 * (cv.width / cv.clientWidth)
      for (let i = strokes.length - 1; i >= 0; i--) {
        const s = strokes[i]
        const a = s.end ? 1 - Math.max(0, now - s.end - HOLD) / FADE : 1
        if (a <= 0) { strokes.splice(i, 1); continue }
        ctx.strokeStyle = `rgba(255,255,255,${(a * 0.92).toFixed(3)})`
        ctx.beginPath()
        const p = s.pts
        ctx.moveTo(p[0][0], p[0][1])
        // haluskan: kurva lewat titik tengah antar titik
        for (let j = 1; j < p.length - 1; j++) ctx.quadraticCurveTo(p[j][0], p[j][1], (p[j][0] + p[j + 1][0]) / 2, (p[j][1] + p[j + 1][1]) / 2)
        if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1])
        else ctx.lineTo(p[0][0] + 0.1, p[0][1])
        ctx.stroke()
      }
      if (strokes.length) raf = requestAnimationFrame(frame)
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame) }

    const down = (e: PointerEvent) => {
      // hanya mouse/pen, tombol kiri, dan saat meja belum ikut di-scroll (dive belum mulai)
      if (e.pointerType === 'touch' || e.button !== 0 || window.scrollY > window.innerHeight * 0.1) return
      cur = { pts: [at(e)], end: 0 }
      strokes.push(cur)
      cv.setPointerCapture(e.pointerId)
      ask()
    }
    const move = (e: PointerEvent) => { if (cur) { cur.pts.push(at(e)); ask() } }
    const up = () => { if (cur) { cur.end = performance.now(); cur = null; ask() } }

    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
