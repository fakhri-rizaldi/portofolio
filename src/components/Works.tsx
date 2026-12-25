// Proyek di MY WORKS. Kartunya ikut meluncur di koridor; klik: gambarnya "terbang" ke sisi kiri panel detail dan menjadi
// slide pertama carousel, deskripsi proyek muncul di kanan. Tutup dengan tombol, Esc, atau klik latar.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useLang } from "./lang"

type Shot = { src: string; caption: string }
type Work = { name: string; tagline: string; summary: string; points: string[]; stack: string[]; role: string; shots: Shot[] }

const MAPLE: Work = {
  name: "Maple POS",
  tagline: "Sistem kasir untuk The Maple Board Game Cafe",
  summary:
    "Aplikasi point-of-sale lengkap untuk kafe board game. Kasir, dapur, dan pemilik bekerja di satu sistem yang sinkron real-time, dari pesanan masuk sampai laporan akhir bulan.",
  points: [
    "Kasir dine-in dan takeaway: open bill, split bill (rata atau per item), diskon, paket bundling, dan struk ke printer thermal.",
    "Tamu pesan sendiri lewat QR di meja; pesanan langsung muncul di Kitchen Display dan layar antrean TV tanpa refresh.",
    "Stok dan HPP: resep per menu, bahan baku, penerimaan barang, supplier, dan stock opname.",
    "Laporan penjualan, shift dan absensi, biaya operasional, plus insight bisnis yang dirangkum AI.",
    "Login username + PIN 6 digit dengan batas percobaan, hak akses per peran: owner, kasir, dapur.",
  ],
  stack: ["Laravel", "React + TypeScript", "Inertia", "Tailwind + shadcn", "PostgreSQL", "WebSocket (Reverb)", "Docker"],
  role: "Full-stack developer",
  shots: [
    { src: "/works/maple/login.webp", caption: "Login username + PIN" },
    { src: "/works/maple/dashboard.webp", caption: "Dashboard pemilik" },
    { src: "/works/maple/pos.webp", caption: "Kasir: pesanan dan pembayaran" },
    { src: "/works/maple/kitchen.webp", caption: "Kitchen Display real-time" },
    { src: "/works/maple/queue.webp", caption: "Layar antrean di TV" },
  ],
}

const LOOKER: Work = {
  name: "Startup SEA Dashboard",
  tagline: "Analisis strategis startup Indonesia & Asia Tenggara, 2009–2013",
  summary:
    "Dashboard interaktif di Looker Studio yang merangkum 297 startup dengan total investasi US$1,85 miliar (rata-rata US$6,22 juta per startup) untuk melihat negara, sektor, dan arus modal di kawasan.",
  points: [
    "Singapura mendominasi jumlah startup tiap tahun, memuncak di 2011 dengan lebih dari 50 startup; Indonesia, Malaysia, dan Thailand jauh di bawahnya.",
    "Startup Indonesia hampir seluruhnya E-Commerce (sekitar 90%), sementara Singapura dan Malaysia lebih beragam: mobile, software, dan curated web.",
    "Modal investor E-Commerce paling besar mengalir ke Malaysia (hampir US$700 juta), disusul Singapura; Indonesia mulai menarik modal di marketplace.",
    "Scorecard ringkasan, grafik per tahun, komposisi sektor 100%, dan filter rentang tanggal untuk menelusuri periode tertentu.",
  ],
  stack: ["Looker Studio", "Analisis data", "Visualisasi data", "Data cleaning"],
  role: "Data analyst",
  shots: [{ src: "/works/looker/dashboard.webp", caption: "Dashboard Looker Studio" }],
}

const DONASI: Work = {
  name: "DonasiYuk",
  tagline: "Platform donasi barang bekas layak pakai",
  summary:
    "Platform publik yang menghubungkan donatur dengan penerima yang membutuhkan. Barang tak terpakai seperti tas sekolah dan buku pelajaran disalurkan dengan aman, transparan, dan bisa dipantau sampai tujuan.",
  points: [
    "Donatur mengunggah barang beserta foto dan kondisi; penerima mengajukan permintaan yang dikurasi sebelum dipublikasikan.",
    "Chat real-time antara donatur dan penerima memakai Laravel Reverb (WebSocket), lengkap dengan status terbaca dan notifikasi.",
    "Progres setiap donasi terlihat jelas, dari barang diunggah, disetujui, dikirim, hingga diterima.",
    "Akun donatur, penerima, dan admin dengan hak akses berbeda, plus panel admin untuk moderasi.",
  ],
  stack: ["Laravel", "Laravel Reverb", "WebSocket", "Tailwind CSS", "MySQL"],
  role: "Full-stack developer",
  shots: [{ src: "/works/donasiyuk/home.webp", caption: "Halaman utama DonasiYuk" }],
}

