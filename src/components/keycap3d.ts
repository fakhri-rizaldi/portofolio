// Keycap mechanical 3D hidup (profil OEM) dengan three.js.
// Satu renderer WebGL dipakai bersama; tiap keycap digambar ke <canvas> 2D miliknya sendiri,
// jadi animasi DOM yang ada (jatuh, parallax, dive) tetap jalan. Render hanya saat ada yang bergerak.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { isLite, onLite } from './lite'

export type KeySpec = { path: string; cap: string; ink: string }

const C = 10 // titik per sudut
const E = 8 // titik per sisi lurus
const N = 4 * (C + E) // titik per ring

// keliling persegi bulat (x, z), urutan titik konsisten berapa pun ukurannya, jadi ring bisa disambung
function ring(w: number, d: number, r: number, cz: number): [number, number][] {
  const hx = w / 2 - r, hz = d / 2 - r
  const corners: [number, number, number][] = [[hx, hz, 0], [-hx, hz, 90], [-hx, -hz, 180], [hx, -hz, 270]]
  const pts: [number, number][] = []
  corners.forEach(([cx, cz0, a0], i) => {
    for (let k = 0; k < C; k++) {
      const a = ((a0 + (90 * k) / (C - 1)) * Math.PI) / 180
      pts.push([cx + r * Math.cos(a), cz + cz0 + r * Math.sin(a)])
    }
    const [nx, nz] = corners[(i + 1) % 4]
    const a1 = ((a0 + 90) * Math.PI) / 180
    const sx = cx + r * Math.cos(a1), sz = cz0 + r * Math.sin(a1)
    const ex = nx + r * Math.cos(a1), ez = nz + r * Math.sin(a1)
    for (let k = 1; k <= E; k++) pts.push([sx + ((ex - sx) * k) / (E + 1), cz + sz + ((ez - sz) * k) / (E + 1)])
  })
  return pts
}

