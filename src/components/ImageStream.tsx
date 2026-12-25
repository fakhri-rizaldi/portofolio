// Koridor kartu yang meluncur dari titik hilang ke arah penonton, dua rel kiri dan kanan.
// Diadaptasi dari "Image Stream Hero" (@ruixen.ui, 21st.dev): tanpa Tailwind/shadcn, kartu berupa
// elemen React (bukan hanya gambar), dan animasi berhenti saat koridor tidak terlihat di layar.
import React, { useEffect, useId, useMemo, useRef } from "react"

// Geometri koridor; semua panjang dalam cqw (persen lebar kontainer), jadi proporsinya tetap di ukuran apa pun.
const P = {
  perspective: 30,
  cardWidth: 18,
  cardHeight: 25,
  cardRadius: 0.8,
  birthHeight: 2.6, // tinggi kartu di layar saat lahir (di titik hilang)
  exitHeight: 46, // tinggi kartu di layar saat keluar frame
  railBirth: -11, // lahir menyeberang sumbu supaya tengah tidak pernah bolong
  railExit: 44,
  fan: 3.3, // >1: rel membuka cepat di awal lalu menahan
  turnBirth: 6,
  turnExit: 28,
  stops: 24,
}

// Sampel lintasan sekali supaya keyframe CSS mengikuti kurva aslinya.
// Ukuran tampak tumbuh geometris, jadi kartu berurutan selalu tumpang tindih dan pita tidak robek.
function keyframes(dir: 1 | -1, name: string) {
  const steps: string[] = []
  for (let s = 0; s <= P.stops; s++) {
    const u = s / P.stops
    const scale = (P.birthHeight / P.cardHeight) * Math.pow(P.exitHeight / P.birthHeight, u)
    const z = P.perspective * (1 - 1 / scale)
    const rail = P.railExit - (P.railExit - P.railBirth) * Math.pow(1 - u, P.fan)
    const turn = P.turnBirth + (P.turnExit - P.turnBirth) * u
    steps.push(`${(u * 100).toFixed(2)}%{transform:translate3d(${(dir * rail).toFixed(2)}cqw,0,${z.toFixed(2)}cqw) rotateY(${(-dir * turn).toFixed(2)}deg)}`)
  }
  return `@keyframes ${name}{${steps.join("")}}`
}

type Props = {
  items: React.ReactNode[] // isi kartu: rel kanan memakai indeks 0..cards-1, rel kiri cards..2*cards-1
  cards?: number // kartu per rel; terlalu sedikit membuat pita robek di dekat tepi
  speed?: number // detik untuk satu kartu menempuh seluruh koridor
  axis?: number // posisi vertikal sumbu, persen tinggi
  className?: string
}

export default function ImageStream({ items, cards = 9, speed = 18, axis = 50, className = "" }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "")
  const right = "ish-r-" + id, left = "ish-l-" + id, card = "ish-c-" + id
  const box = useRef<HTMLDivElement>(null)

  const css = useMemo(
    () =>
      keyframes(1, right) + keyframes(-1, left) +
      // dijeda, bukan dimatikan: kartu sudah tersebar oleh delay negatif, jadi tetap terlihat utuh
      `@media(prefers-reduced-motion:reduce){.${card}{animation-play-state:paused!important}}` +
      // !important: shorthand animation inline di tiap kartu ikut menyetel play-state "running"
      `.ish-off .${card}{animation-play-state:paused!important}` +
      // kartu yang bisa diklik ([data-hot]): koridor berhenti saat kursor di atasnya, dan selama dialog terbuka
      `.ish-wrap:has([data-hot]:hover) .${card},html[data-modal] .${card}{animation-play-state:paused!important}`,
    [right, left, card],
  )

  // hemat baterai: jeda animasi saat koridor di luar layar
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => el.classList.toggle("ish-off", !e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={box} className={"ish-wrap " + className} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", containerType: "inline-size", pointerEvents: "none" }}>
      <style>{css}</style>
      <div style={{ position: "absolute", inset: 0, perspective: P.perspective + "cqw", perspectiveOrigin: "50% " + axis + "%" }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
          {[right, left].map((name) =>
            Array.from({ length: cards }, (_, i) => (
              <div
                key={name + i}
                className={card}
                style={{
                  position: "absolute",
                  overflow: "hidden",
                  left: "50%",
                  top: axis + "%",
                  width: P.cardWidth + "cqw",
                  height: P.cardHeight + "cqw",
                  marginLeft: -P.cardWidth / 2 + "cqw",
                  marginTop: -P.cardHeight / 2 + "cqw",
                  borderRadius: P.cardRadius + "cqw",
                  animation: `${name} ${speed}s linear infinite`,
                  animationDelay: -(i * speed) / cards + "s", // delay negatif: koridor sudah penuh sejak frame pertama
                  backfaceVisibility: "hidden",
                }}
              >
                {/* rel kiri melanjutkan daftar (indeks + cards), jadi 2 x cards kartu berbeda tampil */}
                {items[(i + (name === left ? cards : 0)) % Math.max(items.length, 1)]}
              </div>
            )),
          )}
        </div>
      </div>
    </div>
  )
}
