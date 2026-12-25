// Mode hemat otomatis: perangkat lemah mendapat versi ringan tanpa tombol apa pun.
// Aktif bila spesifikasinya rendah, pengguna minta hemat data, atau animasi terukur patah-patah.
// Hasilnya ditandai sebagai <html data-lite="1">; CSS dan JS lain tinggal membacanya.
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }

const nav = navigator as Nav
let lite =
  (nav.hardwareConcurrency || 8) <= 4 || // CPU 4 core ke bawah
  (nav.deviceMemory ?? 8) < 4 || // RAM 2 GB ke bawah (hanya Chrome/Android yang memberi tahu)
  !!nav.connection?.saveData // mode hemat data di HP
const subs = new Set<() => void>()

export const isLite = () => lite
export const onLite = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

export function setLite() {
  if (lite) return
  lite = true
  document.documentElement.dataset.lite = "1"
  subs.forEach((f) => f())
}
if (lite) document.documentElement.dataset.lite = "1"

// Ukur kelancaran 2 detik saat halaman sedang tampil; patah-patah berarti pindah ke mode hemat.
// Menangkap perangkat yang tidak memberi info spesifikasi (mis. iPhone lama).
export function probeFrames(ms = 2000) {
  if (lite) return
  const gaps: number[] = []
  let prev = 0, t0 = 0
  const tick = (t: number) => {
    if (lite) return
    if (document.hidden) { prev = 0; requestAnimationFrame(tick); return } // tab di belakang: jangan dihitung
    if (prev) gaps.push(t - prev)
    else if (!t0) t0 = t
    prev = t
    if (t - t0 < ms) { requestAnimationFrame(tick); return }
    if (judge(gaps)) setLite()
  }
  requestAnimationFrame(tick)
}

// lambat = median frame di atas 24 ms (< ~42 fps), atau lebih dari 1/5 frame di atas 50 ms (tersendat)
export function judge(gaps: number[]) {
  if (gaps.length < 10) return true // dalam 2 detik tak sampai 10 frame: sangat lambat
  const s = [...gaps].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)] > 24 || s.filter((g) => g > 50).length > s.length / 5
}