const WORKS = [MAPLE, LOOKER, DONASI]

// versi bahasa Inggris: menimpa teks proyek dengan urutan yang sama seperti WORKS (gambar tidak berubah)
const cap = (w: Work, ...c: string[]) => w.shots.map((s, k) => ({ ...s, caption: c[k] }))
const WORKS_EN: Work[] = [
  {
    ...MAPLE,
    tagline: "Point-of-sale system for The Maple Board Game Cafe",
    summary: "A complete point-of-sale app for a board game cafe. Cashiers, kitchen and owner work in one system synced in real time, from incoming orders to the end-of-month report.",
    points: [
      "Dine-in and takeaway checkout: open bills, split bills (evenly or per item), discounts, bundles, and receipts on a thermal printer.",
      "Guests order on their own via a table QR; orders show up instantly on the Kitchen Display and the queue TV, no refresh needed.",
      "Stock and COGS: recipes per menu item, ingredients, goods receipts, suppliers and stock taking.",
      "Sales reports, shifts and attendance, operating costs, plus AI-summarized business insights.",
      "Username + 6-digit PIN login with attempt limits, and role-based access: owner, cashier, kitchen.",
    ],
    shots: cap(MAPLE, "Username + PIN login", "Owner dashboard", "Cashier: orders and payment", "Real-time Kitchen Display", "Queue screen on TV"),
  },
  {
    ...LOOKER,
    tagline: "Strategic analysis of startups in Indonesia & Southeast Asia, 2009–2013",
    summary: "An interactive Looker Studio dashboard summarizing 297 startups with US$1.85 billion in total investment (US$6.22 million per startup on average) to show countries, sectors and capital flows in the region.",
    points: [
      "Singapore leads the startup count every year, peaking in 2011 with more than 50 startups; Indonesia, Malaysia and Thailand trail far behind.",
      "Indonesian startups are almost entirely E-Commerce (about 90%), while Singapore and Malaysia are more diverse: mobile, software and curated web.",
      "Most E-Commerce investor capital flows to Malaysia (nearly US$700 million), followed by Singapore; Indonesia starts attracting marketplace capital.",
      "Summary scorecards, yearly charts, 100% sector composition and a date range filter to explore specific periods.",
    ],
    stack: ["Looker Studio", "Data analysis", "Data visualization", "Data cleaning"],
    shots: cap(LOOKER, "Looker Studio dashboard"),
  },
  {
    ...DONASI,
    tagline: "A platform for donating pre-loved items",
    summary: "A public platform that connects donors with people in need. Unused items like school bags and textbooks are passed on safely and transparently, and can be tracked all the way to their destination.",
    points: [
      "Donors upload items with photos and condition; recipients submit requests that are curated before going public.",
      "Real-time chat between donors and recipients using Laravel Reverb (WebSocket), with read status and notifications.",
      "Every donation's progress is visible, from uploaded and approved to shipped and received.",
      "Donor, recipient and admin accounts with different permissions, plus an admin panel for moderation.",
    ],
    shots: cap(DONASI, "DonasiYuk home page"),
  },
]

const EASE = "cubic-bezier(.2,.7,.2,1)"
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// FLIP dengan skala seragam (tinggi disamakan, pusat disejajarkan): kartu koridor potret, slide lanskap,
// jadi skala tak-seragam akan membuat gambar gepeng selama terbang
function fly(el: HTMLElement, from: DOMRect, reverse = false) {
  const to = el.getBoundingClientRect()
  const k = from.height / to.height
  const dx = from.left + from.width / 2 - (to.left + (to.width * k) / 2), dy = from.top - to.top
  const frames = [{ transform: `translate(${dx}px,${dy}px) scale(${k})`, opacity: 0.5 }, { transform: "none", opacity: 1 }]
  return el.animate(reverse ? frames.reverse() : frames, { duration: 650, easing: EASE, fill: "both" })
}

