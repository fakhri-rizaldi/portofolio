// "Ayo bangun bareng": pengunjung klik beberapa pilihan, surat di kanan menulis dirinya sendiri, lalu tombol kirim
// membuka aplikasi email dengan isi surat itu (mailto, tanpa server).
import { useState } from "react"
import { useLang } from "./lang"

// pilihan disimpan sebagai indeks supaya tetap terpilih saat bahasa diganti
const Q = [
  { key: "jenis", label: ["Mau bikin apa?", "What do you want to build?"],
    opts: [["website company profile", "a company profile website"], ["aplikasi web", "a web app"], ["dashboard data", "a data dashboard"], ["desain UI/UX", "a UI/UX design"], ["toko online", "an online store"]] },
  { key: "budget", label: ["Kisaran budget", "Budget range"],
    opts: [["di bawah 5 juta", "under IDR 5 million"], ["5 sampai 15 juta", "IDR 5 to 15 million"], ["di atas 15 juta", "over IDR 15 million"], ["dibahas dulu", "open to discuss"]] },
  { key: "mulai", label: ["Kapan mulai?", "When to start?"],
    opts: [["secepatnya", "as soon as possible"], ["1 sampai 3 bulan lagi", "in 1 to 3 months"], ["masih santai", "no rush yet"]] },
] as const
type Key = (typeof Q)[number]["key"]

