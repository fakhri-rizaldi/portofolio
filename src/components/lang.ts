// Bahasa situs (ID/EN): satu nilai global, disimpan di localStorage, diikuti semua komponen lewat useLang().
import { useSyncExternalStore } from "react"

export type Lang = "id" | "en"
export type Tx = { id: string; en: string }

const KEY = "lang"
const saved = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null
let lang: Lang = saved === "en" || saved === "id" ? saved : "id"
const subs = new Set<() => void>()
if (typeof document !== "undefined") document.documentElement.lang = lang

export const getLang = () => lang
export function setLang(l: Lang) {
  if (l === lang) return
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* mode privat: cukup tanpa disimpan */ }
  document.documentElement.lang = l
  subs.forEach((f) => f())
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

/** t("teks id", "english text") untuk atribut dan string; tx({id, en}) untuk data. */
export function useLang() {
  const l = useSyncExternalStore(subscribe, getLang, getLang)
  return { lang: l, t: (id: string, en: string) => (l === "en" ? en : id), tx: (o: Tx) => o[l] }
}

/** Teks dua bahasa yang bisa ditaruh di JSX mana saja, termasuk konstanta modul: <T id="..." en="..." /> */
export function T({ id, en }: Tx) {
  return useLang().t(id, en)
}