// satu dialog per halaman; kartu di koridor (dan tombol teks) memanggil openWork
let opener: ((src: HTMLElement | null, p: number, at: number) => void) | null = null
const openWork = (src: HTMLElement | null, p: number, at = 0) => opener?.(src, p, at)

// satu screenshot proyek di koridor: tanpa label; hover menghentikan koridor (lihat ImageStream), klik membuka
// dialog tepat di screenshot ini. Slot koridor bergiliran antar proyek (slot k -> proyek k % 3)
export function WorkShot({ at }: { at: number }) {
  const p = at % WORKS.length, w = WORKS[p]
  const k = w === MAPLE ? 1 : 0 // koridor hanya menampilkan satu gambar per proyek; Maple POS: dashboard pemilik
  const s = w.shots[k]
  return (
    // tabIndex -1: koridor aria-hidden; pengguna keyboard memakai WorkLink
    <button type="button" className="sr-sc sr-sc-work" data-hot="" tabIndex={-1} onClick={(e) => openWork(e.currentTarget.querySelector("img"), p, k)}>
      <img src={s.src} alt="" draggable={false} loading="lazy" decoding="async" />
    </button>
  )
}

// tombol teks kecil: jalan masuk untuk keyboard/pembaca layar dan untuk yang susah mengklik kartu bergerak
export function WorkLink() {
  return (
    <div className="sr-work-links">
      {WORKS.map((w, p) => <button key={w.name} type="button" className="sr-work-link" onClick={() => openWork(null, p)}>{w.name} &#8594;</button>)}
    </div>
  )
}

export function WorkDialog() {
  const [p, setP] = useState(0)
  const { lang, t } = useLang()
  const w = (lang === "en" ? WORKS_EN : WORKS)[p]
  const many = w.shots.length > 1
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [i, setI] = useState(0)
  const src = useRef<HTMLElement | null>(null)
  const back = useRef<HTMLElement | null>(null)
  const slides = useRef<(HTMLImageElement | null)[]>([])
  const start = useRef(0)
  const dlg = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    opener = (el, proj, at) => {
      src.current = el
      setP(proj)
      start.current = at
      back.current = document.activeElement as HTMLElement | null
      setI(at)
      setOpen(true)
    }
    return () => { opener = null }
  }, [])

  // buka: gambar kartu koridor terbang ke slide pertama; koridor dijeda selama dialog terbuka
  useLayoutEffect(() => {
    if (!open || closing) return
    document.documentElement.dataset.modal = "1"
    const el = src.current
    const target = slides.current[start.current]
    if (el && target && !reduced()) fly(target, el.getBoundingClientRect())
    if (el) el.style.visibility = "hidden"
    closeBtn.current?.focus()
  }, [open, closing])

  const hide = () => {
    if (closing) return
    const el = src.current
    const done = () => {
      if (el) el.style.visibility = ""
      delete document.documentElement.dataset.modal
      setOpen(false)
      setClosing(false)
      back.current?.focus?.()
    }
    setClosing(true)
    // kembali ke kartunya hanya bila slide yang tampil masih gambar kartu itu
    const target = slides.current[i]
    if (i === start.current && el && target && !reduced()) fly(target, el.getBoundingClientRect(), true).onfinish = done
    else window.setTimeout(done, reduced() ? 0 : 300)
  }

  const go = (d: number) => setI((v) => (v + d + w.shots.length) % w.shots.length)

  // keyboard, kunci scroll halaman, dan jebakan fokus di dalam dialog
  useEffect(() => {
    if (!open) return
    const html = document.documentElement, prev = html.style.overflow
    html.style.overflow = "hidden"
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide()
      else if (e.key === "ArrowRight") go(1)
      else if (e.key === "ArrowLeft") go(-1)
      else if (e.key === "Tab" && dlg.current) {
        const f = dlg.current.querySelectorAll<HTMLElement>("button")
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => { window.removeEventListener("keydown", onKey); html.style.overflow = prev }
  })

  // geser di HP
  const x0 = useRef<number | null>(null)
  const swipe = {
    onPointerDown: (e: React.PointerEvent) => { x0.current = e.clientX },
    onPointerUp: (e: React.PointerEvent) => {
      if (x0.current === null) return
      const dx = e.clientX - x0.current
      x0.current = null
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
    },
  }

  return (
    <>
      <style>{CSS}</style>
      {open && createPortal(
        <div className={"sr-work-ov" + (closing ? " sr-out" : "")} onClick={(e) => { if (e.target === e.currentTarget) hide() }}>
          <div ref={dlg} className="sr-work-dlg" role="dialog" aria-modal="true" aria-label={w.name} onClick={(e) => { if (e.target === e.currentTarget) hide() }}>
            <div className="sr-work-left">
              <div className="sr-work-stage" {...swipe}>
                {/* slide yang diklik di koridor jadi target animasi terbang */}
                {w.shots.map((s, k) => (
                  <img key={s.src} ref={(el) => { slides.current[k] = el }} className={"sr-work-slide" + (i === k ? " sr-is" : "")} src={s.src} alt={i === k ? s.caption : ""} draggable={false} />
                ))}
                {many && <button type="button" className="sr-work-nav sr-prev" onClick={() => go(-1)} aria-label={t("Gambar sebelumnya", "Previous image")}>&#8249;</button>}
                {many && <button type="button" className="sr-work-nav sr-next" onClick={() => go(1)} aria-label={t("Gambar berikutnya", "Next image")}>&#8250;</button>}
              </div>
              <p className="sr-work-cap" aria-live="polite">{many && <>{i + 1} / {w.shots.length} &#183; </>}{w.shots[i].caption}</p>
              {many && <div className="sr-work-thumbs">
                {w.shots.map((s, k) => (
                  <button key={s.src} type="button" className={k === i ? "sr-is" : ""} onClick={() => setI(k)} aria-label={t("Tampilkan: ", "Show: ") + s.caption} aria-current={k === i}>
                    <img src={s.src} alt="" draggable={false} loading="lazy" />
                  </button>
                ))}
              </div>}
            </div>
            <div className="sr-work-info">
              <small className="sr-work-kicker">{t("Proyek", "Project")} &#183; {w.role}</small>
              <h3>{w.name}</h3>
              <p className="sr-work-tagline">{w.tagline}</p>
              <p>{w.summary}</p>
              <ul>{w.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <div className="sr-work-stack">{w.stack.map((s) => <span key={s}>{s}</span>)}</div>
            </div>
            <button ref={closeBtn} type="button" className="sr-work-x" onClick={hide} aria-label={t("Tutup", "Close")}>&#10005;</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

const DISPLAY = "SrDisplay,Impact,'Arial Narrow',sans-serif"
const SANS = "SrSans,ui-sans-serif,system-ui,sans-serif"
const CSS =
  // kartu Maple POS di koridor (ukuran dalam cqw koridor) dan tombol teks
  ".sr-sc-work{padding:0;border:0;cursor:pointer;pointer-events:auto;background:#fbf4ee;box-shadow:inset 0 0 0 .3cqw #f4f7fc}" +
  ".sr-sc-work img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:filter .2s}" +
  ".sr-sc-work:hover img{filter:brightness(1.06)}" +
  ".sr-work-links{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:10px}" +
  ".sr-work-link{padding:8px 16px;border:0;border-radius:999px;background:transparent;color:#a9c2ff;font:600 14px " + SANS + ";cursor:pointer;text-decoration:underline;text-underline-offset:4px}" +
  ".sr-work-link:hover,.sr-work-link:focus-visible{color:#fff;outline:none}" +
  // panel detail
  ".sr-work-ov{position:fixed;inset:0;z-index:100;background:rgba(4,10,22,.9);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);overflow:auto;animation:sr-w-in .35s ease both;font-family:" + SANS + ";color:#eef3fb}" +
  ".sr-work-ov.sr-out{animation:sr-w-out .3s ease .25s both}" +
  "@keyframes sr-w-in{from{background:rgba(4,10,22,0)}}@keyframes sr-w-out{to{opacity:0}}" +
  ".sr-work-dlg{position:relative;min-height:100%;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:center;padding:clamp(56px,7vh,90px) clamp(20px,5vw,80px)}" +
    // panggung tanpa overflow:hidden supaya gambar yang terbang dari kartu tidak terpotong
  ".sr-work-stage{position:relative;aspect-ratio:3/2;touch-action:pan-y}" +
  ".sr-work-stage>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:0 0;border-radius:14px;background:#fbf4ee;box-shadow:0 30px 80px rgba(0,0,0,.5)}" +
  ".sr-work-slide{opacity:0;transition:opacity .45s ease}" +
  ".sr-work-slide.sr-is{opacity:1}" +
  ".sr-work-nav{position:absolute;z-index:1;animation:sr-w-rise .5s ease .5s both;top:50%;width:44px;height:44px;margin-top:-22px;border:0;border-radius:50%;background:rgba(13,22,40,.72);color:#fff;font-size:26px;line-height:1;cursor:pointer;display:grid;place-items:center;transition:background .2s}" +
  ".sr-work-nav:hover,.sr-work-nav:focus-visible{background:#2a5ee8;outline:none}.sr-prev{left:12px}.sr-next{right:12px}" +
  ".sr-work-cap{margin:14px 0 10px;font-size:14px;color:#a9b8d4}" +
  ".sr-work-thumbs{display:flex;gap:10px}" +
  ".sr-work-thumbs button{flex:1;padding:0;border:0;border-radius:8px;overflow:hidden;background:#fbf4ee;cursor:pointer;opacity:.5;box-shadow:0 0 0 2px transparent;transition:opacity .2s,box-shadow .2s}" +
  ".sr-work-thumbs button.sr-is,.sr-work-thumbs button:hover,.sr-work-thumbs button:focus-visible{opacity:1;box-shadow:0 0 0 2px #2a5ee8;outline:none}" +
  ".sr-work-thumbs img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover;object-position:top}" +
  ".sr-work-info{animation:sr-w-rise .6s " + EASE + " .25s both}.sr-out .sr-work-info,.sr-out .sr-work-cap,.sr-out .sr-work-thumbs,.sr-out .sr-work-x{opacity:0;transition:opacity .2s}" +
  ".sr-work-cap,.sr-work-thumbs{animation:sr-w-rise .6s " + EASE + " .45s both}" +
  "@keyframes sr-w-rise{from{opacity:0;transform:translateY(16px)}}" +
  ".sr-work-kicker{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7aa2ff}" +
  ".sr-work-info h3{margin:6px 0 4px;font-family:" + DISPLAY + ";font-weight:400;font-size:clamp(40px,5vw,72px);line-height:.95;text-transform:uppercase}" +
  ".sr-work-tagline{margin:0 0 14px;color:#a9b8d4}" +
  ".sr-work-info p{font-size:15px;line-height:1.6}" +
  ".sr-work-info ul{margin:14px 0 0;padding:0;list-style:none;display:grid;gap:10px;font-size:14px;line-height:1.5;color:#d6e0f0}" +
  ".sr-work-info li{position:relative;padding-left:18px}.sr-work-info li::before{content:'';position:absolute;left:0;top:.55em;width:7px;height:7px;border-radius:50%;background:#2a5ee8}" +
  ".sr-work-stack{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}" +
  ".sr-work-stack span{padding:6px 12px;border-radius:999px;background:rgba(122,162,255,.14);box-shadow:inset 0 0 0 1px rgba(122,162,255,.3);font-size:12px;font-weight:600}" +
  ".sr-work-x{position:fixed;top:18px;right:18px;z-index:2;width:44px;height:44px;border:0;border-radius:50%;background:#f4f7fc;color:#13284d;font-size:18px;cursor:pointer;animation:sr-w-rise .4s ease .3s both}" +
  ".sr-work-x:hover,.sr-work-x:focus-visible{background:#2a5ee8;color:#fff;outline:none}" +
  "@media (max-width:900px){.sr-work-dlg{grid-template-columns:minmax(0,1fr);align-items:start;padding-top:76px}.sr-work-nav{width:38px;height:38px;margin-top:-19px}}" +
  "html[data-lite] .sr-work-ov{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(4,10,22,.96)}" +
  "@media (prefers-reduced-motion:reduce){.sr-work-ov,.sr-work-ov *{animation:none!important;transition:none!important}}"
