// Portofolio, diadaptasi dari "Shutter Roll Template" karya Kedhareswer Naidu (MIT, lihat ShutterRoll.LICENSE).
// Animasi, tipografi dan alur scroll dipertahankan; konten, gambar dan warna diganti.
// Shutter Roll — a full-page template for a film-camera app that Kedhareswer builds.
// A dot-matrix counter winds the roll, a slit shutter opens on a table of instant prints,
// the scroll dives into one print until it fills the screen, folds it into a phone, flips
// through four film looks, then a torn sheet of night pulls up the party albums.
// One file: fonts are embedded subsets, pictures come from the deployed catalogue.
import React, { useEffect, useRef, useState } from "react"
import Caustics from "./Caustics"
import DoodlePad from "./DoodlePad"
import ImageStream from "./ImageStream"
import Brief from "./Brief"
import DoodleCrewFooter from "./DoodleCrewFooter"
import { WorkDialog, WorkLink, WorkShot } from "./Works"
import { isLite, probeFrames } from "./lite"
import { T, setLang, useLang } from "./lang"
import { siDocker, siFigma, siGit, siGithub, siJavascript, siLaravel, siPostgresql, siReact, type SimpleIcon } from "simple-icons"

// ---- Ganti data di bawah dengan milikmu
const ME = {
  name: "Tuan Muda Fakhri",
  fullName: "Muhammad Fakhri Rizaldi",
  logo: "fakhri",
  role: "Full-stack Developer",
  email: "muhamadfakhri06@gmail.com",
  instagram: "sobatfakhri",
  linkedin: "https://www.linkedin.com/in/muhamad-fakhri-rizaldi-399193292",
}
const EMAIL = ME.email
// latar hero: "mat" = desk mat kain, "blueprint" = kertas cetak biru dengan grid dan garis ukur,
// "matgrid" = desk mat dengan grid blueprint samar tercetak di dalam jahitan,
// "caustics" = cahaya air yang bergerak pelan di permukaan meja (shader WebGL),
// "doodle" = kertas dot-grid biru dengan coretan tangan yang tergambar sendiri
const BG = "doodle" as "mat" | "blueprint" | "matgrid" | "caustics" | "doodle"
const img = (_k: string) => "/foto.webp" // satu-satunya foto: foto kamu

// ikon tech: tile putih (atau navy) dengan logo warna brand
// cap = warna keycap, ink = warna logo di atas keycap
const ICONS: Record<string, { icon: SimpleIcon; bg?: string; cap: string; ink: string }> = {
  react: { icon: siReact, bg: "#13284d", cap: "#61dafb", ink: "#0b2a3a" },
  docker: { icon: siDocker, cap: "#2496ed", ink: "#ffffff" },
  laravel: { icon: siLaravel, cap: "#ff2d20", ink: "#ffffff" },
  pgsql: { icon: siPostgresql, cap: "#336791", ink: "#ffffff" },
  js: { icon: siJavascript, cap: "#f7df1e", ink: "#1c1a05" },
  figma: { icon: siFigma, cap: "#f24e1e", ink: "#ffffff" },
  git: { icon: siGit, cap: "#f05032", ink: "#ffffff" },
  github: { icon: siGithub, cap: "#1f2328", ink: "#ffffff" },
}
// kartu "coming soon" untuk rel kanan; tiga gaya bergantian supaya tidak monoton
const soon = (n: number) => (
  <div className={"sr-sc sr-sc-soon sr-soon-" + (n % 3)}>
    <small><T id="Proyek" en="Project" /> {String(n + 4).padStart(2, "0")}</small>
    <b>Coming<br />Soon</b>
    <span><T id="Sedang dikerjakan" en="In progress" /></span>
    <i />
  </div>
)
// rel kanan (9 kartu pertama): coming soon; rel kiri (9 berikutnya): screenshot proyek yang bisa diklik
const STREAM: React.ReactNode[] = [
  ...Array.from({ length: 9 }, (_, k) => soon(k)),
  ...Array.from({ length: 9 }, (_, k) => <WorkShot at={k} />),
]
function Ico({ k, cls }: { k: string; cls?: string }) {
  const { icon, bg } = ICONS[k]
  return (
    <span className={"sr-ico " + (cls || "")} style={bg ? { background: bg } : undefined} title={icon.title}>
      <svg viewBox="0 0 24 24" role="img" aria-label={icon.title} fill={"#" + icon.hex}><path d={icon.path} /></svg>
    </span>
  )
}

export type ShutterRollTemplateProps = {
  /** Height of one pinned screen. Must be a definite length: no percentages. */
  height?: string
  /** Show the winding counter before the page opens. */
  preloader?: boolean
  className?: string
}

// Prints on the table: centre x/y in % of the stage, width in units of --u (1% of the larger side), tilt.
// d is depth for the pointer parallax.
const PRINTS = [
  { k: "react", x: 12.5, y: 22, w: 9.7, r: 16, d: 0.6 },
  { k: "docker", x: 31.5, y: 12, w: 7.6, r: -6, d: 0.4 },
  { k: "js", m: [15, 50], x: 21, y: 45, w: 7.2, r: -12, d: 0.7 },
  { k: "pgsql", x: 66.5, y: 17.6, w: 9, r: 9, d: 0.5 },
  { k: "laravel", x: 84, y: 25, w: 8.6, r: 11, d: 0.5 },
  { k: "figma", x: 64, y: 49, w: 7.6, r: -12, d: 0.7 },
  { k: "git", x: 48.5, y: 9, w: 7.2, r: 8, d: 0.45 },
  { k: "github", x: 87.5, y: 41, w: 7.6, r: -9, d: 0.75 },
]
// the print the scroll dives into
const TARGET = { x: 47, y: 36, w: 25, r: -2 }
// Kartu mendatar seukuran KTP (lebar w, tinggi 0.63w). Foto persegi 42% w di kiri:
// pusatnya 23% w ke kiri dari pusat kartu, sejajar vertikal (lx/ly = geser dalam satuan w, y ke bawah).
// Dive memakai angka ini supaya foto layar penuh muncul tepat di atas foto kartu, tanpa sambungan.
const ID_PHOTO = { w: 0.42, lx: -0.23, ly: 0 }

// Coretan di meja (mode BG "doodle"): posisi seperti PRINTS, vb = viewBox, c = warna, y > 44 disembunyikan di HP
// a = gerak diam-diam: float (melayang), nudge (panah menunjuk), twinkle (berkelip), wiggle (bergoyang); d = kedalaman parallax
const DOODLES: { x: number; y: number; w: number; r: number; vb: string; c?: string; a?: string; d?: number; hint?: boolean; lo?: boolean; m?: number[]; t?: number[]; body: React.ReactNode }[] = [
  { x: 29, y: 48, m: [42, 49.5, 7], t: [45, 50, 7.5], w: 11, r: -14, vb: "0 0 170 120", a: "nudge", d: 0.35, body: <>
    <path d="M44 92 C 70 96, 98 84, 116 64 S 146 30, 160 16" /><path d="M142 10 L161 15 L154 34" />
    <text x="0" y="114"><T id="ini saya!" en="that's me!" /></text></> },
  // cambuk memecut robot AI yang keringetan
  { x: 76, y: 44, w: 12, r: 4, lo: true, vb: "0 0 180 140", a: "wiggle", d: 0.55, body: <>
    <path d="M10 20 L34 44" /><path d="M15 29 L21 23" /><path d="M21 35 L27 29" />
    <path d="M34 44 Q60 72 84 52 T106 38 Q113 31 104 29" />
    <path d="M98 14 L102 24" /><path d="M112 10 L111 21" /><path d="M88 22 L95 28" />
    <path d="M118 50 L162 50 Q166 50 166 54 L166 84 Q166 88 162 88 L118 88 Q114 88 114 84 L114 54 Q114 50 118 50 Z" />
    <path d="M140 50 L140 40" /><path d="M136 37 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" />
    <path d="M124 62 L130 66 L124 70" /><path d="M156 62 L150 66 L156 70" />
    <path d="M128 80 Q132 75 136 80 T144 80 T152 80" />
    <path d="M172 44 Q177 53 172 56 Q167 53 172 44 Z" />
    <path d="M124 88 L124 104 L156 104 L156 88" /><path d="M124 96 L112 103" /><path d="M156 96 L168 103" />
    <text x="40" y="132"><T id="gas kerja, AI!" en="get to work, AI!" /></text></> },
  { x: 8, y: 44, w: 6, r: -8, vb: "0 0 100 100", d: 0.7, body: <>
    <path d="M40 10 Q25 10 26 25 L27 40 Q27 50 15 50 Q27 50 27 60 L26 75 Q25 90 40 90" />
    <path d="M60 10 Q75 10 74 25 L73 40 Q73 50 85 50 Q73 50 73 60 L74 75 Q75 90 60 90" /></> },
  { x: 57, y: 14, w: 5.5, r: 10, vb: "0 0 100 60", a: "wiggle", d: 0.6, body: <>
    <path d="M30 10 L8 30 L30 50" /><path d="M70 10 L92 30 L70 50" /><path d="M58 6 L42 54" /></> },
  { x: 46, y: 55, w: 10, r: -6, vb: "0 0 140 62", c: "#ffe066", d: 0.45, body: <>
    <text x="10" y="36">ship it!</text><path d="M8 48 Q60 40 132 46" /><path d="M22 55 Q70 50 118 54" /></> },
  { x: 40, y: 20, w: 2.6, r: 0, vb: "0 0 40 40", c: "#ffe066", a: "twinkle", d: 0.9, body: <path className="sr-fill" d="M20 2 Q22 18 38 20 Q22 22 20 38 Q18 22 2 20 Q18 18 20 2 Z" /> },
  { x: 73, y: 32, w: 2, r: 15, vb: "0 0 40 40", a: "twinkle", d: 0.8, body: <path className="sr-fill" d="M20 2 Q22 18 38 20 Q22 22 20 38 Q18 22 2 20 Q18 18 20 2 Z" /> },
  { x: 12, y: 58, w: 2.4, r: 0, vb: "0 0 40 40", c: "#ffe066", a: "twinkle", d: 0.75, body: <path d="M20 3 L25 15 L38 16 L28 25 L31 38 L20 31 L9 38 L12 25 L2 16 L15 15 Z" /> },
  { x: 66, y: 57, w: 7, r: -3, vb: "0 0 120 30", d: 0.5, body: <path d="M2 15 Q12 2 22 15 T42 15 T62 15 T82 15 T102 15 T118 12" /> },
  { x: 18, y: 7, w: 7, r: 4, vb: "0 0 120 30", d: 0.4, body: <path d="M2 15 Q12 2 22 15 T42 15 T62 15 T82 15 T102 15 T118 12" /> },
  // ajakan mencoret (hanya perangkat dengan mouse)
  { x: 20, y: 32, m: [17, 31, 10], w: 11.5, r: -7, vb: "0 0 190 60", a: "float", d: 0.3, hint: true, body: <>
    <path d="M10 44 L30 24 L37 31 L17 51 L8 53 Z" /><path d="M26 28 L33 35" />
    <text x="46" y="34"><T id="coba coret" en="try doodling" /></text><text x="46" y="56"><T id="di meja ini!" en="on this desk!" /></text></> },
]
const PROPS: { k: string; x: number; y: number; w: number; r: number; d: number }[] = []

// The four film looks the phone flips through.
const STOCKS = [
  { a: "UI", b: "DESIGN", dev: "phone", pic: "me", alt: "Foto profil", note: <T id="Figma dulu, baru kode." en="Figma first, then code." />, bg: "radial-gradient(120% 90% at 40% 30%,#ffffff 0%,#eef3fb 55%,#d9e3f3 100%)", ink: "#13284d", nav: "light", look: "grayscale(1) contrast(1.08) brightness(1.06)" },
  { a: "FRONT", b: "END", dev: "web", pic: "me", alt: "Foto profil", note: <T id="React, TypeScript dan JavaScript." en="React, TypeScript and JavaScript." />, bg: "radial-gradient(120% 90% at 18% 30%,#1d3f7a 0%,#13295a 45%,#0a1628 100%)", ink: "#eef3fb", nav: "dark", look: "saturate(1.08) contrast(1.04)" },
  { a: "BACK", b: "END", dev: "term", pic: "me", alt: "Foto profil", note: <T id="Laravel, PostgreSQL dan API yang rapi." en="Laravel, PostgreSQL and clean APIs." />, bg: "radial-gradient(120% 90% at 30% 35%,#7f93b8 0%,#62779e 50%,#465a80 100%)", ink: "#f4f7fc", nav: "dark", look: "saturate(.8) hue-rotate(-12deg) contrast(1.15) brightness(1.04)" },
]

// 5 x 6 dot-matrix digits for the winding counter
const DIGITS = [
  "011101000110001100011000101110",
  "001000110000100001000010001110",
  "011101000100011001100110011111",
  "111100000101110000010000111110",
  "001100101010010111110001000010",
  "111111000011110000010000111110",
  "011101000011110100011000101110",
  "111110000100010001000100001000",
  "011101000101110100011000101110",
  "011101000110001011110000101110",
]

// Scroll script of the pinned reel, in screens (multiples of the height prop).
// #region timeline
export const REEL = { screens: 9.4, diveFrom: 0.15, diveTo: 2.2, photoTo: 2.6, foldTo: 3.6, stockLen: 1, stocks: 3 }
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t) }
export function reelState(s: number) {
  const dt = clamp01((s - REEL.diveFrom) / (REEL.diveTo - REEL.diveFrom))
  const dive = smooth(dt)
  const fold = smooth((s - REEL.photoTo) / (REEL.foldTo - REEL.photoTo))
  const raw = Math.floor((s - REEL.foldTo) / REEL.stockLen)
  const stock = raw < 0 ? -1 : Math.min(REEL.stocks - 1, raw)
  return { dive, fold, stock }
}
// scale of the table when the dive is at e (0..1): geometric, front-loaded, so the print fills the height mid-dive
export function diveScale(e: number, full: number) { const g = 1 - Math.pow(1 - e, 1.6); return Math.exp(Math.log(full) * g) }
// #endregion

// a deterministic jagged edge for the torn sheet
function tornPolygon(seed: number) {
  let a = seed
  const rnd = () => { a = (a * 9301 + 49297) % 233280; return a / 233280 }
  const pts: string[] = []
  let y = 50
  for (let x = 0; x <= 100; x += 0.5) { y += (rnd() - 0.5) * 16 + (50 - y) * 0.12; pts.push(x.toFixed(2) + "% " + Math.max(8, Math.min(92, y + (rnd() > 0.93 ? rnd() * 18 : 0))).toFixed(1) + "%") }
  return "polygon(0% 100%," + pts.join(",") + ",100% 100%)"
}
const TORN = tornPolygon(7)
const RIM = tornPolygon(7).replace(/ (\d+(\.\d+)?)%/g, (_m, n) => " " + Math.max(0, Number(n) - 9).toFixed(1) + "%")

// a decorative join code: three finder squares plus a seeded field

function Matrix({ value }: { value: number }) {
  const s = String(Math.max(0, Math.min(99, value))).padStart(2, "0")
  return (
    <div className="sr-matrix" aria-hidden="true">
      {[0, 1].map((i) => (
        <div className="sr-digit" key={i}>
          {DIGITS[Number(s[i])].split("").map((b, j) => (
            <i key={j} className={b === "1" ? "sr-dot sr-on" : "sr-dot"} />
          ))}
        </div>
      ))}
    </div>
  )
}

// keycap mechanical 3D hidup: satu mesin three.js (lazy, chunk sendiri) menggambar tiap keycap ke canvas-nya
type KeycapEngine = ReturnType<typeof import("./keycap3d").createKeycaps>
let keycapEngine: Promise<KeycapEngine> | null = null
const loadKeycaps = () =>
  (keycapEngine ??= import("./keycap3d").then((m) =>
    m.createKeycaps(Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, { path: v.icon.path, cap: v.cap, ink: v.ink }]))),
  ))

function Keycap({ k }: { k: string }) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true, off = () => {}
    loadKeycaps().then((e) => { if (live && cv.current) off = e.attach(k, cv.current) })
    return () => { live = false; off() }
  }, [k])
  const { icon } = ICONS[k]
  const press = (down: boolean) => keycapEngine?.then((e) => e.press(k, down))
  const hover = (ev: React.PointerEvent, on: boolean) => ev.pointerType === "mouse" && keycapEngine?.then((e) => e.hover(k, on))
  return (
    <button
      type="button" className="sr-key" aria-label={icon.title}
      onPointerDown={(ev) => { press(true); if (ev.pointerType === "touch") navigator.vibrate?.(8) }} onPointerUp={() => press(false)} onPointerCancel={() => press(false)}
      onPointerEnter={(ev) => hover(ev, true)} onPointerLeave={(ev) => { hover(ev, false); press(false) }}
      onKeyDown={(ev) => { if ((ev.key === "Enter" || ev.key === " ") && !ev.repeat) press(true) }}
      onKeyUp={(ev) => { if (ev.key === "Enter" || ev.key === " ") press(false) }}
    >
      <canvas ref={cv} aria-hidden="true" />
    </button>
  )
}

// Kartu DEV PASS (mendatar, desain sendiri): depan = foto + nama, belakang = info kontak; klik untuk membalik
function IdCard({ flipped, onFlip }: { flipped: boolean; onFlip: () => void }) {
  const { t } = useLang()
  return (
    <button type="button" className={"sr-id" + (flipped ? " sr-flipped" : "")} onClick={onFlip} aria-pressed={flipped} aria-label={t("Kartu " + ME.name + ", klik untuk membalik", ME.name + "'s card, click to flip")}>
      <span className="sr-id-flip">
        <span className="sr-id-face sr-id-front">
          <span className="sr-id-mark" aria-hidden="true">&lt;/&gt;</span>
          <img className="sr-id-photo" src={img("me")} alt="" draggable={false} />
          <span className="sr-id-head">DEV PASS</span>
          <span className="sr-id-chip" aria-hidden="true" />
          <span className="sr-id-info">
            <span className="sr-id-name"><small>{ME.name.split(" ").slice(0, -1).join(" ")}</small>{ME.name.split(" ").pop()}</span>
            <span className="sr-id-role">{ME.role}</span>
            <span className="sr-id-meta"><span><small>No.</small>0001</span><span><small><T id="Berlaku" en="Valid" /></small><T id="Selamanya" en="Forever" /></span></span>
          </span>
          <span className="sr-id-bar" />
        </span>
        <span className="sr-id-face sr-id-back">
          <span className="sr-id-band"><span><T id="PORTOFOLIO" en="PORTFOLIO" /></span><small><T id="klik untuk balik" en="click to flip" /> &#8635;</small></span>
          <span className="sr-id-rows">
            <span><small>Email</small>{ME.email}</span>
            <span><small>Instagram</small>@{ME.instagram}</span>
            <span><small>Status</small><T id="Terbuka untuk proyek" en="Open for projects" /></span>
            <span><small>Stack</small><span className="sr-id-stack">{["react", "laravel", "pgsql", "docker", "git"].map((k) => <Ico key={k} k={k} />)}</span></span>
          </span>
          <span className="sr-id-sign">{ME.name.split(" ").pop()}</span>
        </span>
      </span>
    </button>
  )
}

