import { useEffect, useRef } from 'react'

// Cahaya air (caustics) di permukaan meja: shader WebGL kecil, tanpa library.
// Dirender di setengah resolusi (lebih lembut dan ringan), berhenti saat tab disembunyikan atau hero sudah lewat.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `precision mediump float;
uniform vec2 res; uniform float t;
// jaring cahaya: grid sinus yang dibelokkan; garis terang muncul di tempat sin(x)*sin(y) mendekati nol
float web(vec2 p, float t, float k){
  vec2 q = p * k + vec2(t * .09, -t * .06) * k;
  q += .9 * vec2(sin(q.y * .9 + t * .45), cos(q.x * .8 - t * .38));
  q += .45 * vec2(sin(q.y * 1.7 - t * .3), cos(q.x * 1.9 + t * .27));
  float w = abs(sin(q.x) * sin(q.y));
  return pow(1. - w, 9.);
}
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec2 p = (gl_FragCoord.xy - .5 * res) / res.y * 10.;
  float c = web(p, t, 1.) * .65 + web(p + 3.7, t * 1.13, 1.6) * .45;
  // sorot cahaya dari kiri atas, tepi meredup
  float spot = smoothstep(1.25, .1, length((uv - vec2(.38, .72)) * vec2(1., .85)));
  vec3 deep = vec3(.035, .09, .21), mid = vec3(.08, .2, .43);
  vec3 col = mix(deep, mid, spot);
  col += vec3(.62, .78, 1.) * c * (.11 + .24 * spot);
  gl_FragColor = vec4(col, 1.);
}`

export default function Caustics({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const cv = ref.current
    const gl = cv?.getContext('webgl', { antialias: false, alpha: false })
    if (!cv || !gl) return // tanpa WebGL: CSS fallback (gradien) tetap terlihat
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'res'), uT = gl.getUniformLocation(prog, 't')

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const SCALE = 0.5
    let raf = 0
    const t0 = performance.now()
    const draw = (now: number) => {
      const w = Math.max(1, Math.round(cv.clientWidth * SCALE)), h = Math.max(1, Math.round(cv.clientHeight * SCALE))
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
      gl.uniform2f(uRes, w, h)
      gl.uniform1f(uT, reduce ? 12 : (now - t0) / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    // hanya animasi saat hero masih terlihat (sebelum dive selesai) dan tab aktif
    const loop = (now: number) => {
      raf = 0
      if (document.hidden || window.scrollY > window.innerHeight * 2.4) return
      draw(now)
      raf = requestAnimationFrame(loop)
    }
    const wake = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop) }
    draw(performance.now())
    wake()
    window.addEventListener('scroll', wake, { passive: true })
    document.addEventListener('visibilitychange', wake)
    const ro = new ResizeObserver(() => draw(performance.now()))
    ro.observe(cv)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', wake)
      document.removeEventListener('visibilitychange', wake)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