export default function Brief({ email, photo }: { email: string; photo: string }) {
  const { lang, t } = useLang()
  const L = lang === "en" ? 1 : 0
  const [pick, setPick] = useState<Partial<Record<Key, number>>>({})
  const [story, setStory] = useState("")
  const [name, setName] = useState("")
  const [sent, setSent] = useState(false)

  const v = (k: Key) => {
    const q = Q.find((x) => x.key === k)!, n = pick[k]
    return n === undefined ? "…" : q.opts[n][L]
  }
  const has = (k: Key) => (pick[k] === undefined ? "br-empty" : "")
  const line = lang === "en"
    ? `I'd like to build ${v("jenis")}. Budget is ${v("budget")}, and I plan to start ${v("mulai")}.`
    : `Saya mau bikin ${v("jenis")}. Budget ${v("budget")}, rencananya mulai ${v("mulai")}.`
  const body =
    `${t("Halo", "Hi")} Fakhri,\n\n${line}\n` +
    (story.trim() ? `\n${story.trim()}\n` : "") +
    `\n${t("Salam", "Best regards")},\n${name.trim() || "…"}`

  const send = () => {
    const subject = t("Brief proyek: ", "Project brief: ") + (pick.jenis === undefined ? t("ngobrol dulu", "let's talk") : v("jenis"))
    setSent(true)
    // jeda sebentar supaya animasi surat terbang terlihat sebelum aplikasi email terbuka
    window.setTimeout(() => {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    }, 650)
    window.setTimeout(() => setSent(false), 2600)
  }

  return (
    <div className="br">
      <style>{CSS}</style>
      <div className="br-q">
        {Q.map((q, i) => (
          <fieldset key={q.key}>
            <legend><i>0{i + 1}</i>{q.label[L]}</legend>
            <div className="br-chips">
              {q.opts.map((o, n) => (
                <button key={o[0]} type="button" aria-pressed={pick[q.key] === n} onClick={() => setPick((p) => ({ ...p, [q.key]: p[q.key] === n ? undefined : n }))}>{o[L]}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className={"br-letter" + (sent ? " br-sent" : "")}>
        <div className="br-stamp" aria-hidden="true">
          <img src={photo} alt="" draggable={false} loading="lazy" />
          <span>DEV · 2027</span>
        </div>
        <div className="br-mark" aria-hidden="true">FULL<br />STACK<br />POST</div>
        <small className="br-to">{t("Kepada Yth.", "To:")} Muhammad Fakhri Rizaldi</small>
        <p>{t("Halo", "Hi")} Fakhri,</p>
        {lang === "en" ? (
          <p>
            I'd like to build <b className={has("jenis")}>{v("jenis")}</b>. Budget is{" "}
            <b className={has("budget")}>{v("budget")}</b>, and I plan to start{" "}
            <b className={has("mulai")}>{v("mulai")}</b>.
          </p>
        ) : (
          <p>
            Saya mau bikin <b className={has("jenis")}>{v("jenis")}</b>. Budget{" "}
            <b className={has("budget")}>{v("budget")}</b>, rencananya mulai{" "}
            <b className={has("mulai")}>{v("mulai")}</b>.
          </p>
        )}
        <label className="br-line">
          <span className="br-sr">{t("Cerita singkat proyek", "Short project story")}</span>
          <textarea rows={2} maxLength={400} value={story} onChange={(e) => setStory(e.target.value)} placeholder={t("Ceritakan sedikit idemu di sini (opsional)", "Tell me a bit about your idea (optional)")} />
        </label>
        <p className="br-sign">
          {t("Salam", "Best regards")},
          <label className="br-line br-name">
            <span className="br-sr">{t("Nama kamu", "Your name")}</span>
            <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={t("nama kamu", "your name")} />
          </label>
        </p>
        <button type="button" className="br-send" onClick={send} disabled={sent}>
          {sent ? t("Membuka aplikasi email…", "Opening your email app…") : t("Kirim surat ke Fakhri →", "Send the letter to Fakhri →")}
        </button>
      </div>
    </div>
  )
}

const DISPLAY = "SrDisplay,Impact,'Arial Narrow',sans-serif"
const SANS = "SrSans,ui-sans-serif,system-ui,sans-serif"
const HAND = "'Segoe Print','Bradley Hand','Comic Sans MS',cursive"
const CSS =
  ".br{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(20px,3vw,48px);align-items:center;font-family:" + SANS + "}" +
  ".br-q{display:grid;gap:22px}" +
  ".br fieldset{margin:0;padding:0;border:0;min-width:0}" +
  ".br legend{display:flex;align-items:baseline;gap:10px;margin-bottom:10px;padding:0;color:#eef3fb;font-weight:700;font-size:15px}" +
  ".br legend i{font-style:normal;font-family:" + DISPLAY + ";font-size:22px;color:#7aa2ff}" +
  ".br-chips{display:flex;flex-wrap:wrap;gap:8px}" +
  ".br-chips button{padding:8px 14px;border:0;border-radius:999px;background:rgba(122,162,255,.1);box-shadow:inset 0 0 0 1px rgba(122,162,255,.35);color:#cfdcff;font:500 13px " + SANS + ";cursor:pointer;transition:background .2s,color .2s,transform .2s,box-shadow .2s}" +
  ".br-chips button:hover{background:rgba(122,162,255,.22);transform:translateY(-2px)}" +
  ".br-chips button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
  ".br-chips button[aria-pressed=true]{background:#f4f7fc;color:#13284d;box-shadow:0 6px 18px rgba(42,94,232,.45)}" +
  // surat: kertas krem, garis tipis, prangko berfoto, cap pos
  ".br-letter{position:relative;padding:34px 32px 28px;border-radius:6px;color:#1d2a44;transform:rotate(1.5deg);" +
  "background:repeating-linear-gradient(transparent 0 31px,rgba(42,94,232,.12) 31px 32px),#fbf6ec;box-shadow:0 30px 70px rgba(0,0,0,.5),0 0 0 1px rgba(0,0,0,.04);transition:transform .4s}" +
  ".br-letter:hover{transform:rotate(0)}" +
  ".br-letter::before{content:'';position:absolute;inset:0 0 auto;height:8px;border-radius:6px 6px 0 0;background:repeating-linear-gradient(-45deg,#2a5ee8 0 12px,#fbf6ec 12px 20px,#e2453c 20px 32px,#fbf6ec 32px 40px)}" +
  ".br-stamp{position:absolute;top:22px;right:24px;width:64px;padding:5px 5px 4px;background:#fff;transform:rotate(4deg);box-shadow:0 2px 6px rgba(0,0,0,.15);outline:4px dotted #fbf6ec;outline-offset:-2px}" +
  ".br-stamp img{display:block;width:100%;aspect-ratio:.85;object-fit:cover;filter:grayscale(1) contrast(1.1) sepia(.2) hue-rotate(190deg) saturate(2)}" +
  ".br-stamp span{display:block;margin-top:3px;text-align:center;font:700 7px " + SANS + ";letter-spacing:.08em;color:#2a5ee8}" +
  ".br-mark{position:absolute;top:30px;right:70px;width:66px;height:66px;display:grid;place-items:center;border:2px solid rgba(226,69,60,.55);border-radius:50%;color:rgba(226,69,60,.65);font:800 9px/1.15 " + SANS + ";text-align:center;letter-spacing:.06em;transform:rotate(-14deg)}" +
  ".br-to{display:block;margin:0 0 18px;padding-right:130px;font-size:12px;color:#6b7891}" +
  ".br-letter p{margin:0 0 10px;font-family:" + HAND + ";font-size:17px;line-height:32px}" +
  ".br-letter b{font-weight:700;color:#2a5ee8;background:linear-gradient(transparent 62%,rgba(245,184,0,.45) 62%);transition:color .2s}" +
  ".br-letter b.br-empty{color:#9aa6bb;background:none}" +
  ".br-line textarea,.br-line input{width:100%;box-sizing:border-box;border:0;padding:0;background:transparent;color:#1d2a44;font-family:" + HAND + ";font-size:16px;line-height:32px;resize:none;outline:none}" +
  ".br-line textarea::placeholder,.br-line input::placeholder{color:#9aa6bb}" +
  ".br-line textarea:focus,.br-line input:focus{background:rgba(42,94,232,.06)}" +
  ".br-sign{display:flex;flex-direction:column;margin-top:6px!important}" +
  ".br-name input{max-width:220px;font-size:20px}" +
  ".br-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}" +
  ".br-send{margin-top:12px;padding:12px 20px;border:0;border-radius:999px;background:#2a5ee8;color:#fff;font:700 14px " + SANS + ";cursor:pointer;box-shadow:0 10px 24px rgba(42,94,232,.4);transition:transform .2s,background .2s}" +
  ".br-send:hover{transform:translateY(-2px);background:#1f4fd1}.br-send:focus-visible{outline:2px solid #13284d;outline-offset:3px}.br-send:disabled{cursor:default}" +
  // kirim: surat terbang ke kanan atas lalu kembali
  ".br-sent{animation:br-fly 2.4s cubic-bezier(.5,0,.3,1) both}" +
  "@keyframes br-fly{0%{transform:rotate(1.5deg)}22%{transform:translate(40vw,-60vh) rotate(24deg) scale(.4);opacity:0}70%{transform:translateY(40px) rotate(1.5deg);opacity:0}100%{transform:rotate(1.5deg);opacity:1}}" +
  "@media (max-width:1100px){.br{grid-template-columns:minmax(0,1fr)}.br-letter{max-width:560px;width:100%;justify-self:center;box-sizing:border-box}}" +
  "@media (max-width:767px){.br-letter{padding:30px 20px 22px}.br-mark{display:none}.br-stamp{width:52px;right:16px}.br-to{padding-right:64px}.br-letter p{font-size:15px}}" +
  "@media (prefers-reduced-motion:reduce){.br-sent{animation:none}.br-letter,.br-chips button{transition:none}}"