function Print({ k, cls, style, frame, eager, look }: { k: string; cls?: string; style?: React.CSSProperties; frame?: string; eager?: boolean; look?: string }) {
  if (ICONS[k]) return <div className={"sr-print " + (cls || "")} style={style}><Keycap k={k} /></div>
  return (
    <div className={"sr-print " + (cls || "")} style={style}>
      <div className={"sr-print-in " + (frame || "")}>
        {ICONS[k] ? <Ico k={k} /> : <img src={img(k)} alt="" draggable={false} loading={eager ? "eager" : "lazy"} decoding="async" style={look ? { filter: look } : undefined} />}
      </div>
    </div>
  )
}

function CameraScreen({ stock, photoRef }: { stock: number; photoRef?: React.Ref<HTMLDivElement> }) {
  const s = STOCKS[Math.max(0, stock)], i = Math.max(0, stock)
  const { t } = useLang()
  // photoRef follows the active device: the hero photo lands in the phone
  const pic = (d: string) => (s.dev === d ? photoRef : undefined)
  const lay = (d: string) => "sr-lay" + (s.dev === d ? " sr-on" : "")
  const web = STOCKS.find((f) => f.dev === "web")!, term = STOCKS.find((f) => f.dev === "term")!
  return (
    <>
    <div className={"sr-screen " + lay("phone")} aria-hidden={s.dev !== "phone"}>
      <div className="sr-bar">
        <span className="sr-chip">&#9638; Stack 01</span>
        <span className="sr-icons"><i /><i /><i /></span>
      </div>
      <div className="sr-shot" ref={pic("phone")}>
        <div className="sr-frames">
          {STOCKS.map((f, i) => (
            <img key={i} src={img(f.pic)} alt={i === Math.max(0, stock) ? t("Foto profil", "Profile photo") : ""} draggable={false} className={i === Math.max(0, stock) ? "sr-is" : ""} style={{ filter: f.look }} />
          ))}
        </div>
        <span key={"blink" + stock} className={stock > 0 ? "sr-blink sr-go" : "sr-blink"} />
        <span className="sr-shot-btn" />
        <div className="sr-shot-chips"><span>&#9889; Auto</span><span>1&#215;</span><span>&#9719; 2026</span></div>
      </div>
      <div className="sr-meta"><span>{s.a + " " + s.b}</span><span><T id="Siap" en="Ready" /></span></div>
      <div className="sr-controls">
        <span className="sr-thumb"><img key={stock} src={img(stock > 0 ? STOCKS[stock - 1].pic : "snap-5")} alt="" draggable={false} style={{ filter: stock > 0 ? STOCKS[stock - 1].look : undefined }} /></span>
        <span className="sr-shutter" />
        <span className="sr-flip" />
      </div>
    </div>
    <div className={"sr-web " + lay("web")} aria-hidden={s.dev !== "web"}>
      <div className="sr-web-bar"><i /><i /><i /><span className="sr-url">fakhri.dev</span></div>
      <div className="sr-web-body">
        <div className="sr-web-pic" ref={pic("web")}><img src={img(web.pic)} alt="" draggable={false} style={{ filter: web.look }} /></div>
        <div className="sr-web-copy">
          <small><T id="Halo, saya" en="Hi, I'm" /></small>
          <b>Fakhri</b>
          <span className="sr-web-line" /><span className="sr-web-line sr-s" />
          <div className="sr-web-tags"><span>React</span><span>TypeScript</span><span>JavaScript</span></div>
          <span className="sr-web-btn"><T id="Lihat proyek" en="See projects" /> &#8594;</span>
        </div>
      </div>
    </div>
    <div className={"sr-term " + lay("term")} aria-hidden={s.dev !== "term"}>
      <div className="sr-term-bar"><i /><i /><i /><span>fakhri@server: ~</span></div>
      <div className="sr-term-body" key={"t" + i}>
        <p><em>$</em> neofetch</p>
        <div className="sr-neo">
          <div className="sr-neo-pic" ref={pic("term")}><img src={img(term.pic)} alt="" draggable={false} style={{ filter: term.look }} /></div>
          <div className="sr-neo-info">
            <b>fakhri<em>@</em>server</b>
            <span>Backend: <i>Laravel</i></span>
            <span>Database: <i>PostgreSQL</i></span>
            <span>API: <i>REST + JSON</i></span>
            <span>Uptime: <i><T id="selalu" en="always" /></i></span>
          </div>
        </div>
        <p><em>$</em> php artisan migrate</p>
        <p className="sr-ok"><u>DONE</u> <T id="semua tabel siap" en="all tables ready" /></p>
        <p><em>$</em> <span className="sr-caret" /></p>
      </div>
    </div>
    </>
  )
}

export default function ShutterRollTemplate({ height = "100svh", preloader = true, className = "" }: ShutterRollTemplateProps) {
  const { lang, t } = useLang()
  const root = useRef(null as HTMLDivElement | null)
  const reel = useRef(null as HTMLDivElement | null)
  const stage = useRef(null as HTMLDivElement | null)
  const far = useRef(null as HTMLDivElement | null)
  const near = useRef(null as HTMLDivElement | null)
  const target = useRef(null as HTMLDivElement | null)
  const words = useRef(null as HTMLDivElement | null)
  const bleed = useRef(null as HTMLDivElement | null)
  const flash = useRef(null as HTMLDivElement | null)
  const card = useRef(null as HTMLDivElement | null)
  const phone = useRef(null as HTMLDivElement | null)
  const shot = useRef(null as HTMLDivElement | null)
  const party = useRef(null as HTMLDivElement | null)
  const [count, setCount] = useState(1)
  const [phase, setPhase] = useState(preloader ? "wind" : "open")
  const [stock, setStock] = useState(-1)
  const [flipped, setFlipped] = useState(false)
  const flippedRef = useRef(false)
  const diveRef = useRef(0)
  // balik kartu selama dive belum mulai; saat dive dimulai, kartu kembali ke depan (foto dipakai transisi)
  const flip = () => {
    if (diveRef.current > 0.02) return
    flippedRef.current = !flippedRef.current
    setFlipped(flippedRef.current)
  }
  const boil = useRef(null as SVGFETurbulenceElement | null)

  // mode hemat: ukur kelancaran sekali, sesaat setelah hero terbuka
  useEffect(() => {
    if (phase !== "open") return
    const id = window.setTimeout(() => probeFrames(), 1200)
    return () => clearTimeout(id)
  }, [phase])

  // line boil: ganti seed noise ~7x per detik supaya coretan "bergetar" seperti animasi gambar tangan
  useEffect(() => {
    if (BG !== "doodle" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let n = 0
    const id = window.setInterval(() => {
      if (document.hidden || isLite() || window.scrollY > window.innerHeight * 2.4) return
      boil.current?.setAttribute("seed", String((n = (n % 4) + 1)))
    }, 140)
    return () => clearInterval(id)
  }, [])

  // the winding counter, then the slit shutter
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!preloader || reduce) { setPhase("open"); return }
    let raf = 0
    const t0 = performance.now()
    const timers: number[] = []
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1000)
      setCount(1 + Math.round(35 * (1 - Math.pow(1 - p, 1.8))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    timers.push(window.setTimeout(() => setPhase("fade"), 1250))
    timers.push(window.setTimeout(() => setPhase("slit"), 1420))
    timers.push(window.setTimeout(() => setPhase("open"), 1760))
    return () => { cancelAnimationFrame(raf); timers.forEach((x) => clearTimeout(x)) }
  }, [preloader])

  // the scroll and pointer driven choreography
  useEffect(() => {
    const el = root.current, rl = reel.current, st = stage.current
    if (!el || !rl || !st) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0, mx = 0, my = 0, cmx = 0, cmy = 0, lastStock = -2, cs = NaN
    const reveals = Array.from(el.querySelectorAll("[data-reveal]")) as HTMLElement[]
    const depthEls = Array.from(el.querySelectorAll("[data-depth]")) as HTMLElement[]
    const party3d = Array.from(el.querySelectorAll("[data-float]")) as HTMLElement[]
    const scrubs = Array.from(el.querySelectorAll("[data-scrub]")) as HTMLElement[]
    const frame = () => {
      raf = 0
      const W = st.clientWidth, H = st.clientHeight
      const u = Math.max(W, H * 1.2) / 100
      el.style.setProperty("--u", u.toFixed(3) + "px")
      const r = rl.getBoundingClientRect()
      const want = -r.top / H
      // ease toward the real scroll so wheel steps glide instead of jump; a big jump (anchor, resize) snaps
      cs = !isFinite(cs) || reduce || Math.abs(want - cs) > 3 ? want : cs + (want - cs) * 0.16
      if (Math.abs(want - cs) < 0.0004) cs = want
      const s = cs
      const { dive, fold, stock: sk } = reelState(s)
      diveRef.current = dive
      if (dive > 0.02 && flippedRef.current) { flippedRef.current = false; setFlipped(false) }

      // pointer parallax on the table (eased)
      cmx += (mx - cmx) * 0.08; cmy += (my - cmy) * 0.08
      if (!reduce) for (const d of depthEls) {
        const k = Number(d.dataset.depth) * (1 - dive)
        d.style.translate = (cmx * k * 18).toFixed(2) + "px " + (cmy * k * 12).toFixed(2) + "px"
      }

      // the dive: the table scales about the target print while it swings flat
      const cx = (TARGET.x / 100) * W, cy = (TARGET.y / 100) * H
      // end scale: the print's photo (88% of its width) a little taller than the screen
      const photoH = TARGET.w * u * ID_PHOTO.w
      const S = diveScale(dive, Math.max(1.2, (H * 1.25) / photoH))
      const px = cx + (W / 2 - cx) * dive, py = cy + (H / 2 - cy) * dive
      const roll = 13 * Math.sin(Math.PI * Math.min(1, dive * 1.15))
      const tf = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) rotate(" + roll.toFixed(2) + "deg) scale(" + S.toFixed(4) + ") translate(" + (-cx).toFixed(1) + "px," + (-cy).toFixed(1) + "px)"
      if (far.current) { far.current.style.transform = tf; far.current.style.filter = dive > 0.02 && !isLite() ? "blur(" + (Math.min(1, dive * 1.6) * 3.2).toFixed(2) + "px)" : "none" }
      // the target print is laid out at its on-screen size (never scaled up), so the photo stays sharp
      const slotEl = near.current && (near.current.firstChild as HTMLElement | null)
      if (slotEl) {
        slotEl.style.left = px.toFixed(1) + "px"
        slotEl.style.top = py.toFixed(1) + "px"
        slotEl.style.width = (TARGET.w * u * S).toFixed(1) + "px"
      }
      if (target.current) target.current.style.transform = "rotate(" + roll.toFixed(2) + "deg) rotateX(" + (24 * Math.pow(1 - dive, 0.6)).toFixed(2) + "deg) rotate(" + (TARGET.r * (1 - dive)).toFixed(2) + "deg)"
      if (words.current) {
        const w = clamp01(dive * 2.4)
        words.current.style.transform = "translate(" + (-w * 22).toFixed(2) + "vw," + (w * 26).toFixed(2) + "vh) scale(" + (1 + w * 0.6).toFixed(3) + ")"
        words.current.style.opacity = String(1 - clamp01(dive * 2.8))
        words.current.style.filter = w > 0.01 && !isLite() ? "blur(" + (w * 10).toFixed(1) + "px)" : "none"
      }
      if (card.current) {
        card.current.style.opacity = String(1 - clamp01(dive * 3))
        card.current.style.transform = "translateY(" + (clamp01(dive * 3) * 40).toFixed(1) + "px)"
        card.current.style.visibility = dive > 0.34 ? "hidden" : "visible"
      }
      if (flash.current) flash.current.style.opacity = String(Math.max(0, 1 - Math.abs(s - REEL.diveTo) / 0.25) * 0.16)

      // full-bleed photo, then fold it into the phone's screen
      const b = bleed.current, sh = shot.current, ph = phone.current
      if (b && sh && ph) {
        // the phone's own photo takes over across the last tenth of the fold
        const hand = clamp01((fold - 0.9) / 0.1)
        const show = dive > 0.82 && hand < 1
        b.style.visibility = show ? "visible" : "hidden"
        b.style.opacity = String(clamp01((dive - 0.82) / 0.1) * (1 - hand))
        // A: exactly over the print's photo (same rect, tilt and square crop), so fading in shows no seam
        const slotW = TARGET.w * u * S, ang = roll + TARGET.r * (1 - dive)
        const lx = slotW * ID_PHOTO.lx, ly = slotW * ID_PHOTO.ly, rad = (ang * Math.PI) / 180
        const ax = px + lx * Math.cos(rad) - ly * Math.sin(rad), ay = py + lx * Math.sin(rad) + ly * Math.cos(rad), aw = slotW * ID_PHOTO.w
        // F: the whole stage, reached across the photo beat; Z: the phone's screen
        const g = smooth((s - REEL.diveTo) / (REEL.photoTo - REEL.diveTo))
        const sr = sh.getBoundingClientRect(), gr = st.getBoundingClientRect()
        let cx2 = ax + (W / 2 - ax) * g, cy2 = ay + (H / 2 - ay) * g
        let w2 = aw + (W - aw) * g, h2 = aw + (H - aw) * g
        const zx = sr.left - gr.left + sr.width / 2, zy = sr.top - gr.top + sr.height / 2
        cx2 += (zx - cx2) * fold; cy2 += (zy - cy2) * fold
        // width converges first so the frame turns portrait before it lands in the phone
        w2 += (sr.width - w2) * smooth(fold * 1.3); h2 += (sr.height - h2) * fold
        b.style.left = (cx2 - w2 / 2).toFixed(1) + "px"
        b.style.top = (cy2 - h2 / 2).toFixed(1) + "px"
        b.style.width = w2.toFixed(1) + "px"
        b.style.height = h2.toFixed(1) + "px"
        b.style.transform = "rotate(" + (ang * (1 - g) * (1 - fold)).toFixed(2) + "deg)"
        b.style.borderRadius = (fold * 10).toFixed(1) + "px"
        ph.style.opacity = String(smooth((fold - 0.45) / 0.55))
        ph.style.setProperty("--shot", hand.toFixed(3))
        el.style.setProperty("--fold", fold.toFixed(3))
      }
      if (sk !== lastStock) { lastStock = sk; setStock(sk) }

      // the night section: reveals and depth drift
      const vh = window.innerHeight
      for (const n of scrubs) {
        const k = reduce ? 0 : clamp01((n.getBoundingClientRect().top - vh * 0.5) / (vh * 0.4))
        n.style.filter = k > 0.01 && !isLite() ? "blur(" + (k * 18).toFixed(1) + "px)" : "none"
        n.style.opacity = String(1 - k * 0.55)
        n.style.transform = "translateX(" + (-k * 5).toFixed(2) + "vw) scale(" + (1 + k * 0.06).toFixed(3) + ")"
      }
      for (const n of reveals) if (!n.classList.contains("sr-in") && n.getBoundingClientRect().top < vh * 0.82) n.classList.add("sr-in")
      if (!reduce) for (const n of party3d) {
        const rr = n.getBoundingClientRect()
        const k = Number(n.dataset.float)
        n.style.translate = "0 " + ((rr.top + rr.height / 2 - vh / 2) * -k * 0.25).toFixed(1) + "px"
      }
      if (Math.abs(mx - cmx) > 0.002 || Math.abs(my - cmy) > 0.002 || cs !== want) raf = requestAnimationFrame(frame)
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const move = (e: PointerEvent) => { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; ask() }
    window.addEventListener("scroll", ask, { passive: true })
    window.addEventListener("resize", ask)
    window.addEventListener("pointermove", move, { passive: true })
    const ro = new ResizeObserver(ask)
    ro.observe(st)
    ask()
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); window.removeEventListener("pointermove", move); ro.disconnect() }
  }, [])

  // the arrows under the phone jump the page to a film
  // gulir ke skill ke-n: posisinya ditentukan progres reel, bukan letak elemen (layar reel sticky)
  const toSkill = (n: number, behavior: ScrollBehavior = "smooth") => {
    const rl = reel.current, st = stage.current
    if (!rl || !st) return
    const H = st.clientHeight
    const top = window.scrollY + rl.getBoundingClientRect().top + (REEL.foldTo + n * REEL.stockLen + 0.35) * H
    window.scrollTo({ top, behavior })
  }
  const jump = (dir: number) => toSkill(Math.max(0, Math.min(STOCKS.length - 1, Math.max(0, stock) + dir)))

  // link "#skill" (navbar, footer) tidak bisa memakai lompatan anchor biasa: targetnya di dalam layar sticky
  // yang selalu "terlihat", jadi browser diam. Tangkap kliknya dan gulir sendiri; juga saat dibuka dengan /#skill.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('a[href="#skill"]')) return
      e.preventDefault()
      toSkill(0)
      history.replaceState(null, "", "#skill")
    }
    document.addEventListener("click", onClick)
    return () => document.removeEventListener("click", onClick)
  })
  useEffect(() => {
    if (phase === "open" && location.hash === "#skill") toSkill(0, "auto")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const cur = STOCKS[Math.max(0, stock)]
  return (
    <div ref={root} className={"sr-root " + className} data-phase={phase} data-nav={stock >= 0 ? cur.nav : "dark"} style={{ "--h": height } as React.CSSProperties}>
      <style>{CSS}</style>

      {/* winding counter */}
      {phase !== "open" && (
        <div className="sr-loader" role="status" aria-label="Loading">
          <div className="sr-loader-in">
            <Matrix value={count} />
            <p className="sr-loader-label">{t("Memuat portofolio", "Loading portfolio")}</p>
          </div>
        </div>
      )}

      <header className="sr-nav">
        {/* pengganti logo: tombol bahasa; pil putih bergeser ke bahasa aktif */}
        <div className="sr-lang" role="group" aria-label={t("Bahasa", "Language")} data-lang={lang}>
          <i aria-hidden="true" />
          <button type="button" aria-pressed={lang === "id"} onClick={() => setLang("id")} lang="id">ID</button>
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} lang="en">EN</button>
        </div>
        <nav className="sr-links" aria-label={t("Bagian", "Sections")}>
          <a href="#skill">{t("Skill", "Skills")}</a>
          <a href="#proyek">{t("Proyek", "Projects")}</a>
          <a href="#kontak">{t("Kontak", "Contact")}</a>
        </nav>
        <a className="sr-say" href={"mailto:" + EMAIL}>{t("Sapa saya", "Say hi")}</a>
      </header>

      {/* the pinned reel: table, dive, photo, phone, films */}
      <section ref={reel} className="sr-reel" id="beranda" style={{ height: "calc(var(--h) * " + REEL.screens + ")" }}>
        <div ref={stage} className="sr-stage" style={{ height }}>
          <div className="sr-films-bg">
            {STOCKS.map((s, i) => (
              <div key={i} className={"sr-film-bg" + (i === Math.max(0, stock) ? " sr-is" : "")} style={{ background: s.bg }} />
            ))}
          </div>

          <div className="sr-table" style={{ opacity: "calc(1 - var(--fold, 0) * 4)" } as React.CSSProperties}>
            <div ref={far} className="sr-layer">
              {BG === "caustics" ? (
                <Caustics className="sr-felt sr-caustics" />
              ) : (
                <div className={"sr-felt" + (BG === "blueprint" ? " sr-bp-paper" : BG === "matgrid" ? " sr-mat-grid" : BG === "doodle" ? " sr-dot-paper" : "")} />
              )}
              {BG === "doodle" && <DoodlePad className="sr-pad" />}
              {BG === "doodle" && (
                <div className="sr-doodles" aria-hidden="true">
                  <svg width="0" height="0" style={{ position: "absolute" }}>
                    <filter id="sr-boil"><feTurbulence ref={boil} type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1" /><feDisplacementMap in="SourceGraphic" scale="3.2" /></filter>
                  </svg>
                  {DOODLES.map((d, i) => (
                    <div key={i} data-depth={d.d ?? 0.4} className={"sr-doodle sr-a-" + (d.a || "float") + (d.y > 52 || d.lo ? " sr-low" : "") + (d.hint ? " sr-hint" : "") + (d.m ? " sr-m" : "") + (d.t ? " sr-t" : "")} style={{ left: d.x + "%", top: d.y + "%", ...(d.m && { ["--mx" as string]: d.m[0] + "%", ["--my" as string]: d.m[1] + "%", ["--mw" as string]: "calc(var(--u) * " + (d.m[2] ?? d.w) + ")" }),
                      ...(d.t && { ["--tx" as string]: d.t[0] + "%", ["--ty" as string]: d.t[1] + "%", ["--tw" as string]: "calc(var(--u) * " + (d.t[2] ?? d.w) + ")" }), width: "calc(var(--u) * " + d.w + ")", color: d.c, ["--r" as string]: d.r + "deg", ["--i" as string]: String(i), ["--dur" as string]: 2.8 + (i % 4) * 0.55 + "s" } as React.CSSProperties}>
                      <svg viewBox={d.vb}>{d.body}</svg>
                    </div>
                  ))}
                </div>
              )}
              {(BG === "blueprint" || BG === "matgrid") && (
                <div className={BG === "matgrid" ? "sr-bp sr-faint" : "sr-bp"} aria-hidden="true">
                  <i className="sr-dim sr-dim-h" style={{ left: `calc(${TARGET.x}% - var(--u) * ${TARGET.w / 2})`, top: `calc(${TARGET.y}% - var(--u) * ${TARGET.w * 0.52 + 2.4})`, width: `calc(var(--u) * ${TARGET.w})` }}><b>105 MM</b></i>
                  <i className="sr-dim sr-dim-v" style={{ left: `calc(${TARGET.x}% - var(--u) * ${TARGET.w / 2 + 2.4})`, top: `calc(${TARGET.y}% - var(--u) * ${TARGET.w * 0.52})`, height: `calc(var(--u) * ${TARGET.w * 1.04})` }}><b>128 MM</b></i>
                  <i className="sr-dim sr-dim-v" style={{ left: "93.5%", top: "12%", height: "46%" }}><b>SCALE 1:1</b></i>
                  <i className="sr-cross" style={{ left: "7.5%", top: "11%" }} />
                  <i className="sr-cross" style={{ left: "92.5%", top: "11%" }} />
                  <i className="sr-cross" style={{ left: "7.5%", top: "62%" }} />
                  <span className="sr-bp-tag" style={{ left: "7.5%", top: "64.5%" }}>SHEET 01 / PORTOFOLIO</span>
                </div>
              )}
              {PROPS.map((p, i) => (
                <div key={"p" + i} className="sr-prop" data-depth={p.d} style={{ left: p.x + "%", top: p.y + "%", width: "calc(var(--u) * " + p.w + ")", ["--r" as string]: p.r + "deg", ["--i" as string]: String(i + 3) } as React.CSSProperties}>
                  <img src={img(p.k)} alt="" draggable={false} />
                </div>
              ))}
              {PRINTS.map((p, i) => (
                <div key={i} className={(p.y > 52 ? "sr-drop sr-low" : "sr-drop") + (p.m ? " sr-m" : "")} data-depth={p.d} style={{ left: p.x + "%", top: p.y + "%", ...(p.m && { ["--mx" as string]: p.m[0] + "%", ["--my" as string]: p.m[1] + "%", ["--mw" as string]: "calc(var(--u) * " + (p.m[2] ?? p.w) + ")" }), width: "calc(var(--u) * " + p.w + ")", ["--r" as string]: p.r + "deg", ["--i" as string]: String(i) } as React.CSSProperties}>
                  <Print k={p.k} />
                </div>
              ))}
            </div>
            <div ref={near} className="sr-layer sr-near">
              <div className="sr-drop sr-target-slot" style={{ left: TARGET.x + "%", top: TARGET.y + "%", width: "calc(var(--u) * " + TARGET.w + ")", ["--i" as string]: "5" } as React.CSSProperties}>
                <div ref={target} className="sr-target">
                  <IdCard flipped={flipped} onFlip={flip} />
                </div>
              </div>
            </div>
          </div>

          <div ref={words} className="sr-hero-copy">
            <h1 className="sr-headline" aria-label="A moving man will meet his luck.">
              <span>A MOVING</span>
              <span>MAN WILL</span>
              <span>MEET HIS LUCK.</span>
            </h1>
          </div>
          <div ref={card} className="sr-card-wrap"><div className="sr-card">
            <p>{lang === "en" ? (
              <>Hi, I'm {ME.fullName}. At heart I'm a versatile full-stack engineer: designing in Figma, building apps with React and Laravel, organizing data in PostgreSQL, and shipping it to servers with Docker.<span className="sr-bio-x"> From idea to release, I've got it covered.</span></>
            ) : (
              <>Halo, saya {ME.fullName}. Pada dasarnya saya full-stack engineer yang serba bisa: mendesain di Figma, membangun aplikasi dengan React dan Laravel, merapikan data di PostgreSQL, sampai mengirimnya ke server dengan Docker.<span className="sr-bio-x"> Dari ide sampai rilis, saya kerjakan.</span></>
            )}</p>
            <a className="sr-btn" href={"mailto:" + EMAIL}>{t("Email saya", "Email me")}</a>
          </div></div>

          <div ref={flash} className="sr-flash" />
          <div ref={bleed} className="sr-bleed"><img src={img("me")} alt="" draggable={false} /></div>

          {/* the phone and the film words */}
          <div className="sr-films" id="skill" data-on={stock >= 0 ? "1" : "0"}>
            {STOCKS.map((s, i) => (
              <div key={i} className={"sr-words" + (i === stock ? " sr-is" : i < stock ? " sr-gone" : "")} style={{ color: s.ink, "--dw": DEV_W[s.dev] } as React.CSSProperties} aria-hidden={i !== stock}>
                <span className="sr-w sr-wl"><span>{s.a}</span></span>
                <span className="sr-w sr-wr"><span>{s.b}</span></span>
              </div>
            ))}
            {STOCKS.map((s, i) => (
              <p key={"n" + i} className={"sr-note" + (i === stock ? " sr-is" : "")} style={{ color: s.ink }}>{s.note}</p>
            ))}
            <p className="sr-rule" style={{ color: cur.ink }}>{t("Prinsip saya: rapi di desain, cepat di kode, stabil di server.", "My principle: tidy in design, fast in code, stable in production.")}</p>
            <div ref={phone} className="sr-phone" data-dev={cur.dev}>
              <div className="sr-notch" />
              {/* hardware around the screen: laptop deck for FRONT/END, chin + stand for BACK/END */}
              <div className="sr-lap" aria-hidden="true"><i /></div>
              <div className="sr-mon" aria-hidden="true"><span className="sr-chin" /><span className="sr-neck" /><span className="sr-mfoot" /></div>
              <CameraScreen stock={stock} photoRef={shot} />
            </div>
            <div className="sr-picker">
              <button type="button" aria-label={t("Skill sebelumnya", "Previous skill")} onClick={() => jump(-1)}>&#8249;</button>
              <span><b>Skill</b> {cur.a + " " + cur.b}</span>
              <button type="button" aria-label={t("Skill berikutnya", "Next skill")} onClick={() => jump(1)}>&#8250;</button>
            </div>
          </div>
        </div>
      </section>

      {/* the night: a torn sheet pulls up over the reel */}
      <section ref={party} className="sr-night" id="proyek" style={{ marginTop: "calc(var(--h) * -1)" }}>
        <div className="sr-rim" style={{ clipPath: RIM }} />
        <div className="sr-torn" style={{ clipPath: TORN }} />
        <div className="sr-lights" />

        <div className="sr-block sr-one" style={{ minHeight: height }}>
          {/* koridor kartu: foto, stack, dan potongan kode meluncur dari tengah ke arah penonton */}
          <ImageStream items={STREAM} className="sr-stream" />
          <div className="sr-stream-fade" />
          <h2 className="sr-big" data-scrub="" aria-label="My works">
            <span>MY WORKS</span>
          </h2>
          <WorkDialog />
          <div className="sr-copy">
            <div className="sr-cta" data-reveal="">
              <span>{t("Terbuka untuk freelance dan full-time", "Open to freelance and full-time work")}</span>
              <a className="sr-btn sr-btn-sm" href={"mailto:" + EMAIL}>{t("Hubungi saya", "Contact me")}</a>
            </div>
            <WorkLink />
          </div>
        </div>

        <div className="sr-block sr-two" id="kontak" style={{ minHeight: height }}>
          <div className="sr-two-copy">
            <h2 className="sr-big sr-extrude" data-scrub="" aria-label={t("Ayo bangun bareng", "Let's build together")}>
              <span>{t("AYO BANGUN", "LET'S BUILD")}</span>
              <span>{t("BARENG", "TOGETHER")}</span>
            </h2>
            <p className="sr-para" data-reveal="">{t("Klik beberapa jawaban, suratnya menulis sendiri. Tambah cerita singkat, lalu kirim. Saya balas dengan rencana kerja yang jelas.", "Pick a few answers and the letter writes itself. Add a short story, then send it. I'll reply with a clear work plan.")}</p>
          </div>
          <div className="sr-brief" data-reveal="">
            <Brief email={EMAIL} photo={img("me")} />
          </div>
        </div>

        <DoodleCrewFooter
          wordmark="FAKHRI"
          brand={ME.name}
          blurb={t("Full-stack developer dari Indonesia. Mendesain, membangun, dan merilis aplikasi web dari ide sampai online.", "Full-stack developer from Indonesia. I design, build and ship web apps from idea to launch.")}
          tagline={t("Punya proyek yang mau dibangun? Kru kecil ini sudah siap, tinggal kamu.", "Got a project to build? This little crew is ready, all it needs is you.")}
          columns={[
            { title: t("Jelajahi", "Explore"), links: [{ label: t("Skill", "Skills"), href: "#skill" }, { label: t("Proyek", "Projects"), href: "#proyek" }, { label: t("Kontak", "Contact"), href: "#kontak" }] },
            { title: t("Proyek", "Projects"), links: [{ label: "Maple POS", href: "#proyek" }, { label: "Startup SEA Dashboard", href: "#proyek" }, { label: "DonasiYuk", href: "#proyek" }] },
            { title: "Stack", links: [{ label: "React + TypeScript" }, { label: "Laravel" }, { label: "PostgreSQL" }, { label: "Figma" }] },
            { title: t("Sapa", "Say hi"), links: [{ label: "Email", href: "mailto:" + EMAIL }, { label: "Instagram", href: "https://instagram.com/" + ME.instagram }, { label: "LinkedIn", href: ME.linkedin }] },
          ]}
          actions={[
            { label: t("Lihat LinkedIn", "View LinkedIn"), href: ME.linkedin, icon: "plane", variant: "outline" },
            { label: t("Kirim email", "Send an email"), href: "mailto:" + EMAIL, icon: "bolt", variant: "solid" },
          ]}
          copyright={"\u00A9 " + new Date().getFullYear() + " " + ME.fullName + t(". Dibangun dengan React, digambar dengan tangan.", ". Built with React, drawn by hand.")}
          legal={[]}
          socials={[{ label: "Instagram", href: "https://instagram.com/" + ME.instagram }, { label: "LinkedIn", href: ME.linkedin }]}
          crew={[
            { kind: "yeti", letter: 0, seat: "front", offset: -0.36, name: "Bruno", says: t("Deploy hari Jumat? Berani juga.", "Deploying on a Friday? Brave.") },
            { kind: "bird", letter: 1, seat: "top", offset: 0.02, name: "Pip", says: t("Cuit! Cek LinkedIn-nya dong.", "Tweet! Go check his LinkedIn.") },
            { kind: "kid", letter: 2, seat: "top", offset: 0, name: "Juno", says: t("Dari sini kelihatan semua proyeknya!", "I can see every project from up here!") },
            { kind: "mushroom", letter: 3, seat: "front", offset: 0.1, scale: 0.95, name: "Morel", says: t("Saya cuma jamur, tapi kodenya rapi.", "I'm just a mushroom, but the code is clean.") },
            { kind: "ghost", letter: 4, seat: "behind", offset: 0, name: "Boo", says: t("Bug? Bukan saya pelakunya.", "A bug? Wasn't me.") },
            { kind: "cat", letter: 5, seat: "front", offset: 0.42, flip: true, name: "Patch", says: t("Meong. Kursormu lucu.", "Meow. Cute cursor.") },
          ]}
          doodles={["star", "bolt", "sparkle", "heart", "plane", "spiral", "star", "sparkle"]}
          doodleCount={isLite() ? 5 : 12}
          preset="night"
          palette={{ background: "#08122a", ink: "#eef3fb", accent: "#4d7dff" }}
          fontFamily={DISPLAY}
          serifFamily={SANS}
          tracking={0.01}
          height="0px"
          className="sr-dcf"
        />
      </section>
    </div>
  )
}