function keycapGeometry() {
  const H = 0.62 // tinggi keycap
  const TW = 0.74, TD = 0.7, TZ = -0.05 // permukaan atas lebih kecil dan sedikit ke belakang (dinding depan lebih panjang)
  const DISH = 0.04 // kedalaman cekungan
  const F = 0.035 // jari-jari pembulatan tepi atas
  const topY = (z: number) => H + (z - TZ) * -0.1 // permukaan sedikit miring: belakang lebih tinggi
  const pos: number[] = [], uv: number[] = []
  let rings = 0
  const push = (pts: [number, number][], y: (x: number, z: number) => number, top: boolean) => {
    for (const [x, z] of pts) {
      pos.push(x, y(x, z), z)
      uv.push(top ? 0.5 + x / TW : 0.02, top ? 0.5 - (z - TZ) / TD : 0.02)
    }
    rings++
  }
  const bottom = ring(1, 1, 0.1, 0)
  const topR = ring(TW, TD, 0.12, TZ)
  // dinding: dari dasar ke atas, sedikit cembung
  const WALL = 10
  for (let k = 0; k <= WALL; k++) {
    const t = k / WALL, e = 1 - Math.pow(1 - t, 1.25)
    const pts = bottom.map(([bx, bz], i): [number, number] => [bx + (topR[i][0] * 1.06 - bx) * e, bz + (topR[i][1] * 1.06 - TZ * 0.06 - bz) * e])
    push(pts, (_x, z) => t * (topY(z) - F), false)
  }
  // pembulatan tepi atas
  for (let k = 1; k <= 4; k++) {
    const a = (k / 4) * (Math.PI / 2)
    const s = 1.06 - 0.06 * Math.sin(a)
    const pts = topR.map(([x, z]): [number, number] => [x * s, TZ + (z - TZ) * s])
    push(pts, (_x, z) => topY(z) - F + F * Math.sin(a), k === 4)
  }
  // permukaan atas cekung (dish silindris seperti OEM), ring mengecil ke tengah
  const dish = (x: number) => DISH * (1 - Math.min(1, (x / (TW / 2)) ** 2))
  for (let k = 1; k <= 12; k++) {
    const s = 1 - k / 12
    const pts = topR.map(([x, z]): [number, number] => [x * s, TZ + (z - TZ) * s])
    push(pts, (x, z) => topY(z) - dish(x), true)
  }
  const idx: number[] = []
  for (let r = 0; r < rings - 1; r++)
    for (let j = 0; j < N; j++) {
      const a = r * N + j, b = r * N + ((j + 1) % N), c = a + N, d = b + N
      idx.push(a, c, b, b, c, d)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// tekstur: warna keycap penuh, logo di tengah (dye-sub, dipetakan ke permukaan atas)
function legend({ path, cap, ink }: KeySpec) {
  const S = 1024
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  ctx.fillStyle = cap
  ctx.fillRect(0, 0, S, S)
  const size = S * 0.56
  ctx.translate((S - size) / 2, (S - size) / 2)
  ctx.scale(size / 24, size / 24)
  ctx.fillStyle = ink
  ctx.fill(new Path2D(path))
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

// butiran halus plastik PBT: noise acak untuk bump dan kekasaran
function grain() {
  const S = 512
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const ctx = cv.getContext('2d')!
  const img = ctx.createImageData(S, S)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 150 + Math.random() * 70
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(cv)
  tex.anisotropy = 4
  return tex
}

type Cap = {
  mat: THREE.MeshPhysicalMaterial
  map: THREE.Texture
  views: Set<HTMLCanvasElement>
  tx: number; ty: number; rx: number; ry: number // tilt target / sekarang
  down: boolean; hover: boolean; downAt: number; upTimer: number
  p: number; v: number // posisi tekan (0 = diam, 1 = mentok) dan kecepatannya
  lift: number
}

const BUF = 448 // ukuran buffer render (px)
const TRAVEL = 0.34 // jarak tekan sampai mentok (dibuat jelas supaya terasa di layar kecil)

export function createKeycaps(specs: Record<string, KeySpec>) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(1)
  renderer.setSize(BUF, BUF, false)
  renderer.toneMapping = THREE.NeutralToneMapping // menjaga saturasi warna brand
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.5
  // cahaya studio: utama dari kiri depan atas, langit biru dari atas, rim kebiruan dari belakang
  scene.add(new THREE.HemisphereLight(0xd6e4ff, 0x0b1a4a, 0.55))
  const key = new THREE.DirectionalLight(0xffffff, 1.7)
  key.position.set(-1.6, 4, 2.6)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x9cc0ff, 0.9)
  rim.position.set(2.2, 1.4, -2.6)
  scene.add(rim)

  // bidang pandang lebih lebar dari keycap: ruang untuk tilt dan tekan (CSS memperbesar canvas-nya)
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20)
  camera.position.set(-0.45, 2.1, 2.35)
  camera.lookAt(0, 0.25, 0.17)

  // pivot: kemiringan dasar menghadap kamera + tilt mengikuti mouse
  const pivot = new THREE.Group()
  scene.add(pivot)
  const geo = keycapGeometry()
  const bump = grain()
  const mesh = new THREE.Mesh(geo)
  pivot.add(mesh)

  const caps = new Map<string, Cap>()
  for (const [k, spec] of Object.entries(specs)) {
    const map = legend(spec)
    // plastik PBT: doff dengan butiran halus, sedikit clearcoat untuk kilau tepi
    const mat = new THREE.MeshPhysicalMaterial({
      map, roughness: 0.58, roughnessMap: bump, bumpMap: bump, bumpScale: 0.35,
      clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.25, sheenRoughness: 0.8, side: THREE.DoubleSide,
    })
    caps.set(k, { mat, map, views: new Set(), tx: 0, ty: 0, rx: 0, ry: 0, down: false, hover: false, downAt: 0, upTimer: 0, p: 0, v: 0, lift: 0 })
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0, last = 0, mx = -1, my = -1

  const draw = (c: Cap) => {
    pivot.rotation.set(0.6 + c.rx, c.ry, 0)
    mesh.material = c.mat
    mesh.position.y = c.lift - c.p * TRAVEL
    // saat ditekan: sedikit menggelap dan mengecil, umpan balik yang terlihat jelas
    const d = Math.max(0, c.p)
    c.mat.color.setScalar(1 - 0.22 * d)
    mesh.scale.setScalar(1 - 0.05 * d)
    renderer.render(scene, camera)
    for (const cv of c.views) {
      const ctx = cv.getContext('2d')
      if (!ctx) continue
      ctx.clearRect(0, 0, cv.width, cv.height)
      ctx.drawImage(renderer.domElement, 0, 0, cv.width, cv.height)
    }
  }

  // target tilt: sisi yang dekat kursor sedikit turun (seperti akan ditekan), dinding samping jadi lebih terlihat
  const aim = (c: Cap) => {
    const cv = c.views.values().next().value as HTMLCanvasElement | undefined
    if (!cv || mx < 0 || still || isLite()) { c.tx = c.ty = 0; return }
    const r = cv.getBoundingClientRect()
    const dx = (mx - (r.left + r.width / 2)) / 900, dy = (my - (r.top + r.height / 2)) / 900
    c.ty = Math.max(-1, Math.min(1, dx)) * -0.22
    c.tx = Math.max(-1, Math.min(1, dy)) * -0.14
  }

  const frame = (now: number) => {
    raf = 0
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
    last = now
    let busy = false
    for (const c of caps.values()) {
      if (!c.views.size) continue
      aim(c)
      const k = 1 - Math.exp(-dt * 9)
      c.rx += (c.tx - c.rx) * k
      c.ry += (c.ty - c.ry) * k
      c.lift += ((c.hover && !c.down ? 0.035 : 0) - c.lift) * k
      // pegas switch: cepat turun, memantul saat dilepas
      const target = c.down ? 1 : 0
      c.v += ((target - c.p) * 620 - c.v * (c.down ? 30 : 16)) * dt
      c.p = Math.max(-0.35, Math.min(1, c.p + c.v * dt)) // boleh sedikit di atas posisi diam: pantulan pegas
      if (c.p === 1 && c.v > 0) c.v = 0
      const moving = Math.abs(c.tx - c.rx) > 1e-4 || Math.abs(c.ty - c.ry) > 1e-4 || Math.abs(c.v) > 1e-3 || Math.abs(target - c.p) > 1e-3 || Math.abs((c.hover && !c.down ? 0.035 : 0) - c.lift) > 1e-4
      if (moving) { draw(c); busy = true }
    }
    if (busy) kick()
    else last = 0
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || document.hidden || window.scrollY > window.innerHeight * 2.4) return
    mx = e.clientX; my = e.clientY
    kick()
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  const fit = (cv: HTMLCanvasElement) => {
    // mode hemat: resolusi 1x layar, bukan 2x
    const s = Math.min(BUF, Math.round(cv.clientWidth * (isLite() ? 1 : Math.min(2, window.devicePixelRatio || 1)))) || BUF
    if (cv.width !== s) { cv.width = cv.height = s; return true }
    return false
  }
  const ro = new ResizeObserver((entries) => {
    for (const en of entries) {
      const cv = en.target as HTMLCanvasElement
      if (fit(cv)) for (const c of caps.values()) if (c.views.has(cv)) draw(c)
    }
  })
  // mode hemat menyala di tengah jalan: turunkan resolusi, keycap kembali tegak
  onLite(() => {
    for (const c of caps.values()) { for (const cv of c.views) fit(cv); draw(c) }
    kick()
  })

  return {
    attach(k: string, cv: HTMLCanvasElement) {
      const c = caps.get(k)
      if (!c) return () => {}
      c.views.add(cv)
      fit(cv)
      ro.observe(cv)
      draw(c)
      return () => { c.views.delete(cv); ro.unobserve(cv) }
    },
    press(k: string, down: boolean) {
      const c = caps.get(k)
      if (!c) return
      clearTimeout(c.upTimer)
      if (down) {
        if (c.down) return
        c.down = true
        c.downAt = performance.now()
        c.v = Math.max(c.v, 9) // dorongan awal: klik secepat apa pun tetap terlihat turun
        kick()
        return
      }
      if (!c.down) return
      // klik cepat: tahan sampai keycap sempat mentok, baru dilepas
      const wait = 110 - (performance.now() - c.downAt)
      const up = () => { c.down = false; kick() }
      if (wait > 0) c.upTimer = window.setTimeout(up, wait)
      else up()
    },
    hover(k: string, on: boolean) {
      const c = caps.get(k)
      if (!c) return
      c.hover = on
      kick()
    },
  }
}