const FONTS =
  "@font-face{font-family:SrDisplay;font-style:normal;font-weight:400;font-display:swap;src:url(data:font/woff2;base64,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) format(\"woff2\")}" +
  "@font-face{font-family:SrSans;font-style:normal;font-weight:100 800;font-display:swap;src:url(data:font/woff2;base64,d09GMgABAAAAADr0ABMAAAAAbpwAADqKAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGoMNG78SHCo/SFZBUoI3BmA/U1RBVH4AgggvXBEICrYIqzsw0GwBNgIkA4J0C4E8AAQgBYRCByAMBxtHZ7V3qOnNKmKIsv/PGIkQNg4AifhZjkJyysTF+P+/J0gZI5PiXymogJuwTM+uCoam3erTMUQ8rnrecKZz7duIEU6NAMMKpdaq99bQmHp2WR1sdt/iQ0e1nr0Tv+9+AuypKAfCs+El+EtlkKkMcsXbBnvroI4g0xJLykDEWSGlISJUqU+TRVMBjf8iLHHx+Vp2xO+UDWwQdBEm8eRCojOwbeRPcl7y/Pdjoee+/xfCvCkAgkNykQUajyARZcentnvoZpdwSGkwr1KjYvpuw7a86hRV4wbXTVnEgXrtem6OacOTm/JPk11F0EisMYY9TuCYxx0cCMfwRERERJaCOOKqmdtsk5/YZZcdM2Z22WXGt/l22d9ox1p2B0AU+Kr6WVOGeT5kGTJlKrX5elMERxAUQdF/RzM0RU/pLNc+Yh88MCRctCkaLJoU5cWhpsqk5I7Yf/H79T5bJkmWVtKKV7RCy3D0k00/Z97MzpJWktf8iQ7YR4RVkqY82U64TFGmS3UA7E9skGUg0QIO+ZLOV7KTgl6uyHjg2B95btle07U8EVPg4tus7xFRYBgGGGwyDARbQvTyVBxCnkn9i/jWlZhl9yxrnrfJimUTKOjed35NrXvvAlKqQLVWyFoDC2AIYhAMfYoNPP+t7R8m1uiQOORymZwg/SiuswteAP+wierzCZ3Z4DkQHQhkPyL/b2pJPae04lmTa01pDcANrjhBHVDNH3nH4++Re85jbWu2r9ira02ys8/WprWO1qkV3QthCUCl8SAWgkIP0BAWQhKe/+e+n3bWbrDxNgD9FXKW8P941rPsATaBpmWUeIDhAJwA5/+/zbT916gNzhp/tppN9Sb4VZTpXOakqHLSVH+WbGsDI0gsBcf8JdPXmrQKAFTUAZbEbxT65pmgNgBUpXRcps9JUadoWncJ2963lSHxOmmdIkWem6o//2vOqkQ2+xzw5jKDabS3c4vBNCZ4QQQRBNGjHp3cU7+tJ1Y5G8dZm+GUMPaQXJfI5yEX1f8PTKpZUnmBz8GeED4+92KCYxbvI8AiV5rDj6iIUZVGDYd6Hg0iGse0UqXdHh0M6GhMZzO6XNL7B/kGSnxS4tsC/f07OQEWcx+1GdgDHEvQj0GQg74VzAQC2Dfd0mx+gTILqfN6xv4vo+6MiQT/PWCOEI7fUpUo2nSdkhaDg6f8ZEkkVig11Ho32t/mDdaMFqYJ8+KwYwKBIVA0GKYmTZuxEiQyhUrjAqVGelogKDgkNKyTooqqIBJLpLILTobJbLFmSSQlpwweUrWw0ios8mZ5mGkzKvmHHUEEAOW6i/s6AUXnG3tarr28p61cijDRXZlVZebgia9+Hxtgbz+lIJPaHEE0JSu0Ipytbj2woRqrp2q6Lbd2R31uX9rTvbNXDqA+0CVFOtda36Mn4reAadZKdt3cr/XWoKos3n3ZrVICGV2DWJUkVvUh5oMU9/3yg5PGaHTDtGzX84MwyhfiUrma1ButXn80mS3Xm/3hdL66vrl9nsgS4tH76cu3n+fo23O47t4XDvnncO5iQ2m82KJ007TNW5GbQ3zF9g666UH4Fn+BGsTtewanXpz4mle23me0Gg2a35Jvmo288q/F0rUW8JDqTgGC/faN+V5URKubxVL+yj5dj0rCKhmJt67ctEbGLoP9tONAvrgxAnBS4yzhksftu+D+cTDapXNK+kxKEpfKLN7T/A/HDI7j7vBZFgauR+5ft2HyM3W2eIEWwr6i/K1YjNa9hY21R+yhRc93DMO05JO0y5+j0pF73rjoQwJ8IvcS2o2axxpBSpnPpbVadwSHvhqgso2prdRCpKpbuFv5vLDGtSHurgAeeYuJr3llyweh1WhQoyXWw/5Il+H/0M0rgLUKREZLih8fFrv/CSg522ZlfxajgtWMCXnrngdYJdxisJ+qu9b3zUJHliDUOEu45L1ry8rYviPuO72HfgGnTdhBxetayuLta3jf433oZuRR7N3fCM24z5iIr3vxO+ufOcTfeue/ZWGU7Iqw39ynOi0EG8Wi+ROtrO8jdBGszLuHH3EbXEa1NqFC8UZx87LBz9TiS6X+bVxllj2kcJ4Uje/1seltvl31neX87r1lDCxP3frxP984BpHfKbbdC3rpc+2ZrPS7X/eUwMM3LRRMGtsCl6ng92v48/XEm/xpyBC9bHM+BA6ScVTtUxb+4HTquspvVg2CrsN7GRcRuGzNFDmTVAU+e6J1/Lfu8kzvQj3x8MrYJtpmb+oeAInp+F71bx80HHnEGiF+Rml855aMqoIIt8eojv+aRX+ix0A+8RNYFGA6R24D18SXctnbGzhHup9n6WnvRr57lC4cGSj3mL3Z8YqNu6t2Z7fbM139K4lTY79SioKulbJHO54S8nOGIunnZn7SD11ye2dnYaAbSdLslOLwB81iESKiuUjiQjx3jlBvrfZHMsQ6R5n7Zr0iclFy4Nz6i1Z4YXr/9lsis2RPQQscOuYkFeR1RQ7d8Bu0UfRGAyrHHsmS9NF/uAW/s7Qj8mNPSsuRfP3Yobed8st3TP07h68y13vNUGlGx5PQ2jRx6rR5nt1Pwcz9naLHDTig9e3au9Osri2YmKIKGW0tBKnmHkqvDkVVmCEoLD6oEYGZgjKb5arU+okJT/u8RdfzjIkXDdzOToowJUOkBKQWxED51khVe7bP6CxO7t3CtQ+84j629Zy8ci7G6qv2Abf9/WfSQZtTwOzU8PDzHPzOPuP00g9z+X9S8ITvhhtbyYNO6VP33xspI6EhUyUYT9kPeIia+RUiCz7jvgshGyfMfV4DuzjDdZA2qqx7n7aXfr1ze1vDNFcMQdwNBQ0JTYYucjSHaojOUwj2zhxF/pJLzMhzJRIG5u7GXvlQpNNFhl4PcoEiITSdTOhoBiq5r1v5aAiZmFwNA8m8sTDvDyevItgumcSW3oPtQCYbvsr9IfgDk5jIL+1tf7vav98mHwTK7lO3qrabKvmz971E5wDu3E2pka234KlJN8J0BQqbrFBw5KojVBqmedC/4WO78y+Jr10OJdnh81pwH8rk6MEp0dI41GJHsXNm6gP/ho+AW5AcC7wPCvtbmPb7ECRcIaMisW1+coMTTUK0Dxj5ijCF2DM9hWajC1LS+93JhRWoBW3cj3Yz0WNHmFbMsZKXPQzzWDeZ/MBjSYn7FTDU4CEzpFTu9lAMqCbDUQAzjQznwxQxz70hDlJxUDt0XIjICguOww/zwwQgcUMqwjsvDScqM3q2s4hmJK6cbBPlUEH3wXsJ5cOSkHAuhCh/xhp7m0AWt/dD3GDF1iy8GnMoj9RC2lF+ZI95yDCMKsDkxr33xhyGj2tr0DdGBG6aOAe0B/XWPdTZ7yMbtM29KOaY0DtxXwsOqZjjTN0ghwr9wLsDrgzqKqroYT/dHH0/PnU2X1yy3BAfugObizRf7doNHFROGmQrL+haZQDGp/inGB1RHhdP8cOQt0ObBHPzeO5HzQ4GaEkE3LljPAxVs4i0jeZkafJ0pnN6tjb6gi9fXT9L+BeCufwpW3ehvby7MJT1tqO//E7PdYbQJBXu+IiC625ICVS8GI1j23GKvvxNqmO3uSPPsRgzltmGSybFfNtGXvhQRQTLsNzyIMvBDWEmcOdHoHBDev6YT4sbE3ptgiHx+8gczTMT/nbKfIdMgYdyQeo3k8zE/HBFadqfsRFUwRcJj4fwwDFVUxEJhz7g7j9zrUUvKg60eGwGSIKI5TdMfc18PyVhanjO4jydctNaqkcJ5DuySJ/Tw2ZqB1Hxe4QfyDfnKu++ZI7cEACHI4RGHJ7G1LTwk0665A0+2PCUz7AEdL10Khb4pjra7SmKXRMPbsVPk92IZq4y3/MvP7uFi3sdWTsWGX+TeabRyeWH+JMm0FAH7P/bVI7l90JZqVahyoIFaiTUdnmvwGVlBrk0RFu3M5XUmwB0JOM6iMOPYvAJoJFlMtSXYyyjwAFIbShm2/i2PgZgG6AKKhFzETlxj3NIPy56b5JTuD8oRxUBTlG3Ty4U+oj/QQEmN6Mt/lpE2AXYOyr+YnDv1MmLRfB6RKT/PzJGoHFSvEjPF5y46iWNTKuV700Ks1ltuUzWm/p+37zctu4f+y8vo7e38effhCD+eFUVKGAhYG3eArAlWJ5mC8CSxA1SAHQaML/gMRywLAzBegAzhYQiZmRgJkDvGWJZhv/csPLSC1YZhUS2NlY3jkgkDTjZEUwObWHt0aplqxrqm8+T0U0xe2cjfCNLoCHLkiVZtYhy6WKaLgbX9EiQ+Hn8v0N4uSUoCn+vWQbMaB+RfJzSn+ebf81QPbcrgzr9CVZCXI5pqmc0WUuZkLbItbGVd1+uPEFpJsZPvEQy1hADqpSbPpA3a0d7M3f5GLSISBNpmlgCHEOqZ0IrMyS6dk+E7wtP5glJChWIosj26KBjZ6Tr2TylYaR3TO7lWiFJe5QZE6JagmGYzO7v+duqyZH/qjQ5i9/+1J7Np5m8f8Inr7zckPVbwX8MPwXP5U38nX5f+23VN/sn+LcmuJWHu4/vfvLUyacvP/3w2YvP3V09u3p574W9l/efP3Di4NmDVw+dP3z9yNGjG8cuH5/cPHtysb18cuPk0VNHTh1fK6ytrR1eO712dn1w/eDYq2vVWV8YA/OSlx8qmhxC6SJVY+tXyz5pED+zClzsArJMlY+IMnR+1qyfuWZhK7OX7sDl45sPMnYCvvXZtpTefCFt2qcWBP1ms9bJELwtWGhzvR33LBOKttw3jlSvUfaYH52qNcklo222Gfj5phthtu17k2kZpczecxUsrBNyxCLqsQoBju35OBdQBcHffQhotv8H6hPwPMYkxKb+l4D+uWTyoJbWnAvOFsgyftUkS35ntfw7r2zrywOYayUeFTOXoDxIXAb0XpevL1u221R6nrmRQZ11Paz3n0ZtAvi6TZNlgUbrQhv1/H6GhdgUjwEirFGTPutd9NZkzXf8jB9u/4cJLgELq/C06N+s+raf3vFfmD7/8klg+uEDUwz4Z2e0LSoUk1i+96LnGOD4Gj3lyPZ39BAVzCxWw3AoWdWIMKoTICPl58MHY/Oyq7TKGixcPBJyCipqkKqXOWp7eeOllogwLRqPCE6OvQGEA6FHt0lOaBiN1El9DaSR2ynp5JnIgEdJeQhbyGgWAGNTzWPxfIi8+94vA6ONwKxLAE8sEg/MSZsoXfRCm4QUaU5GRAcEuOARU4GBOgz0zSCgdKSAAbq99+IA4ourKc+lnYjY0eZ/F4vrtscHGB20qxHymEDURqleV13bQ6Vth+j1EV1Z5tFl1J0wCFEqK++MZ+DZyxgaSawztJBJpHXO8LoTCkBmogkYGkZXFztVE01mctbjfDmMUGtIGOuIaK3iATqUmB6Afazi0YpmqVgom8ucU8YwjvycfCLDH/8WiOInL5k0UuE4G5Sqc8XrQubkh12HjZz70kzukSjFL+tmHSZcfbLEOUWOl9iKiISawooaYCQWcu01m69+tWbQn3xXK+r+A3abxZ4NaMlhMpY4B/vw4idf8aYN0og6W99ND0Y6i4hnpPsGEvYXKTdjwtiHtsjklEbCEGUN9GmHzmoAfiKJdtpX9vwkgKxy0PZZqBDZhkW4wXnEpMj3YdZal0oWGCVJKqUNbyg+15oNTIaZ3RbujjM4yFbTR9SHqQqUL8KGSpQBJsrYNIZGCgkrBYPq11qCyOh5mLORwVffFdw6YFqR5+7UNGhqKJBi4eSS3PNhDF/uP2s34OmcrhlQNHxQfG7fd34/euov8/nuDe+K96yojaWx7pPo6Lu0vmo6W22+3TzJU1yuPAniPjJiRY2WndFkQq3t8CSLbeCMcRfpdrwFAJASbzh52ElCrI7hxehqDbtdYdkZ/Xi6twnnRyaViyR/kvi2LUjS8LQ3AXCwgLY3ndFJGLSvBYY2GQlAkSdLw3Fm8rDGRiYFcqv8kHWwlCgxBE3zEGVYTREVCByABFtv+D+fL20OB3Ia6I8xdP4c9plhJw5UMUp9ZlgbdtyTNKLKaaQ2Xj/SiTvzker7h6RYiw+bIJGizPRg3PVS5NY5bjR1A2tKZ2r/PH44ucAuOH4M8mM4OkPDZgVpeLImGCdP/D1e57k8Apk2fIsTktYheoGaKZvzHIRDWOXYPZWVCMHo+sy20FPBcAgpXYB9y4rqm9bubtiRbdxVN90nIfH/QGdVDXenjha3lABbf4Klwipl0qBxkwCvh7fGi5It9S/qk7vjhfc/Ba1oCpNdkb+Ff699veDOYJDz4dW4ek7fUxG52VTDDuRCCCnjW4csVJblOopkFNeH28xTj17YDGec5NuYu0kTkQ/PqVZDcqa3Ole0OHXOMbStW5fnho2c3tZbLBSnuWvLb9HaL8OKmir+cZbU2rF0oWs6lLZQDlz/0Zn7sUcBxAzfqtsbQtwGrFXlGFs7aMEprS8/ZvYAJ+L/ZvfdkX4MrG31yQ1i2qx20QWQ4swG66HYZoXBw4bxn6rd5LIwmaa2GQ0IYeAQDM6KFW3wXDj8tOZMPi9u4hhwIw0y9nRpHffdQ0if/yIDfeHSX4yKxbNjlNnUL6d/H+B/c1o/y6g3MOrBRSx43YCgOtiCGK8jE3iWafTaKIg6lJH5Cz6Kf1QSQc6Y9ShUpUfNZ4Kjg/3JZgpm8GYZDjCmJIfsdV387SY6KthR177PGosfwGrWLSWTmyz+GN9obZEgfkbGbGBk0JqEDItuaSoMJZe5/BsOVYOLWPgCmhY53dyUwcxNOl1pPnoh/EjiqDGWlm9G6Yh8S6z1qDnx50fxj0B2Lj63IhQPteAhLITqQ6HQsCmxhXTg/uMyhFwh8LhSt08bT1XtJ+m4YnukbZcx0HjQVrd+sT+Zs/pjAh3cLLC5uRnULeiudiW5xrqttsXsgdnIY0WnHZuY5B4ShObic/4lmsyhcyGQG7sBm+boNaD9oZvjYnc9abOpcT8RvyNkM/YYPj0eui0ENIJAO7mzW9281LZnAv97WO+CV1t7+1ufUf//sx3H8V0t028OvvLm2q6Zs4/2bGMoh6Nzd/ekA1SJH7Q3rpVsM9Kt0h1NuSFrLKYamo2VbpRsi3SYpqUBScsdJLdNb+JmHP60FEFUk+bIpPc60RkLLl4N3gNhApZdLFEnxofuCR4ND+pMrQ4qbmob/vYOv/fPe/H3gPZ1ja9S7EZD4VZmirGx/sfnV5Eu+178vZYfbb2/2v5e8jUps3LZqFgs//dYebLJ4Lj/Frk14aP60MSA3A+CtMYtBiyDxZksKyl2oLW8zVypR+9a7F8cW9LbWochiV6dh+jVIkk8zi6083UanCthC96d9C92Lcqp9AED5mjdBoP5k/GTlm2hyhDYryR2E7b9kUvxSZMs0qhG0bBKFjFPxi9FsP27CFDy92zqo9O/D/JfPR3/ahZ8PDmbeuj057do92+I3PE09bGnm2/bsHKQf+p0fHwWUIt2Ff+e6ppYSX1hZfbfTF7Jtq5ZFfV1Ffh91efPpl/aFB5Yf3FTbPbZHasUMQUwD75AWXJ8+eNkweCLlJv+PjxFgjt/SX1Su0e7xpp3piZQk68oI1t5yno3+WfhKiiQebSwyt3Csx91ntC/JZG8qWfd2F9ywikhvHxwswR5TeXwca2KuowowKxZ9HNA+cvrKxx7tRJB9UR8sI3m6YUtCVOR0995Rome1wTU8ldcDCme8mpGeoNJwR2+rj4D+y5iMQFmB061x5ov8WzXidxX7dSnauUPeiVET62taOgc+aif9HPUAHiBzf4xAdBPuQv4ru3V5zqzjvM79zzpXpt4XLenk7i7PVS1L+qzyDE+B5eZV+fjmqagVG2KGbWtKBWFU3HYpK2XaxryEc6zXqiC/UMJ6yQ7YW807+lqOCKpiY1YOnrgUw3rWy89lV7PuHCh9vwFiOCjbL5dVS6/zVrJEyM8Fq5QsKvnQT8NTcOGznxP+afEXCzBdC4ImjqSkAluEmEudhwuhjkJOxET22s1PrU4bDRKGnyKKkWNSOGHZVqlp0YIOs5PRCYUxAPE8h09Ix4gNHtSbvUzWpTF6vZTR70JOYZllUjYFGnxoCjsVnMbYC03TEB6qXVNvzIiQxtzKpC+jaiI5HlXAz0Nbhbibl5CXwxzEzZ3VKQ3JVSW9gV1W1pjc8S3FQvCWHdaJa1V+sRyUifTKgi/QFHlV0oaTCZpuEYBzDQ8Jbd4K1vUxVDRl67jMqy+26Xpx8RzzuEgzCYdUi3sUnMaDDAn7IGM8Q9B2xces/oSQmCieQe1tgQqYeJnm5a/c9PLPAta3ylDsU6Ztd7Ce/qmb5Z3nGPiYtSWGNR6a7QelhCRSA57WLqTf1giESAvV5O11ehNZlKHYSRsMpF6QPuGjJGQeIeJz4I4yM6u71tf/jopG5pqG1E/yR3kWO+76vQ5gYEW6LUZuixRmcBRLVSrXAKhUyYTVLvEaq67LB3i7NhCOrpXlZ+6TjKrAmtt+pyBYjDk+mxA/siA7BoKlT+87Qbx1COLwosA9xWua9GKGsi7mF0d5PFIa3qNO99vysYhoy4iQt2cuLZYx41hjigfxlI6fS7f+8QnxFsx/cBWrYet8AplXq1Mo6j2cGWQTy4OGgySeq8MROZi58p8gp46E7Yw1rJ5QBmzW50OPUIE7BCwfkP2kWCAHqOf+V9inLDdxfiwvPxDBpUO5H0P6nj7uKaIHON4/Exs6QniiddHedB5/dp86JeK1LsgXuB4fy42R+H2zT14kHiIABE68WmBV5CrgS0LLSTMz3krvMIcOeDVwoLdVsZwqwWHDQ4Xhuyw4NX+vUMH9kIHjhy23YcUcj5Rrl6HLUzFNt3yQYvdbHeZLB7PewO2f3I2WEeHoebbX8WdOPvHlg7U0PCM3OnltKiL1dx4tTcjs9maJs3h1OO0OFPI7XXGACRp0MHShoDaoK9TSxXWSeStQ+D6Q2emyfw50Hj1PeJz2sI6cy6lNuqjYszNTuiKddGeVgzDrUqsa2FY7Es8tkzjU4nDBqO4Qa6sSbvP6Y/zhP+Q+JFsVvKw/4Cu04QGD0vuTSTEY8FjZjv4q2SWKJndVgPjakadqlzDDDgUWh2uQFVTrrKsXQ1bZRIUc0gR6fWRhOCYBPv1dqkSqI7e38c/mXfIdwqvElME+OVqK9edH7R0JauMcFRs83CTcDHMbbG7moUGWxo2dOR7Kz4l3iso3LA9ck1v2Gj8KJVgavYpu8Pm1grLp/lShGMWRgxQKmPx4UmdJgoX6KqashqvKe9/MpnzocgfhJYx6igc98ZE4qYKdM1qbmUJrUlcWs32WSuloOFlCknx9V7nnYX96VxrcZDlrwv4mWB590xPQ54nXDnmQDAVl7mi/4R7SbPLplY7G3nGcJcvzxsuGtLpbmdX7vjkRN3SVgJX6YiECBxpbQ4dJr/q46ZeKrnivwIiJf6s1hwr32RXPPrwU/fwa38mF/QKGjOYdHNYujIEvPrWtBrztps1HbgD7uqxBGq11UKOs+AyuABS+7lSZ5WEx7nF4AD/kjOseyMgXmQMMmWkIz9CEX8njga73nB2O4GIRq616DPmqC3ocykdbD4qtQVrq9dML5fX0V8+miCf3fXZ/fb8RXsq/F0GfcJA0evT3RZADEoOvu7Ya6bDTj3u8ThwnwePWqBMu7m2NmuGUkaKL9xOsPaaZ/5gR26/mwQrippTG/o1sWoLhuuNbgKzxFZmygcszJE6BEyfL02eKXUSfQQ+Uhq9vRTMty/YvmkBuSmPkcvbSnQRu06WRo6Vrh7/cNAtpfXbS0HFRBl7nJrdeo2y7lrigWXMq6uzJ25QDt8A2leCHtYHnx+5vyp6xvsLjJKV2sa3/X3+zRPL4heWAX07K0L9/TKH2Ni6oJTdkBOgl0b26PCWNVudmpT5rp3RtrYd0VZNaZxWB/xaXU19W2zo9Gh8X7pVX/4dIy0HPUDAkRgZBD6GyN+CFTDiarmFEbPElpVQ2c5VCpjnpDpecx8rmW4elO7xw6hbauaxHvCPyoU+FCaTXTOP8eLsY/xS4fTFsdgATnqIC5uKT3yPqSvL29jRgA/yjQBQ31kPmv4J7voONZ2swEwWr3Cu54WaI8pD2V0fURCGhKjH5F/jymnCVNryEIVvNAH4AcDmhnyaa+JNZ17PZsrSVn2119E610pbfXu97+xD/e7+ds8G/AE5WD+I++/JKvsn+fPUf6j2NLMG6b/QX6B/QLdnHmUemVmY6TuIM8Lez/6S/XHuPu7L3Pe5zzhV8fgJ/r/8e/zmfFZQYbZwoHCo8DvKaoqIcp5ymfIG5csid9GtRQ8WXSq6UvQmtYwqpNZSz1EvU7+iNdAytH7avbT/VFN8pPhc8Q8lq0pqS7aUSNIh/w8VkyNyID9ApOCee+Dpi63ZYMZqHMbQcZbp6/r9BlS/+5ePpXb9nc4zaw5XfUAsbo9AwDL99W2lv+HhUO1oEZTinXinFZ/yfdu/5rHZBf7g3Aps1hI9Zq8wc6iAL+V7oBWPAE4Swe8itQRnxDm6ZcW5QYGvFCjH5IHsd8RWMnfkdEpRxvFEk0oWRak5XCyNFGMxBVNqIhPOIURckm3QmjdkkInUTdGUzAhiWRSo5FgWw8oHVHWPSzRapkR+Y5FnSdAlpuHVeHVTyen5siipqzzNeuq9ZijjWatJddGQM2Y32us9r48kRQC0jWkpNVJQwvlqKu4rcZpCV57a5WRIiN+HcSkv8rBLNS74K+uYxs23NN1hLZp5vl2YIzFv/veXNsQIZIIrJZVueIRSgPIuxvQvf1du3JUgpzlHbqSzbYVQ2mMRCy3+ETu7d8c8aoxosuykviyYoFxCubrsEQss4OGfVFp4B9F01BdbeRqppYEB1sXgsX9L7/Lay5//arzzfmtkfVNooFqghWiiHQvOMLReULGJRRyd/evvAq2ZrvXQhlJNIgDT+kET2nLGjYH5mKyxFWH3YnpxaI3In4FWgL7Q13eb+IQ4QecN8h5gXIN/hYEjnBJwFsQs20sWWxuVU2Nq/3Hn/BQgvTGnl+5IrCairX3nxs9sGE/+uwm34IO34u2Nmi0OdTCphTWRYSfYKGtYl93uslw1xpg3VCqdcCOFkTieqgFUR5XtJM64akoFX03X+0pV2+Ls0kIlS6k07zh9DvqqtDae4BuyTnC7bsQN1U3dWeZjbga95zNRbZbky3/9/Y6tgmqQGNdlQKkp5Roi5wVXsWXS75/69e8q195v7Yz1X+x/QcvkAIVtnAr3BRs2QVgjCFBOTD127ZpTukxOoc2jQE6O7n0cPTSanHz5XgLBgJlErAKEbxPBW2AvD4mig45xdCisFj9LtjdYEPtjMnC5lWQwQgfAyQrGSfNoCpTc0jvUw+htI+grp6bzMuIZyReTGXE+DrMnvTgAR1cKCOKr0sSr3TMq6eOdmAHq4xHsHHv37EL8yV37lq//eae2r/gZQ8R1G4g49QVe3jSjftEK7oW/ke+YsOF7WEYo+wcDVrBlwo5LEh1bYeOwAXeBX9pAVUfwYsrIicxXDkravu6gs37ddZtazszOQQiaLCG/U0Xi/uctYx68ZqfSRO96wd4P30sRD3TJ8SSBRZaQP71/FyLE32BWZHLpspCK/+NaHt6++6z+EQaP/lyuFtHb+q1lxsKWCHS2bTU/WscDZyevLYxgMII7UIg3F96clH12z1fG+ZpIyzjJS0kTTo1qdzCmXVLxdLHI2LSYIJNK8mQujCsYxeHKdji9kku4q9zQBsjKF5pkGl28a5SLNS2zoNt5ca60Nty6wjO03WuXflVubZED6fLB81cZqxLaLjKHEKpBUyMsZ8NSQqrnSFQooDNHf/8957ppV4K8zgIZRExhyk4fsS4oJM1X4cQRuxMvNk9TUu5Xo+IcWnPN0Fbd6haeAkvD+UoYwtZ6On1LT+Abqra94/V6rvdfBkplz3W7KeD8uFgEnbzjy78K9Pyiq2ncy60tUFjwWfFZC3oWayyvOHb3DaqyvL5cxzQtvk7TyXzN62qK6MU9O5u7vuBs7j7XRMHxnJJlOajNZiaIvG4veAGLWCz4621O0V8+guPlfM1TkfWDBsVy3W0Mc3SBIaJUwykKdOiD1UNHdWseycV5LkpKY5905snRs1AcO3wZJL+sOHHs1+erWavchzJDBKDhHKqic2EJHqzCF38K9FxF13WxzHEa4oP4oNUMugOue8RyxqpjE1PxI4MfLrh0yhmgOb9zejLNFusqZGirEikYKoNFAoA2x+oCVbYT1bUP8sUwzDq8RxqltJmx/JtmsuBsth3b1lQ7ljCuZ22FlttJVbkw+89/4z/ADjdYV1c2EiHl///y3weNve0ViIIt4iFzGQ3YT6IUUJXKYHUGvibj2YLIQ7JPCICqNI43WqUddELl+LlCPiPjaGvdAH8lPu+4J9cJeAhyG+D3r14+5MPOsfIxSKEpmk1guc3aWOkmYmxlW1PikhszSAEHwGXQoIuNZhlXyxk2sKDE6JSVBWsI8ZhU+az1/89CXGIK1N2oniZ2aSB/0I+tbGW0cQrRLRgwPgCuQH7v588Hp1ZLQGcJO1Iu1z7jTu+/Whqw48/efxMQ7Vl+/2BwTVFD5UOrCICRZn+y5n5LB1fKh5nfjLmZZGzlf4BYIk6Wy60d3iA4hzN/ZsylT/O7SnD5xpfcSG/gtq1NLdx5CeCeI3cOBtM41YsBZhgJReS7UNzjlvRDuHnk8ecUtXE6/R5IoBjLBrKla2ExdH9dY1lJz/Hx04XWQ1df7JQ9usE/ByyGsDVCHnzeNkBfbvb1Tcu5HblvXkrJD5DcVu7gYeGI81QXDAAC7BTHtTcxA11dTUsX0ydKsuvy27XGM8KdBpDAebBbu90dIyxF5XxmFFH8UJSk2U36XVW9kJ1FtLArkMWQ+LI7Md1qjYgH7qUq1erhYosff2f4rUPGhvnZ7p6+RQS6cIbQj66//ffrNhKPoyiOI+BdeHecBLzRdjCbwb4ny6KpynRNQOYqdVGxyqAm9RBt4aBvW9ZhlpCow1AVwtRK0rCQP0XCgOtmbMkQabShqYjFEtqQwbB2ViH/mgTBko6hpfPppuPt1U2n3EauR/22suNpp/xD0UJQYgnxkpYkoHGGKkC60oTQ9JpumByn5aSJAUzLQPRkvrYzfiChQVIK07nX+BIhS/lkQ9aRbStO0uH/5lB31Ush5qW7LtA29EJtAPyZpuw5zk4i4Bi2h3jT8YgIkWKiNdlMmZVo0UdgLcOo7Xp2geP9FaZGGjTQmlAC7AwzOVUrRi1NggxnS1Ex51eS5kJD0If7FsGlfz8R9dJMdxVNQXiDfeSFKhPbmZmagh0M2yuGHWVhDvRjdMu4lI0Ndh0VNpdEGjVMV79KUvnm4Kk9V+YByjQX+dXxxalTpQ/Xg7HdgdD3h7YQDJgFwS46F0xlA0ksn8m6JzHZ2hOG1JSU/eBUuro78M0stZYDmYwi2ElkX1lRk8QWlowdB8vqxxX5+IIxSVam232dcIY1JW8jg8EtuNmaXStDHGpFFQ2FxH+XpMjJ5oM8Q9c1qa4ZvQrvysoe/yQZWPxoUMjsO6zi/VXpxKpkxEqEvSBWyrJ8iEWpbF1krD4qmTVNZiBtiyhapnGWYT6IdcV1bYuajCpZ5kxRcq61EzUhVA056MVEiUMjRcTzLUeTnmDmBV5J4CxNhfCeiOMlvjgLKu06KG5UAuXVVaJxqug5eUHQS3u+bTK6qmGs64P8UoinCGZ/PrPmj4CsO17G8xweyKBp6phOF9sQra+dHWFql0YUtBBlLjDjsslZVUS9MEqRubbUQJJEYVYFZtSApRagfrpUbZpCeq7cqVEYIvDsir16vMlcLl3uCypd45roQ+uUl6uOz93wpmzR34ZmYElalh+hJZ4RXUIcK9RLUlHNlQK+IDa7TYaxQAQBUBtY2FP+UtJUQ90dx4ukwTCYqcq9TA6GRBZR2fVCtRhdGyeTrWr1sPnqoNOuTzSSqFSUlqOESmbrAbFvmvWBmtigMcIUp1P+1jxz6m5VlVwDK4XuG6hdOputsaEQg7irvWALpCtJ1w/xtlUCZ7y3CY+AXAvk9d1myAJzS7z0hA+PaSBBMug78FhGR8BcGRLCy/HypuISaNtpl81AFR0nvLKsbLU7FC7G27W8iXijQzJUgqLihgdpmkR9kmLKHCkTBxfRLPXcbcPzUgXjoiyT/gmVI5PaGjCMm283D4zWoltTKlfb9N83ar5oIIr86ZONmLs2bOoSVqTpCk3QyDSShU00xXTaoA6ToEG3LMFZhqCrAeIJDwlChFgnXo+z5w4nYW7+I1ckDhzu33djDdaZfCji8Ga8sRGtuaTmZ6RKYsVWhL25fcqqRrlDYkTtbBOXjhdpyk0rIEIGYJahoy3LDUk1yxGraJSlr6IzVd4Jc+6HLFEuF3EiLN20He8yMhu2LB8LXZa9MXHMVrQgqW6tsCHGgbSnt1jUehm/JGhM7EqtbgJNnY2iEUWU/hoDpXi0fsrEKbNbjgKN14vXrweVFdAOv8QmMkTmomB/FHm07HJVO3P+Xr1Y+X+YSpRyDtiSx5AmUdiXSwTmKy31gBgLISYqorlqspJEHNCpCmPo/Cc004xZgx4ny1dONMWUpRp9XHWL7NQbJ9KWiGRKiiAmLKc6qHMS5Bv2GFFxi4HYYDpWG6z1pFqVeRPfwJKZ1bFyzI3mvcASCDqr0w3Ra1ae51oycbOEGhmio8lap+p3rJ6RkkyyWP8gdWAjAhg4w7wDoAURjemKUSVCAzgeZJiAIzVIktK7zQpl1IU11x2vOy3bXBnfKs4OUUXF7mHLsv1IkjI9aHRpf3beatnRIvWcjmxIxAZr7dkX+5ayvr0owVr7BSmFUGZaiCxTGNEKECkRc1EYk6GrK4wqDQsuy8R9KOSpZL8lGzLVay1Ueky39Tf3fZzM7BontgO3brUBxbdwua0LC8OVQJDHrBjgXaRL8ivHwEeIr6J7TwBhcFfgTnuN98fi75zbOfbnCG89XX09PUQOtUZ1hAgjJdr0ylYQREsMO20FAUoYittZgbiayVsQGOm+sbIMzWyxOhwkTaf7FR7hF6qJtBQnHqjiA9pfORa5vMkNvnKk1tT7bjprphSbdbF8xN0jE0PGJIp6loKFE9TBsCGzNG3HtNX1MuTn08kQvIZ0Q8s7gcxDT72XZJks3rNFGD7iNOQlvMYkk5kb0GqdPfKt+olTJct2k2olwipYkMbQFoqRI81FCVyw2HhVIHVTev/fN2025m7i+4bFA40MMt+c4HV2bxzd5rg593gDINjtj6ejB1z3GFwwp4W29+LIG5pk8Rp5cw4IYE8dw2dPp9NPgHl/vsUX8YVGP1iXqow35ufOY9gZgwRg+yObrYvuqHXIQAAydyp/WpZLmokNHfToUWqwk02VjtbTpYXFalbk8TpCOEzTksjhjbAfCXrddffJhh85AWnYoIvrv4/7RbKBsUUCHQrks5zu6LrlEs7zHMfWJNEwrhCwQZLDR8Q6EHd1F4MaDySkqOe2qW3FymV6VpPJoiy5NqytK43oOtRXUZFEd80000K23qbcgItAq88kOxpoFOwDbgvLCpIoiCjidEm9lPcTQMwS86CKxX1pYo5IXqkusdlp+ziqJdO9RrseiRUZGdlBEeTz9SHdsXWpwjRIsUjdBpmb3hx9sOPZweHR2/MkXL0K++BaGTjv4G2eN0mIM/TE/KmEyNgyo8+GKCybJtlEk0jwY5gwUAlX3k5l9dWNO/A4Hi51OqWA90E9xcPhMDQuraOgLOZP1aIIP9C4AJrtb9q85x0PD+eM4yHyZN+eVriPl9dS4sVQwcYe26Zb6jQCz221z0kWvKKpcmkQrFV1LFISPWzTEDKk1T2McUpV61lGqQuD/TRCkfZ2eT+CDprFW3Nt5ine/eG3P/1XICLwm1snpAxDOPyFoA40jY9vGQwTXoQ37nsIbNtXt/YzrsrM+Az8GLka8OfXz94VrlZ+BTTegrcsi8LyKq9Aoctxuq5KJItQHJdSucqIjVOZuBn8DoShGUUmlfe4GwYlbEZkaVdrESeqcjpaNdPEcdJMWpOTnU65XKmWo1qUKJ6WEXU6Ym+570RKB52h6auMPWBwiwwFHoibnmJ+kbpXHU4emML8RIHxLocjZ5cnR+Ay1PZz64s7mLXRFJMeUvcXwvMtMA01v7hvYz7eJ+YLTKJ5vI3FakVVZBjps6RiecWQC0NbC3EDtR756qCJq+txZSKkZwYTO8Pry32VdWyocw1CLL/chPXpOV3vDwrmHIQissh+AYrPO92adk7Q43QW5uECDyS+TflHccFeI4fHXNs7G5DsjsGmuLQ8wq6MoHzUNJflvWGu8vTjkormZxvjLCiT/rqKmqo46BmW37DwZLUVzqeawGHbMNrWURwFbg0HozXC1oMOISrALpfLNloEF6naj6BxSYEx5g3aTXWRkeBkibRCYkwuWmoTSIq2loWk7KBt6botW2OpLEp1DyI3qaLZZCM0NM36HA22JJYTdxJOHDtf2Z3idGsJJ5BzkQvpDSz659JzhAsl7wZIYCU/uAh4Hj+Je5DTME1fC8yb5XWClTCU/XnF2fWCRDOHAcCovenC77FRVujhwVoUVaf1qFYOi63Ukma9HO8YDLHzwkyXkLNxNrXrsqzpqmCCVpMGzrcmfo8TSrHFPCqiZIHWDgOvxuSK5VWkeGpCigQ8hoCAaSVkg1Qaa6HwsvY9xZ20+XrlbKPXya9VFARgMsKlAsqYJAEj1EHU9KUDlrHcNms6z1TG3Dp9CMkmIktlSRRfqli82tc7KaBDyN1W9Xm5RLVIjFutrZ/d2p05tMJ4qlKxLVdKQek1xqXtyrI+NPgDduRpsTxOMcJ0ElNahgBin4WRpGm3gItgtjjLO6+8CPzzt0UgkYgEhn2BoJNH0gNrVQj7SzVqITMgVGtgzO1jsIZVKFkaV7PTnQc0uJMxzsVxUihFKAveJEoVSXx5VVC9Jh2Dfa96Ps14gzTsU27WaIg8S6+MJLS+75kRql1egDqJOgT97N0p+nKELtwS0UsRjWEEZ+e+qUYgXoOjtyaZkYNrh0f0bPXYEV7q/PrxkzT1184/C6K4V95cTqrkJN9WUI0Mb78klVyZvGMOavuUy5jpURiDRV2CqJSiK1+W4YTOJSWkGyH6dYsxvTSrBuymkCU9vlLM7EAoDygeOBxWMGm379glSk5gmfhk4pP1bV0S7RviCssap3uLWg2j7T26ZCgutOHVJa/iw0zXOsVQ7GrdHryIeZEAyMe0DbStFXmrv85Uq7P96PSLKrl0PzreWjcebYAU51gN385VD7aCFfmqpLhyaAR20sBXafDnDcv5y9X9NdotyRnoyRzyHelTup4OsB3BnGg+Cx+xQMQ/oOtfXuee/R68R4lDQVBGBMGapiHvPJy58nLQwok5Aii+ueY9BcELn2r8soBuAxqoKvQVCAGPKSUzWoA+5pvgjTM/ATnaPggwwKCQjseBhLCCWAhmdj/J846ukgMOreFea1MzWze63bYsuaJwKtt0/WqSjNNxPMBRgLguQ+ef+zNLL8Zq2aZRgHskT8sw7J9nm1LEMX1yxTIjKd1arXgeRcYO7r6LjB3u9Cb9LjKDfCMvAHIebeM4xjLNAB7zhCf4Wi9wXxZc2ktdelreH46NQtfzzMoxToiCr20p+bLgobodJZmGR2mMgWqRXR0rqxj6V8pYD7MMTze67IqGpisCpzpR1rXE6qE2Y3CaLtbSMFNmWQ/Oa0UQKjHih6xI+KqhmyQuMVqMj7XtW43IvLSuHyf2CYsN9gy32VpzM5Ku49eKSjGxoiy4VDSmpjmRHUScbDnY3cfcJZJBkqSr+xK7rl4ohAWVo7fvQZ7GleF88fFVjHUA2OQ+BTx47UJSU2X5WdgiMgLm4Qmh17VaI/RBYAC+EvSn/zrpvTnX8o13twnRQe/9667z6nDtCdcqxYfwgaZJ7diW3OwWnE3CMA3J5aU2QYR4aJoGscOEWjliIV1Y394S54AIm9J4xRquZYpeeV0zYwFvf3nhbzJpSEUYmx6poSER9u1L9hkoF2vFSa+CNp71R75crvqy7DUGIvIn4onmDhIqVL6mECsjWrmZJnKgCKUUL7nOyHLh4//tRLnPyg6fz7q2w3V1Bm0NbZqsjG5AHpiTH0i3Fnc86g5s9A/PQOkIGX+zAQRAgDBDkBkviaPzz8HDxfoA6lUw5p1wW7ximnnQAWJwjMu1ziZzvvGiU+Z2bYS7xurO7S3HcR91OnHZNM+nRsDe8JWyUrXqRG8ua/7dLagrC+G1eO2S8gwzl7NGGzK3kEzy5Szqm7U65ybJ/w6YSRFsmFh2iELMr4YSWm+AxWRUL6caXrztZ+xIePyI3xN0XPBS1cxy1TF8US23zZR5Uq1+6qtfncX1kxph1yq+X8XyVbAxvxoSWe6DIM5J8ZnELXr8wx97JKySZVl0kyGNdjRn8Qq8IgrDEoHBsFtq5WW33S6ohjiMmic/8e56l87WxbCPYobBqgI5VjV65LbJEgcj1r7XTSmgZnWQ0m3VqVY/CTdDYq5XpJctzviOmZmjODpdY0Zz+j61tzuXRm6aoDIMLo26g0FUkjfP/wnZFYccozugmMssae+aTvmdXm8xQAut2HZbVcURCWPL7t3NzTptk6GjiAB6KwrS1QqRGi5bDWLNGoD+lL1qmeJVWZDyC+XbyQWuCztgA1EpaSqKUX+hkVCoBz4iCJFcXetnzol/CEu1o3WwerAFRIZIGDaQE83NQbuF2fQx8Za6fUreuC8EVHtzvlp74qXbMsygjfZEHMO84b7dLlOesY/UNsSTUhq//+/9wa9/g1ueyEVROQgQLoT0Tpx99mtxiv1SnzKpJ2vpY6ZaVKtW859eC+Ko5bqMfDE6oIBiGsW/vag/GPhLR0q/3LeyFv4BeG26LMJwTlykl5PIuLOsbNa2zTdt9+yjzTH71+vaLHRO28wA56th6ObbpIGs408ef05qTOiTtBnJJnOHf/zv9fdxs84fL+ec3xqgi8GOtKON4rAdK0bCMToPY5gtVav3tMOUefzxmxrCLpUb5hHydgAecnwTz90opFRVQdM4Rnf0LbqIx3cpHMbNcSumrSj6jiq9iEOUYgs/XSn5QfBlXXXvdoemzbCs/7zzr/857tyM3xpJRjkFUM8sYIcKXIJvxN+3aJqZYfF8PL8p90cUXe2AQkQtpkNajJZgS8KZJ9plAIssAM+EfY5RCodJJvZmxuGeip0b7ZFkba9XijmP8bDNsh4VRo6wxteFHqMMFsyoKw4jYih/OKuW+3+4BVCoPludnEjhjXeiPi49ZSwgXmnx/I7dCyuLjP9pQfsX4Pf+5zuVPa9+NPrT9KD5HvfbAEMFwh8HioMdQrEMgoaf/7rnt0bh+kVFPSDbVtG1lbIVUqlwxBLhdIlerrbi1VhCGPKUkBrdQge7J/LMkXXm65HKW6lITaL3EpV1CbWG5OscYi4LWT2BUVqKHod2K5EM6sTZNRUFZbGj5cpEQ5XE92ETVeMJtJ2KC1gYgXA2YFQXXW2nqHtAtVUk89BAODFN/wWTSCqVtWsi5WUTPUkdB9W56boXFCiRDsRpUhuJI4/uIqpHNwFBHhPOBaK6SuEXIq3IYt84IlJlpPWv0toyU9RxzoTc7BMgb6DUFSSVZas+/pIra37lpVBRbMX5gqY+55SH8yUtcbIlwcEWRD3Pu+M902dgA8CZMbbBLHO9YjY7OGd2y31kDqz059qh5VlxujA725kxzl5mWRzEbGbmNNVRgTYH5idqDo1zw4GPLMwATJdu6/TIaNWmD4OKghJcZcCS1MlrdenRov16RGYDTEhpq37CNlHSi4LZdJ9uo/XkN7dVRtjqVOJkEhvdQb6xlbtSg7BvkKRlZz8t1GF7UkqrfjlmrqYio2hXDLx8OmRnkAqRckKkN4YblNIfMwu3MRZoTWmi/iQwA5ws9nayG9TXcAg894dl7XvZsdkW1SUn2SMaYjC/AH+p09vmVOAHLzPy3+d9/CA=) format(\"woff2\")}"

const DISPLAY = "SrDisplay,Impact,'Arial Narrow',sans-serif"
const SANS = "SrSans,ui-sans-serif,system-ui,sans-serif"
const EASE = "cubic-bezier(.2,.7,.2,1)"
const PHONE_H = "calc(var(--h) * .615)"
const PHONE_W = "calc(var(--h) * .331)"
// on-screen width of each skill's device; the side words keep their distance from it
const WEB_W = "min(calc(var(--h) * .78), 64vw)", TERM_W = "min(calc(var(--h) * .72), 60vw)"
const DEV_W: Record<string, string> = { phone: PHONE_W, web: WEB_W, term: TERM_W }

const CSS =
  FONTS +
  ".sr-root{--u:15px;--fold:0;--g:4.4%;--row:calc(var(--h) * .06);position:relative;width:100%;background:#0a1628;color:#f3f6fc;font-family:" + SANS + ";overflow-x:clip;-webkit-font-smoothing:antialiased}" +
  ".sr-root :where(a,button){color:inherit;text-decoration:none;font:inherit;background:none;border:0;padding:0;cursor:pointer}" +
  ".sr-root :where(h1,h2,p){margin:0;font-weight:inherit}" +
  ".sr-root img{max-width:none;display:block;user-select:none}" +
  // ---- winding counter
  ".sr-loader{position:fixed;inset:0;z-index:60;pointer-events:none}" +
  ".sr-loader::before,.sr-loader::after{content:'';position:absolute;left:0;right:0;height:50.5%;background:linear-gradient(90deg,#1d3f7a 0%,#14305f 42%,#0a1628 100%);transition:transform .42s cubic-bezier(.55,0,.75,.2)}" +
  ".sr-loader::before{top:0}.sr-loader::after{bottom:0}" +
  ".sr-root[data-phase=slit] .sr-loader::before{transform:translateY(-101%)}" +
  ".sr-root[data-phase=slit] .sr-loader::after{transform:translateY(101%)}" +
  ".sr-loader-in{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u) * 5.4);padding-bottom:4vh;transition:opacity .2s linear,filter .2s linear}" +
  ".sr-root[data-phase=fade] .sr-loader-in,.sr-root[data-phase=slit] .sr-loader-in{opacity:0;filter:blur(3px)}" +
  ".sr-matrix{display:flex;gap:calc(var(--u) * 2.3);max-width:92vw}" +
  ".sr-digit{display:grid;grid-template-columns:repeat(5,calc(var(--u) * 2.28));grid-auto-rows:calc(var(--u) * 2.08);place-items:center}" +
  ".sr-dot{width:calc(var(--u) * 2.1);height:calc(var(--u) * 2.1);border-radius:50%;background:#1f3d70;opacity:0;transform:scale(.7);transition:opacity .14s linear,background-color .14s linear,transform .14s linear}" +
  ".sr-dot.sr-on{background:#dbe7ff;opacity:1;transform:none;box-shadow:inset 0 -2px 3px rgba(40,80,170,.35),0 0 10px rgba(120,160,255,.35)}" +
  ".sr-loader-label{font-family:" + DISPLAY + ";font-size:calc(var(--u) * 2.9);letter-spacing:.01em;text-transform:uppercase;color:#eef3fb;line-height:1}" +
  // ---- nav
  ".sr-nav{position:fixed;top:0;left:0;right:0;z-index:50;display:flex;align-items:center;gap:12px;padding:calc(var(--u) * .9) var(--g) 0;pointer-events:none;transition:opacity .5s " + EASE + " .2s}" +
  ".sr-root:not([data-phase=open]) .sr-nav{opacity:0}" +
  ".sr-nav a{pointer-events:auto}" +
  // tombol bahasa di kiri navbar (menggantikan logo): pil putih yang bergeser ke ID atau EN
  ".sr-lang{position:relative;margin-right:auto;pointer-events:auto;display:inline-grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:999px;background:rgba(13,22,40,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 4px 14px rgba(0,0,0,.18);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}" +
  ".sr-lang i{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:999px;background:#fff;transition:transform .35s " + EASE + "}" +
  ".sr-lang[data-lang=en] i{transform:translateX(100%)}" +
  ".sr-lang button{position:relative;z-index:1;min-width:44px;padding:9px 12px;border:0;background:none;color:rgba(238,243,251,.75);font:700 clamp(11px,calc(var(--u) * .85),14px) " + SANS + ";letter-spacing:.06em;cursor:pointer;transition:color .25s}" +
  ".sr-lang button[aria-pressed=true]{color:#13284d}" +
  ".sr-lang button:focus-visible{outline:2px solid #7aa2ff;outline-offset:2px;border-radius:999px}" +
  ".sr-root[data-nav=light] .sr-lang{background:rgba(30,50,90,.42)}" +
  ".sr-links{display:flex;gap:2px;padding:5px;border-radius:999px;background:rgba(10,22,40,.55);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);transition:background .5s}" +
  ".sr-links a{padding:9px clamp(12px,calc(var(--u) * 1.2),20px);border-radius:999px;font-weight:600;font-size:clamp(12px,calc(var(--u) * .92),15px);color:#f4f1e8;transition:background .25s}" +
  ".sr-root[data-nav=light] .sr-links{background:rgba(30,50,90,.42)}" +
  ".sr-say{padding:11px clamp(16px,calc(var(--u) * 1.7),28px);border-radius:999px;background:rgba(240,245,255,.9);color:#13284d;font-weight:600;font-size:clamp(12px,calc(var(--u) * .92),15px);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);transition:background .25s,transform .25s " + EASE + "}" +
  // ---- pinned reel
  ".sr-reel{position:relative;z-index:1}" +
  ".sr-stage{position:sticky;top:0;width:100%;overflow:hidden;background:#0f2140}" +
  ".sr-films-bg,.sr-film-bg{position:absolute;inset:0}" +
  ".sr-film-bg{opacity:0;transition:opacity .8s ease}" +
  ".sr-film-bg.sr-is{opacity:1}" +
  ".sr-table{position:absolute;inset:0;transform-origin:50% 50%}" +
  ".sr-root[data-phase=open] .sr-table{animation:sr-settle 1.1s " + EASE + " both}" +
  "@keyframes sr-settle{from{transform:scale(1.14)}to{transform:none}}" +
  ".sr-layer{position:absolute;inset:0;transform-origin:0 0}" +
  // desk mat: meja gelap di belakang, alas kain navy bertekstur + sorot lampu, jahitan di tepi
  ".sr-felt{position:absolute;left:-3%;top:-3%;width:106%;height:106%;background:radial-gradient(90% 80% at 50% 40%,#0b1730,#050b17 80%)}" +
  ".sr-felt::before,.sr-felt::after{content:'';position:absolute;inset:7% 5.5% 5% 5.5%;border-radius:calc(var(--u) * 2.4)}" +
  ".sr-felt::before{background:" +
  "url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")," +
  "repeating-linear-gradient(45deg,rgba(255,255,255,.018) 0 1px,transparent 1px 3px),repeating-linear-gradient(-45deg,rgba(0,0,0,.05) 0 1px,transparent 1px 3px)," +
  "radial-gradient(70% 60% at 42% 32%,rgba(120,165,255,.32),transparent 70%)," +
  "radial-gradient(130% 110% at 50% 40%,#1d3f7c 0%,#15306a 45%,#0d2048 80%,#0a1a3a 100%);" +
  "box-shadow:0 calc(var(--u) * 1.4) calc(var(--u) * 3.4) rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.05),inset 0 calc(var(--u) * -.6) calc(var(--u) * 1.6) rgba(0,0,0,.35)}" +
  ".sr-felt::after{margin:calc(var(--u) * .9);border:calc(var(--u) * .14) dashed rgba(190,210,250,.28);border-radius:calc(var(--u) * 1.8)}" +
  // blueprint: kertas biru, grid kecil + besar, noise halus; desk mat dimatikan
  ".sr-felt.sr-bp-paper{background:" +
  "url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .07 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")," +
  "linear-gradient(rgba(255,255,255,.17) 1px,transparent 1px) 0 0/calc(var(--u) * 12) calc(var(--u) * 12)," +
  "linear-gradient(90deg,rgba(255,255,255,.17) 1px,transparent 1px) 0 0/calc(var(--u) * 12) calc(var(--u) * 12)," +
  "linear-gradient(rgba(255,255,255,.065) 1px,transparent 1px) 0 0/calc(var(--u) * 2.4) calc(var(--u) * 2.4)," +
  "linear-gradient(90deg,rgba(255,255,255,.065) 1px,transparent 1px) 0 0/calc(var(--u) * 2.4) calc(var(--u) * 2.4)," +
  "radial-gradient(90% 80% at 45% 35%,#2457b6 0%,#1a4597 50%,#0f2e6b 100%)}" +
  ".sr-felt.sr-bp-paper::before,.sr-felt.sr-bp-paper::after{display:none}" +
  // desk mat + grid samar: grid dicetak di area dalam jahitan (::after), jadi tetap terasa kain
  ".sr-felt.sr-mat-grid::after{background:" +
  "linear-gradient(rgba(200,220,255,.11) 1px,transparent 1px) 50% 50%/calc(var(--u) * 12) calc(var(--u) * 12)," +
  "linear-gradient(90deg,rgba(200,220,255,.11) 1px,transparent 1px) 50% 50%/calc(var(--u) * 12) calc(var(--u) * 12)," +
  "linear-gradient(rgba(200,220,255,.045) 1px,transparent 1px) 50% 50%/calc(var(--u) * 2.4) calc(var(--u) * 2.4)," +
  "linear-gradient(90deg,rgba(200,220,255,.045) 1px,transparent 1px) 50% 50%/calc(var(--u) * 2.4) calc(var(--u) * 2.4)}" +
  ".sr-bp.sr-faint{opacity:.6}" +
  // caustics: canvas menggantikan alas; gradien sebagai fallback tanpa WebGL
  ".sr-felt.sr-caustics{display:block;background:radial-gradient(90% 80% at 38% 28%,#14336e,#081733 80%)}" +
  ".sr-felt.sr-caustics::before,.sr-felt.sr-caustics::after{display:none}" +
  // doodle: kertas dot-grid biru cobalt, coretan putih tergambar sendiri setelah prints mendarat
  ".sr-felt.sr-dot-paper{background:radial-gradient(circle,rgba(255,255,255,.2) 1.1px,transparent 1.7px) 0 0/calc(var(--u) * 2.2) calc(var(--u) * 2.2),linear-gradient(160deg,#2a5ee8 0%,#1f4fd4 55%,#1a40b0 100%)}" +
  ".sr-felt.sr-dot-paper::before,.sr-felt.sr-dot-paper::after{display:none}" +
  ".sr-doodles{position:absolute;inset:0;pointer-events:none;color:#fff}" +
  ".sr-doodle{position:absolute;transform:translate(-50%,-50%) rotate(var(--r))}" +
  ".sr-doodle svg{display:block;width:100%;height:auto;overflow:visible}" +
  ".sr-doodle path{fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--len,600);stroke-dashoffset:var(--len,600)}" +
  ".sr-doodle text{fill:currentColor;font:22px 'Segoe Print','Bradley Hand','Chalkboard SE','Comic Sans MS',cursive;opacity:0}" +
  ".sr-doodle .sr-fill{fill:currentColor;fill-opacity:0}" +
  ".sr-root[data-phase=open] .sr-doodle path{animation:sr-draw .9s cubic-bezier(.6,.1,.3,1) forwards;animation-delay:calc(.95s + var(--i) * .11s)}" +
  ".sr-root[data-phase=open] .sr-doodle text{animation:sr-ink .5s ease-out forwards;animation-delay:calc(1.4s + var(--i) * .11s)}" +
  ".sr-root[data-phase=open] .sr-doodle .sr-fill{animation:sr-draw .6s ease-out forwards,sr-fill .4s ease-out forwards;animation-delay:calc(.95s + var(--i) * .11s),calc(1.4s + var(--i) * .11s)}" +
  "@keyframes sr-draw{to{stroke-dashoffset:0}}@keyframes sr-ink{to{opacity:1}}@keyframes sr-fill{to{fill-opacity:1}}" +
  // hidup: garis bergetar (filter), lalu gerak diam-diam per jenis setelah selesai tergambar
  ".sr-doodle svg{filter:url(#sr-boil)}" +
  // mode hemat (lite.ts): tanpa filter noise, gerak idle doodle, dan blur kaca
  "html[data-lite] .sr-root .sr-doodle svg{filter:none;animation:none!important}" +
  // mode hemat: matikan efek garis "boil" footer (filter SVG ditukar 8x per detik)
  "html[data-lite] .dcf-svg g{filter:none!important}" +
  // footer doodle: latar transparan supaya gradien malam tetap menyambung; nama tidak sebesar layar
  ".sr-root .sr-dcf{background:transparent}" +
  ".sr-dcf .dcf-stage{width:min(100%,820px);margin:0 auto}" +
  "html[data-lite] .sr-root *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}" +
  ".sr-root[data-phase=open] .sr-doodle svg{animation:var(--anim) var(--dur) ease-in-out calc(2.2s + var(--i) * .11s) infinite alternate}" +
  ".sr-a-float{--anim:sr-float}.sr-a-nudge{--anim:sr-nudge}.sr-a-twinkle{--anim:sr-twinkle}.sr-a-wiggle{--anim:sr-wiggle}" +
  "@keyframes sr-float{from{transform:translate(0,0) rotate(0)}to{transform:translate(4%,-9%) rotate(4deg)}}" +
  "@keyframes sr-nudge{0%,55%{transform:none}75%{transform:translate(6%,-6%)}100%{transform:translate(1%,-1%)}}" +
  "@keyframes sr-twinkle{from{transform:scale(.7) rotate(0);opacity:.6}to{transform:scale(1.15) rotate(25deg);opacity:1}}" +
  "@keyframes sr-wiggle{from{transform:rotate(-5deg)}to{transform:rotate(6deg) translateY(-4%)}}" +
  ".sr-a-nudge svg{animation-duration:1.6s!important}" +
  // kanvas coret: di bawah prints, di atas kertas
  ".sr-pad{position:absolute;left:-3%;top:-3%;width:106%;height:106%;display:block}" +
  "@media (hover:hover) and (pointer:fine){.sr-pad{cursor:crosshair}}" +
  "@media (hover:none),(pointer:coarse){.sr-hint{display:none}}" +
  // garis ukur: garis tipis dengan tanda ujung, label mono di tengah
  ".sr-bp{position:absolute;inset:0;pointer-events:none;color:rgba(222,234,255,.78);font:500 calc(var(--u) * .78)/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em}" +
  ".sr-dim{position:absolute;display:block}" +
  ".sr-dim-h{height:0;border-top:1px solid currentColor}" +
  ".sr-dim-h::before,.sr-dim-h::after{content:'';position:absolute;top:calc(var(--u) * -.7);height:calc(var(--u) * 1.4);border-left:1px solid currentColor}" +
  ".sr-dim-h::before{left:0}.sr-dim-h::after{right:0}" +
  ".sr-dim-h b{position:absolute;left:50%;bottom:calc(var(--u) * .5);transform:translateX(-50%);font-weight:500;white-space:nowrap}" +
  ".sr-dim-v{width:0;border-left:1px solid currentColor}" +
  ".sr-dim-v::before,.sr-dim-v::after{content:'';position:absolute;left:calc(var(--u) * -.7);width:calc(var(--u) * 1.4);border-top:1px solid currentColor}" +
  ".sr-dim-v::before{top:0}.sr-dim-v::after{bottom:0}" +
  ".sr-dim-v b{position:absolute;top:50%;right:calc(var(--u) * .5);transform:translateY(-50%) rotate(-90deg);transform-origin:right center;translate:50% 0;font-weight:500;white-space:nowrap}" +
  // tanda registrasi: lingkaran + silang
  ".sr-cross{position:absolute;width:calc(var(--u) * 2.2);aspect-ratio:1;transform:translate(-50%,-50%);border:1px solid currentColor;border-radius:50%;" +
  "background:linear-gradient(currentColor,currentColor) 50% 50%/1px 160% no-repeat,linear-gradient(currentColor,currentColor) 50% 50%/160% 1px no-repeat;opacity:.7}" +
  ".sr-bp-tag{position:absolute;opacity:.6;font-size:calc(var(--u) * .7)}" +
  ".sr-drop,.sr-prop{position:absolute;opacity:0;transform:translate(-50%,-50%) rotateX(24deg) rotate(var(--r));transform-style:preserve-3d}" +
  ".sr-layer{perspective:1100px}" +
  // layer foto menutupi seluruh meja: buat tembus klik supaya keycap di bawahnya bisa ditekan
  ".sr-near{pointer-events:none}" +
  ".sr-root[data-phase=open] .sr-drop,.sr-root[data-phase=open] .sr-prop{animation:sr-drop .75s cubic-bezier(.22,.9,.3,1.06) both;animation-delay:calc(var(--i) * 42ms + 60ms)}" +
  "@keyframes sr-drop{from{opacity:0;transform:translate(-50%,-50%) translateY(-55%) rotateX(24deg) rotate(calc(var(--r) - 14deg)) scale(1.7)}35%{opacity:1}to{opacity:1;transform:translate(-50%,-50%) rotateX(24deg) rotate(var(--r))}}" +
  ".sr-target-slot{transform:translate(-50%,-50%);perspective:2400px}" +
  ".sr-root[data-phase=open] .sr-target-slot{animation-name:sr-drop-flat}" +
  "@keyframes sr-drop-flat{from{opacity:0;transform:translate(-50%,-50%) translateY(-55%) scale(1.7)}35%{opacity:1}to{opacity:1;transform:translate(-50%,-50%)}}" +
  ".sr-target{transform-origin:50% 50%;transform-style:preserve-3d}" +
  // ---- kartu DEV PASS (ukuran dalam cqw = % lebar kartu; tinggi 63cqw seperti kartu ID-1)
  ".sr-id{position:relative;display:block;width:100%;container-type:inline-size;transform-style:preserve-3d;pointer-events:auto;-webkit-tap-highlight-color:transparent;text-align:left}" +
  ".sr-id:focus-visible{outline:2px solid #ffe066;outline-offset:6px;border-radius:8px}" +
  ".sr-id-flip{position:relative;display:block;transform-style:preserve-3d;transition:transform .85s cubic-bezier(.3,1.35,.45,1)}" +
  ".sr-flipped .sr-id-flip{transform:rotateY(180deg)}" +
  ".sr-id-face{display:block;border-radius:4.5cqw;overflow:hidden;color:#13284d;-webkit-backface-visibility:hidden;backface-visibility:hidden;box-shadow:9px 14px 18px rgba(2,8,24,.45),inset 0 0 0 1px rgba(19,40,77,.08)}" +
  // depan: panel biru miring di belakang foto, sisanya putih
  // bingkai putih (bayangan inset) supaya panel biru tidak menyatu dengan background biru
  ".sr-id-front{position:relative;aspect-ratio:1.586;background:linear-gradient(112deg,#13284d 0 38%,#2a5ee8 38% 40.5%,#f7f9fc 40.5%);box-shadow:inset 0 0 0 2.2cqw #f7f9fc,9px 14px 18px rgba(2,8,24,.45)}" +
  ".sr-id-photo{position:absolute;left:6cqw;top:10.5cqw;width:42cqw;aspect-ratio:1;object-fit:cover;object-position:50% 30%;border-radius:3cqw;background:#111;box-shadow:0 0 0 1.2cqw #f7f9fc}" +
  ".sr-id-mark{position:absolute;right:-2cqw;bottom:-6cqw;font-family:" + DISPLAY + ";font-size:30cqw;line-height:1;color:rgba(31,79,212,.07)}" +
  ".sr-id-head{position:absolute;left:55cqw;top:7cqw;font-family:" + DISPLAY + ";font-size:4.6cqw;letter-spacing:.08em;color:#1f4fd4}" +
  ".sr-id-chip{position:absolute;right:6cqw;top:6cqw;width:9cqw;height:7cqw;border-radius:1.6cqw;background:linear-gradient(135deg,#ffe58a,#e7b93c);box-shadow:inset 0 0 0 .5cqw rgba(140,90,0,.25)}" +
  ".sr-id-chip::after{content:'';position:absolute;inset:1.6cqw 1.8cqw;border:.4cqw solid rgba(140,90,0,.35);border-radius:.8cqw}" +
  // kolom teks mengalir supaya nama panjang (2 baris) tidak menimpa peran
  ".sr-id-info{position:absolute;left:55cqw;right:5cqw;top:16.5cqw;display:flex;flex-direction:column;gap:1.8cqw}" +
  ".sr-id-name{font-family:" + DISPLAY + ";font-size:8.4cqw;line-height:.95;text-transform:uppercase}" +
  // gelar ("Tuan Muda") kecil dan tidak tebal, nama panggilan besar
  ".sr-id-name small{display:block;margin-bottom:.8cqw;font-family:" + SANS + ";font-size:3.4cqw;font-weight:400;letter-spacing:.04em;text-transform:none;color:#5b6b85}" +
  ".sr-id-role{font-size:2.8cqw;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:#5b6b85}" +
  ".sr-id-meta{display:flex;gap:6cqw;margin-top:1cqw;font-size:3.4cqw;font-weight:700}" +
  ".sr-id-meta small,.sr-id-rows small{display:block;margin-bottom:.6cqw;font-size:2.3cqw;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#8a9ab5}" +
  ".sr-id-bar{position:absolute;left:55cqw;right:6cqw;bottom:6cqw;height:5.5cqw;background:repeating-linear-gradient(90deg,#13284d 0 .5cqw,transparent .5cqw .9cqw,#13284d .9cqw 1.8cqw,transparent 1.8cqw 2.2cqw,#13284d 2.2cqw 2.5cqw,transparent 2.5cqw 3.2cqw)}" +
  // belakang: pita biru + info kontak dua kolom
  ".sr-id-back{position:absolute;inset:0;transform:rotateY(180deg);background:#f7f9fc}" +
  ".sr-id-band{display:flex;align-items:center;justify-content:space-between;height:13cqw;padding:0 6cqw;background:#1f4fd4;color:#fff;font-family:" + DISPLAY + ";font-size:5cqw;letter-spacing:.06em}" +
  ".sr-id-band small{font-family:" + SANS + ";font-size:2.4cqw;letter-spacing:.1em;text-transform:uppercase;color:#cfdcff}" +
  ".sr-id-rows{display:grid;grid-template-columns:1fr 1fr;gap:3.6cqw 5cqw;padding:5cqw 6cqw 0;font-size:3.2cqw;font-weight:600;line-height:1.2;overflow-wrap:anywhere}.sr-id-rows>span:first-child{grid-column:1/-1}" +
  ".sr-id-stack{display:flex;gap:1.4cqw}.sr-id-stack .sr-ico{width:6cqw;padding:1.2cqw;border-radius:1.4cqw;box-shadow:inset 0 0 0 1px rgba(19,40,77,.1)}" +
  ".sr-id-sign{position:absolute;right:7cqw;bottom:4cqw;font:7cqw 'Segoe Print','Bradley Hand','Chalkboard SE','Comic Sans MS',cursive;color:#1f4fd4;transform:rotate(-6deg)}" +
  "@media (hover:hover) and (pointer:fine){.sr-id{cursor:pointer}.sr-id:hover .sr-id-flip{transform:translateY(-2%) rotateZ(-1deg)}.sr-flipped.sr-id:hover .sr-id-flip{transform:rotateY(180deg) translateY(-2%)}}" +
  ".sr-prop img{width:100%;height:auto;filter:drop-shadow(10px 16px 14px rgba(2,8,24,.5))}" +
  ".sr-print-in{background:#f7f9fc;padding:6% 6% 19%;box-shadow:9px 14px 16px rgba(2,8,24,.45),0 0 0 1px rgba(0,0,0,.05)}" +
  ".sr-print-in.sr-cream{background:#e9eef8}" +
  ".sr-print-in img{width:100%;aspect-ratio:1/1;object-fit:cover;object-position:50% 30%;background:#2b2b2b}" +
  ".sr-ico{display:grid;place-items:center;width:100%;aspect-ratio:1/1;box-sizing:border-box;padding:22%;background:#fff}" +
  ".sr-print-in .sr-ico{background:#eef3fb}.sr-print-in.sr-cream .sr-ico{background:#fff}" +
  ".sr-ico svg{width:100%;height:100%}" +
  ".sr-key{display:block;width:100%;aspect-ratio:1;-webkit-tap-highlight-color:transparent}" +
  ".sr-key:focus-visible{outline:2px solid #8fb3ff;outline-offset:4px;border-radius:12px}" +
  ".sr-key canvas{display:block;width:128%;aspect-ratio:1;margin:-14%;filter:drop-shadow(5px 9px 10px rgba(2,8,24,.35))}" +
  // hero words + card
  ".sr-hero-copy{position:absolute;left:var(--g);bottom:6.6%;z-index:3;transform-origin:20% 100%;pointer-events:none}" +
  ".sr-headline{font-family:" + DISPLAY + ";font-size:calc(var(--u) * 7.4);line-height:.92;color:#f5f8ff;letter-spacing:.005em;display:flex;flex-direction:column;transform:perspective(1000px) rotateX(26deg) rotate(-3.5deg) skewX(-8deg) scaleX(1.12);transform-origin:left bottom;text-shadow:0 1px 0 #c9d6ee,0 2px 0 #a9bde0,0 3px 0 #89a3d2,0 4px 0 #6c8ac4,0 10px 18px rgba(2,8,24,.55)}" +
  // tangga berjenjang: tiap baris menjorok lebih jauh, terasa "bergerak"
  ".sr-headline span:nth-child(2){padding-left:1em}.sr-headline span:nth-child(3){padding-left:2em}" +
  ".sr-root[data-phase=open] .sr-headline{animation:sr-rise 1s " + EASE + " both .15s}" +
  "@keyframes sr-rise{from{opacity:.4;filter:blur(6px)}to{opacity:1;filter:none}}" +
  ".sr-card-wrap{position:absolute;right:var(--g);bottom:6.6%;z-index:4;width:max(280px,26.4%)}" +
  ".sr-card{padding:calc(var(--u) * 1.45) calc(var(--u) * 1.45) calc(var(--u) * 1.6);background:rgba(19,40,77,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-radius:6px;color:#e6edf9;font-size:clamp(13px,calc(var(--u) * 1.06),17px);line-height:1.66}" +
  ".sr-root[data-phase=open] .sr-card{animation:sr-up .8s " + EASE + " both .45s}" +
  "@keyframes sr-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}" +
  ".sr-card .sr-btn{min-width:74%}" +
  ".sr-btn{display:inline-flex;align-items:center;justify-content:center;margin-top:calc(var(--u) * 1.4);padding:.95em 1.9em;border-radius:999px;background:#3b6ef5;color:#ffffff;font-weight:600;font-size:clamp(13px,calc(var(--u) * .95),15px);box-shadow:inset 0 -3px 0 rgba(10,30,100,.3);transition:transform .25s " + EASE + ",background .25s}" +
  ".sr-flash{position:absolute;inset:0;z-index:5;background:#f5f9ff;opacity:0;pointer-events:none}" +
  ".sr-bleed{position:absolute;z-index:8;overflow:hidden;visibility:hidden;left:0;top:0}" +
  ".sr-bleed img{width:100%;height:100%;object-fit:cover;object-position:50% 28%;transform-origin:50% 45%}" +
  // phone + film words
  ".sr-films{position:absolute;inset:0;z-index:7;pointer-events:none}" +
  ".sr-films[data-on='1'] .sr-rule{transform:none}" +
  ".sr-films[data-on='1'] .sr-picker{opacity:1;transform:translate(-50%,0);pointer-events:auto}" +
  ".sr-words{position:absolute;inset:0}" +
  ".sr-w{position:absolute;top:50%;font-family:" + DISPLAY + ";font-size:min(calc(var(--u) * 11.6),calc((50vw - var(--dw) / 2) / 4.7));line-height:1;letter-spacing:.005em;white-space:nowrap;text-shadow:0 8px 24px rgba(0,0,0,.18);opacity:0;filter:blur(16px);transition:opacity .6s ease,filter .75s " + EASE + ",transform .9s " + EASE + "}" +
  ".sr-w>span{display:inline-block}.sr-wl>span{transform-origin:100% 50%}.sr-wr>span{transform-origin:0 50%}" +
  ".sr-wl{right:calc(50% + var(--dw) / 2 + var(--u) * 3.4);transform:translate(-26vw,-56%)}" +
  ".sr-wr{left:calc(50% + var(--dw) / 2 + var(--u) * 3.4);transform:translate(26vw,-56%)}" +
  ".sr-words.sr-is .sr-w{opacity:1;filter:none;transform:translate(0,-56%);transition-delay:.22s}" +
  ".sr-words.sr-gone .sr-w{transition-duration:.3s,.45s,.7s}" +
  ".sr-words.sr-gone .sr-wl{transform:translate(-14vw,-56%)}.sr-words.sr-gone .sr-wr{transform:translate(14vw,-56%)}" +
  ".sr-note,.sr-rule{position:absolute;font-size:clamp(13px,calc(var(--u) * 1.1),18px);line-height:1.55;opacity:0;transition:opacity .45s linear,transform .6s " + EASE + "}" +
  ".sr-note{left:var(--g);bottom:calc(var(--row) + 12px);line-height:22px;transform:translateY(10px)}" +
  ".sr-note.sr-is{opacity:.86;transform:none}" +
  ".sr-rule{right:var(--g);bottom:calc(var(--row) + 12px);line-height:22px;max-width:27%;text-align:right;transform:translateY(10px)}" +
  ".sr-root .sr-rule{opacity:0}.sr-films[data-on='1'] .sr-rule{opacity:.86}" +
  ".sr-phone{position:absolute;left:50%;top:49.5%;height:" + PHONE_H + ";width:" + PHONE_W + ";transform:translate(-50%,-50%);border-radius:calc(var(--h) * .052);background:#0c0c0e;box-shadow:0 0 0 calc(var(--h) * .006) #e6ecf7,0 0 0 calc(var(--h) * .008) #a9b6cc,0 30px 60px rgba(0,0,0,.35);opacity:0;--shot:0}" +
  ".sr-phone{transition:width .8s " + EASE + ",height .8s " + EASE + ",top .8s " + EASE + ",border-radius .8s " + EASE + ",box-shadow .6s ease,background-color .6s ease}" +
  // laptop: thin black bezel with an aluminium edge
  ".sr-phone[data-dev=web]{top:45%;width:" + WEB_W + ";height:calc(var(--h) * .46);border-radius:calc(var(--h) * .006);background-color:#f4f7fc;box-shadow:0 0 0 calc(var(--h) * .013) #0c0e13,0 0 0 calc(var(--h) * .015) #4a5162,0 calc(var(--h) * -.004) 0 calc(var(--h) * .015) #6b7385,0 40px 70px rgba(0,0,0,.35)}" +
  // monitor: thicker bezel, the chin and stand hang below
  ".sr-phone[data-dev=term]{top:43%;width:" + TERM_W + ";height:calc(var(--h) * .44);border-radius:calc(var(--h) * .004);background-color:#0a1020;box-shadow:0 0 0 calc(var(--h) * .012) #0b0c10,0 0 0 calc(var(--h) * .0135) #30343f,0 40px 70px rgba(0,0,0,.3)}" +
  ".sr-lap,.sr-mon{position:absolute;left:0;right:0;top:100%;pointer-events:none;opacity:0;transition:opacity .35s ease}" +
  ".sr-phone[data-dev=web] .sr-lap,.sr-phone[data-dev=term] .sr-mon{opacity:1;transition:opacity .5s ease .45s}" +
  // laptop base seen from the front: hinge, wide aluminium slab, thumb notch, soft floor shadow
  ".sr-lap{left:-13%;right:-13%;margin-top:calc(var(--h) * .013);height:calc(var(--h) * .03);border-radius:2px 2px 45% 45%/2px 2px 100% 100%;background:linear-gradient(180deg,#eef1f6 0%,#c9ced8 35%,#9aa1ae 75%,#6f7684 100%);box-shadow:0 calc(var(--h) * .025) calc(var(--h) * .04) rgba(0,0,0,.4),inset 0 1px 0 #fff}" +
  ".sr-lap::before{content:'';position:absolute;left:11.5%;right:11.5%;top:0;height:22%;background:linear-gradient(#2b2f38,#555c6a);border-radius:0 0 3px 3px}" +
  ".sr-lap i{position:absolute;left:50%;top:0;width:14%;height:38%;transform:translateX(-50%);border-radius:0 0 999px 999px;background:linear-gradient(#8d94a1,#b9bfca)}" +
  // monitor chin, neck and foot
  ".sr-mon span{position:absolute;left:50%;transform:translateX(-50%)}" +
  ".sr-chin{top:calc(var(--h) * .012);width:calc(100% + var(--h) * .024);height:calc(var(--h) * .03);border-radius:0 0 calc(var(--h) * .008) calc(var(--h) * .008);background:linear-gradient(#16181e,#0b0c10);box-shadow:0 0 0 calc(var(--h) * .0015) #30343f}" +
  ".sr-chin::after{content:'';position:absolute;left:50%;top:50%;width:calc(var(--h) * .008);height:calc(var(--h) * .008);border-radius:50%;transform:translate(-50%,-50%);background:#3a6cf0;box-shadow:0 0 8px #3a6cf0}" +
  ".sr-neck{top:calc(var(--h) * .042);width:14%;height:calc(var(--h) * .075);background:linear-gradient(90deg,#8a919e,#e3e7ee 35%,#c3c9d3 60%,#7b828f);clip-path:polygon(8% 0,92% 0,100% 100%,0 100%)}" +
  ".sr-mfoot{top:calc(var(--h) * .115);width:40%;height:calc(var(--h) * .014);border-radius:50%/0 0 100% 100%;background:linear-gradient(#f0f2f6,#a7aebb);box-shadow:0 calc(var(--h) * .02) calc(var(--h) * .03) rgba(0,0,0,.35)}" +
  // screen glare on both
  ".sr-web::after,.sr-term::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(118deg,rgba(255,255,255,.12),rgba(255,255,255,0) 38%)}" +
  ".sr-notch{transition:opacity .3s}.sr-phone:not([data-dev=phone]) .sr-notch{opacity:0}" +
  ".sr-lay{position:absolute;inset:0;overflow:hidden;border-radius:inherit;opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s .3s}" +
  ".sr-lay.sr-on{opacity:1;visibility:visible;transition:opacity .45s ease .4s,visibility 0s .3s}" +
  "@keyframes sr-rise{from{opacity:0;transform:translateY(.8em)}}" +
  ".sr-web,.sr-term{display:flex;flex-direction:column;font-size:calc(var(--h) * .0125)}" +
  ".sr-web{color:#13284d}" +
  ".sr-web-bar,.sr-term-bar{display:flex;align-items:center;gap:.5em;padding:.9em 1.1em;flex:none}" +
  ".sr-web-bar{background:#e3e9f4;border-bottom:1px solid #d3dcec}" +
  ".sr-web-bar i,.sr-term-bar i{width:.85em;height:.85em;border-radius:50%;background:#ff5f57}" +
  ".sr-web-bar i:nth-child(2),.sr-term-bar i:nth-child(2){background:#febc2e}.sr-web-bar i:nth-child(3),.sr-term-bar i:nth-child(3){background:#28c840}" +
  ".sr-url{margin-left:1.2em;width:55%;padding:.35em 1em;border-radius:999px;background:#fff;font-size:.9em;color:#5a6b8c}" +
  ".sr-web-body{flex:1;display:grid;grid-template-columns:40% 1fr;gap:7%;padding:5% 7%;align-items:center}" +
  ".sr-web-pic{position:relative;aspect-ratio:.86;border-radius:.8em;overflow:hidden;box-shadow:0 1em 2em rgba(19,40,77,.22)}" +
  ".sr-web-pic img,.sr-neo-pic img{width:100%;height:100%;object-fit:cover;display:block}" +
  ".sr-web-copy{display:flex;flex-direction:column;gap:.75em;min-width:0}" +
  ".sr-web-copy small{color:#5a6b8c}" +
  ".sr-web-copy b{font-family:" + DISPLAY + ";font-weight:400;font-size:3.4em;line-height:.9;text-transform:uppercase}" +
  ".sr-web-line{height:.55em;border-radius:99px;background:#d6e0f0}.sr-web-line.sr-s{width:68%}" +
  ".sr-web-tags{display:flex;flex-wrap:wrap;gap:.4em}.sr-web-tags span{padding:.3em .8em;border-radius:99px;background:#e2ebff;color:#2a5ee8;font-weight:600;font-size:.85em}" +
  ".sr-web-btn{align-self:flex-start;padding:.6em 1.2em;border-radius:99px;background:#2a5ee8;color:#fff;font-weight:600}" +
  ".sr-web.sr-on .sr-web-pic,.sr-web.sr-on .sr-web-copy>*{animation:sr-rise .6s " + EASE + " both .5s}" +
  ".sr-web.sr-on .sr-web-copy>:nth-child(2){animation-delay:.58s}.sr-web.sr-on .sr-web-copy>:nth-child(3){animation-delay:.66s}.sr-web.sr-on .sr-web-copy>:nth-child(4){animation-delay:.72s}.sr-web.sr-on .sr-web-copy>:nth-child(5){animation-delay:.8s}.sr-web.sr-on .sr-web-copy>:nth-child(6){animation-delay:.9s}" +
  ".sr-term{color:#cfdcff;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:calc(var(--h) * .0158)}" +
  ".sr-term-bar{background:#131b30;color:#7d8bb0;font-size:.9em}.sr-term-bar span{margin:0 auto;padding-right:4em}" +
  ".sr-term-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:.8em;padding:3% 6%;line-height:1.35}" +
  ".sr-term-body p{margin:0;white-space:nowrap}.sr-term-body em{color:#7aa2ff;font-style:normal;margin-right:.4em}" +
  ".sr-neo{display:flex;gap:6%;align-items:center}" +
  ".sr-neo-pic{position:relative;width:24%;aspect-ratio:.86;border-radius:.4em;overflow:hidden;flex:none;box-shadow:0 0 0 1px rgba(122,162,255,.35)}" +
  ".sr-neo-info{display:flex;flex-direction:column;gap:.35em;white-space:nowrap}" +
  ".sr-neo-info b{color:#7aa2ff;padding-bottom:.35em;border-bottom:1px dashed rgba(122,162,255,.4)}.sr-neo-info b em{color:#cfdcff;margin:0}" +
  ".sr-neo-info i{font-style:normal;color:#fff}" +
  ".sr-ok u{text-decoration:none;background:#22c55e;color:#06210f;padding:0 .45em;margin:0 .6em 0 1.4em;font-weight:700}" +
  ".sr-caret{display:inline-block;width:.6em;height:1.1em;vertical-align:-.2em;background:#cfdcff;animation:sr-caret 1s steps(1) infinite}" +
  "@keyframes sr-caret{50%{opacity:0}}" +
  ".sr-term.sr-on .sr-term-body>*{animation:sr-rise .4s " + EASE + " both}" +
  ".sr-term.sr-on .sr-term-body>:nth-child(1){animation-delay:.5s}.sr-term.sr-on .sr-term-body>:nth-child(2){animation-delay:.8s}.sr-term.sr-on .sr-term-body>:nth-child(3){animation-delay:1.15s}.sr-term.sr-on .sr-term-body>:nth-child(4){animation-delay:1.45s}.sr-term.sr-on .sr-term-body>:nth-child(5){animation-delay:1.7s}" +
  ".sr-notch{position:absolute;left:50%;top:2.6%;width:30%;height:4.4%;transform:translateX(-50%);border-radius:999px;background:#000;z-index:2}" +
  ".sr-screen{position:absolute;inset:0;display:flex;flex-direction:column;padding:13% 6.5% 9%;font-size:calc(var(--h) * .0118);color:#e9e7e1}" +
  ".sr-bar{display:flex;justify-content:space-between;align-items:center;margin-bottom:5%}" +
  ".sr-chip{padding:.35em .9em;border-radius:999px;border:1px solid rgba(255,255,255,.25);font-weight:600}" +
  ".sr-icons{display:flex;gap:.6em}.sr-icons i{width:.9em;height:.9em;border-radius:3px;border:1.5px solid #ddd}" +
  ".sr-shot{position:relative;aspect-ratio:.86;border-radius:10px;overflow:hidden;background:#222}" +
  ".sr-frames{position:absolute;inset:0;opacity:var(--shot)}" +
  ".sr-frames img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.06);transition:opacity .5s ease .12s,transform .9s " + EASE + " .12s}" +
  ".sr-frames img.sr-is{opacity:1;transform:none}" +
  ".sr-blink{position:absolute;inset:0;background:#050505;opacity:0;pointer-events:none}" +
  ".sr-blink.sr-go{animation:sr-blink .42s ease-out}" +
  "@keyframes sr-blink{0%{opacity:0}18%{opacity:.92}100%{opacity:0}}" +
  ".sr-shot-btn{position:absolute;right:5%;top:4%;width:9%;aspect-ratio:1;border-radius:50%;background:rgba(0,0,0,.4);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7);opacity:var(--shot)}" +
  ".sr-shot-chips{position:absolute;left:0;right:0;bottom:5%;display:flex;justify-content:center;gap:.6em;opacity:var(--shot)}" +
  ".sr-shot-chips span{padding:.3em .8em;border-radius:999px;background:rgba(0,0,0,.6);font-weight:600}" +
  ".sr-meta{display:flex;justify-content:space-between;margin-top:4%;font-size:.75em;letter-spacing:.14em;color:#8d8b85;text-transform:uppercase}" +
  ".sr-controls{display:flex;justify-content:space-between;align-items:center;margin:auto 0;padding:0 3%}" +
  ".sr-thumb{width:16%;aspect-ratio:1;border-radius:7px;overflow:hidden;box-shadow:0 0 0 2px #fff}" +
  ".sr-thumb img{width:100%;height:100%;object-fit:cover}" +
  ".sr-shutter{width:24%;aspect-ratio:1;border-radius:50%;background:#f2f1ee;box-shadow:0 0 0 3px #0c0c0e,0 0 0 5px #f2f1ee}" +
  ".sr-flip{width:11%;aspect-ratio:1.2;border-radius:4px;border:2px solid #cfcdc7}" +
  ".sr-picker{position:absolute;left:50%;bottom:var(--row);height:46px;box-sizing:border-box;transform:translate(-50%,10px);display:flex;align-items:center;gap:12px;padding:6px;border-radius:999px;background:rgba(255,255,255,.13);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);color:#f4f2ec;font-size:clamp(12px,calc(var(--u) * .9),15px);opacity:0;transition:opacity .5s linear,transform .6s " + EASE + "}" +
  ".sr-root[data-nav=light] .sr-picker{background:rgba(30,50,90,.4)}" +
  ".sr-picker b{font-weight:700;margin-right:.6em}.sr-picker span{color:rgba(244,242,236,.75);min-width:13em;text-align:center}" +
  ".sr-picker button{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.12);font-size:20px;line-height:1;display:grid;place-items:center;transition:background .2s}" +
  // ---- the night
  ".sr-night{position:relative;z-index:3;background:linear-gradient(180deg,#07101f 0%,#0b1830 22%,#102447 52%,#0a1730 78%,#050b16 100%);color:#eef3fb}" +
  ".sr-torn,.sr-rim{position:absolute;left:0;right:0;top:calc(var(--u) * -3);height:calc(var(--u) * 3.2);pointer-events:none}" +
  ".sr-torn{background:#07101f}" +
  ".sr-rim{background:linear-gradient(90deg,#1e4fd8,#6f9bff 20%,#2a5be0 38%,#8fb3ff 55%,#1d4ad0 72%,#5d8cff 90%,#2a5be0);filter:saturate(1.1)}" +
  ".sr-lights{position:absolute;left:0;top:0;width:100%;height:calc(var(--h) * 1.15);background:radial-gradient(60% 50% at 75% 20%,rgba(80,130,255,.35),transparent 70%),radial-gradient(50% 40% at 15% 35%,rgba(140,180,255,.18),transparent 70%);-webkit-mask-image:linear-gradient(180deg,#000 55%,transparent);mask-image:linear-gradient(180deg,#000 55%,transparent);pointer-events:none}" +
  ".sr-block{position:relative;overflow:visible}" +
  // SATU DEV.: judul di atas, foto di titik hilang koridor, ajakan di bawah
  ".sr-one{display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:calc(var(--u) * 1.5);text-align:center;padding:calc(var(--u) * 5.5) var(--g) calc(var(--u) * 4);overflow:hidden}" +
  ".sr-stream-fade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,#07101f 0%,rgba(7,16,31,.6) 20%,rgba(7,16,31,0) 38%,rgba(7,16,31,0) 64%,rgba(6,13,26,.75) 84%,#060d1a 100%)}" +
  ".sr-one .sr-big{position:relative;z-index:2;align-items:center;font-size:min(calc(var(--u) * 7),5.6vw);text-shadow:0 6px 30px rgba(3,8,18,.8)}" +
  ".sr-one .sr-copy{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center}" +
  ".sr-one .sr-para{margin-left:auto;margin-right:auto;text-shadow:0 2px 14px rgba(3,8,18,.9)}" +
  ".sr-sc{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;box-sizing:border-box}" +
  // coming soon: label atas, judul besar, pita garis "under construction" di bawah
  ".sr-sc-soon{display:flex;flex-direction:column;justify-content:center;gap:1.2cqw;padding:2cqw;text-align:left;overflow:hidden}" +
  ".sr-sc-soon small{position:absolute;top:2.2cqw;left:2.4cqw;font:600 1cqw " + SANS + ";letter-spacing:.16em;text-transform:uppercase;opacity:.7}" +
  ".sr-sc-soon b{font-family:" + DISPLAY + ";font-weight:400;font-size:3.1cqw;line-height:.92;text-transform:uppercase}" +
  ".sr-sc-soon span{display:inline-flex;align-items:center;gap:.7cqw;white-space:nowrap;font:500 .9cqw " + SANS + ";opacity:.8}" +
  ".sr-sc-soon span::before{content:'';width:.8cqw;height:.8cqw;border-radius:50%;background:#f5b800;box-shadow:0 0 0 .35cqw rgba(245,184,0,.25)}" +
  ".sr-sc-soon i{position:absolute;left:-10%;right:-10%;bottom:2.6cqw;height:2.2cqw;transform:rotate(-4deg);background:repeating-linear-gradient(-45deg,#f5b800 0 1.2cqw,#13284d 1.2cqw 2.4cqw)}" +
  ".sr-soon-0{background:#0d1628;color:#eef3fb;box-shadow:inset 0 0 0 .25cqw rgba(122,162,255,.3)}" +
  ".sr-soon-1{background:#2a5ee8;color:#fff;box-shadow:inset 0 0 0 .25cqw rgba(255,255,255,.25)}" +
  ".sr-soon-2{background:#f4f7fc;color:#13284d;box-shadow:inset 0 0 0 .25cqw rgba(19,40,77,.12)}" +
  ".sr-copy{position:relative;z-index:2;min-width:0}" +
  ".sr-big{font-family:" + DISPLAY + ";font-size:min(calc(var(--u) * 9.4),6.6vw);line-height:.9;color:#f5f8ff;display:flex;flex-direction:column;transform-origin:0 50%;text-shadow:0 0 22px rgba(140,180,255,.25),0 5px 0 rgba(0,0,0,.35)}" +
  "[data-reveal]{transition:opacity .9s " + EASE + ",filter .9s " + EASE + ",transform 1s " + EASE + "}" +
    ".sr-para[data-reveal]{opacity:0;filter:blur(8px);transform:translateY(16px);transition-delay:.2s}" +
  ".sr-root .sr-in[data-reveal]{opacity:1;filter:none;transform:none}" +
  ".sr-para{margin-top:calc(var(--u) * 1.8);max-width:36ch;font-size:clamp(15px,calc(var(--u) * 1.25),20px);line-height:1.55;color:#dfe7f5}" +
  ".sr-cta{display:inline-flex;align-items:center;gap:14px;margin-top:calc(var(--u) * 2.2);padding:6px 6px 6px 22px;border-radius:999px;background:rgba(15,30,60,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);font-weight:600;font-size:clamp(12px,calc(var(--u) * .95),15px)}" +
  ".sr-cta[data-reveal]{opacity:0;transform:translateY(16px);transition-delay:.35s}" +
  ".sr-stamp{display:block;margin-top:6%;font-family:ui-monospace,Menlo,monospace;letter-spacing:.24em;color:#3b6ef5;font-size:clamp(11px,calc(var(--u) * 1.4),22px);transform:rotate(-1.5deg);opacity:.85}" +
  ".sr-two{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.5fr);gap:4vw;align-items:center;padding:calc(var(--u) * 6) var(--g)}" +
  ".sr-extrude{position:relative;z-index:3;line-height:1.08;color:#fbfcff;text-shadow:0 -3px 0 #cfdaf0,0 -6px 0 #b3c4e6,0 -9px 0 #97aedb,0 -12px 0 #7b97cf,0 -15px 0 #6283c4,0 -18px 0 #4a6fb8,0 26px 38px rgba(0,0,0,.6)}" +
  ".sr-btn-sm{margin:0;padding:.85em 1.6em}" +
  // ---- hover, only with a real pointer
  "@media (hover:hover) and (pointer:fine){" +
  ".sr-links a:hover{background:rgba(255,255,255,.14)}" +
  ".sr-say:hover{background:#fff;transform:translateY(-1px)}" +
  ".sr-btn:hover{background:#5b88ff;transform:translateY(-2px)}" +
  ".sr-picker button:hover{background:rgba(255,255,255,.28)}" +
  "}" +
  // ---- phones
  // desktop sempit: judul lebih kecil supaya baris berjenjang tidak masuk ke bawah kartu bio
  "@media (min-width:768px) and (max-width:1100px){.sr-headline{font-size:min(calc(var(--u) * 7.4), 6vw)}}" +
  // m: [x, y, lebar?] posisi khusus HP/tablet untuk elemen yang tertutup kartu
  "@media (max-width:767px),(max-width:1100px) and (orientation:portrait){.sr-root .sr-m{left:var(--mx)!important;top:var(--my)!important;width:var(--mw)!important}}" +
  // tablet tegak: judul naik ke atas kartu bio supaya bisa selebar layar; doodle paling bawah disembunyikan
  "@media (min-width:768px) and (max-width:1100px) and (orientation:portrait){.sr-hero-copy{bottom:30.5%}.sr-headline{font-size:7.6vw}.sr-card-wrap{left:var(--g);right:var(--g);width:auto}.sr-root .sr-low{display:none}.sr-two{grid-template-columns:minmax(0,1fr);gap:6vw;padding-top:calc(var(--u) * 8)}.sr-two .sr-big{font-size:12vw}}" +
  // t: [x, y, lebar?] posisi khusus tablet, menimpa m
  "@media (min-width:768px) and (max-width:1100px) and (orientation:portrait){.sr-root .sr-t{left:var(--tx)!important;top:var(--ty)!important;width:var(--tw)!important}}" +
  // HP pendek: kartu bio lebih ringkas supaya tidak menutupi judul
  // tablet portrait: words above/below the device like on phones, no room beside a browser window
  "@media (min-width:768px) and (max-width:1100px) and (orientation:portrait){" +
  ".sr-wl,.sr-wr{left:50%;right:auto;font-size:12vw}" +
  ".sr-wl{top:calc(49.5% - " + PHONE_H + " / 2 - 6vw);transform:translate(-50%,-140%)}" +
  ".sr-wr{top:calc(49.5% + " + PHONE_H + " / 2 + 6vw);transform:translate(-50%,40%)}" +
  ".sr-words.sr-is .sr-wl,.sr-words.sr-is .sr-wr{transform:translate(-50%,-50%)}" +
  ".sr-words.sr-gone .sr-wl{transform:translate(-90%,-50%)}.sr-words.sr-gone .sr-wr{transform:translate(-10%,-50%)}" +
  ".sr-phone[data-dev=web]{width:72vw;height:calc(var(--h) * .36)}.sr-phone[data-dev=term]{width:80vw;height:calc(var(--h) * .36)}" +
  ".sr-web{font-size:min(1.9vw,calc(var(--h) * .0165))}.sr-term{font-size:min(2vw,calc(var(--h) * .0138))}" +
  ".sr-note,.sr-rule{display:none}}" +
  // layar portrait: koridor dibuat lebih lebar dari layar supaya kartunya tidak tipis; sisinya terpotong rapi
  "@media (orientation:portrait) and (max-width:1100px){.sr-one .sr-stream{left:-65%!important;right:-65%!important}.sr-one .sr-big{font-size:9vw}}" +
  "@media (max-width:767px){.sr-one .sr-stream{left:-85%!important;right:-85%!important}.sr-one .sr-big{font-size:13vw}}" +
  "@media (max-width:767px) and (max-height:780px){.sr-root .sr-card{font-size:12px;padding:12px 14px}}" +
  "@media (max-width:767px){" +
  ".sr-links{display:none}" +
  ".sr-hero-copy{left:var(--g);bottom:31%}" +
  ".sr-headline{font-size:11vw}.sr-headline span:nth-child(2){padding-left:.35em}.sr-headline span:nth-child(3){padding-left:.7em}" +
  ".sr-card-wrap{left:var(--g);right:var(--g);width:auto;bottom:3%}.sr-card{padding:16px}" +
  ".sr-wl,.sr-wr{left:50%;right:auto;font-size:17vw}" +
  ".sr-wl{top:calc(49.5% - " + PHONE_H + " / 2 - 13vw);transform:translate(-50%,-140%)}" +
  ".sr-wr{top:calc(49.5% + " + PHONE_H + " / 2 + 13vw);transform:translate(-50%,40%)}" +
  ".sr-words.sr-is .sr-wl,.sr-words.sr-is .sr-wr{transform:translate(-50%,-50%)}" +
  ".sr-words.sr-gone .sr-wl{transform:translate(-90%,-50%)}.sr-words.sr-gone .sr-wr{transform:translate(-10%,-50%)}" +
  ".sr-phone{height:calc(var(--h) * .5);width:calc(var(--h) * .269)}" +
  ".sr-screen{font-size:calc(var(--h) * .0096)}" +
  ".sr-phone[data-dev=web]{width:76vw;height:calc(var(--h) * .3)}.sr-phone[data-dev=term]{width:86vw;height:calc(var(--h) * .3)}" +
  ".sr-web{font-size:2.05vw}.sr-term{font-size:2.4vw}" +
  ".sr-note,.sr-rule{display:none}" +
  ".sr-picker{bottom:3.5%;white-space:nowrap}.sr-picker span{min-width:0}" +
  ".sr-one,.sr-two{grid-template-columns:minmax(0,1fr);gap:10vw;padding-top:calc(var(--u) * 9)}" +
  ".sr-big,.sr-two .sr-big{font-size:16vw}" +
  ".sr-root .sr-low{display:none}" +
  // HP: keycap lebih kecil supaya tidak mendominasi kartu DEV PASS
  ".sr-key canvas{width:100%;margin:0}" +
  // HP: kalimat penutup bio disembunyikan supaya kartu tidak menabrak judul
  ".sr-bio-x{display:none}" +
  ".sr-cta{gap:8px;padding-left:14px}.sr-cta span{max-width:14em;line-height:1.3}" +
  "}" +
  // ---- reduced motion: no autonomous motion, scroll still steers the reel
  "@media (prefers-reduced-motion:reduce){" +
  ".sr-root .sr-drop,.sr-root .sr-prop,.sr-root .sr-table,.sr-root .sr-headline,.sr-root .sr-card{animation:none!important;opacity:1}" +
  ".sr-root .sr-doodle svg{animation:none!important;filter:none!important}" +
  ".sr-root .sr-doodle path{stroke-dashoffset:0!important;animation:none!important}.sr-root .sr-doodle text{opacity:1!important;animation:none!important}.sr-root .sr-doodle .sr-fill{fill-opacity:1!important}" +
  ".sr-root .sr-w,.sr-root .sr-film-bg,.sr-root [data-reveal],.sr-root .sr-code-grid i,.sr-root .sr-note{transition:none!important;filter:none!important}" +
  ".sr-root .sr-lay *{animation:none!important}" +
  "}"
