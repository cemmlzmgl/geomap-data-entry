import type { FieldDef, FieldDictionary, Gereklilik, KayitSeviyesi, VeriTipi } from './types'

/** One raw row read from the dictionary workbook, columns as-is (strings/numbers, untyped). */
export interface DictionaryRow {
  alan: unknown
  gereklilik: unknown
  veriTipi: unknown
  varsayilan: unknown
  bosIzinli: unknown
  kayitSeviyesi: unknown
}

function foldTurkish(input: string): string {
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'c')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

const LEVEL_MAP: Record<string, KayitSeviyesi> = {
  bina: 'bina',
  kat: 'kat',
  'bagimsiz bolum': 'bagimsiz_bolum',
  oda: 'oda',
  pencere: 'pencere',
  kapi: 'kapi',
  balkon: 'balkon',
  'ortak alan': 'ortak_alan',
  'cikarim kaydi': 'cikarim_kaydi'
}

const GEREKLILIK_MAP: Record<string, Gereklilik> = {
  zorunlu: 'zorunlu',
  kosullu: 'kosullu',
  'varsayilan uygulanabilir': 'varsayilan_uygulanabilir'
}

function classifyVeriTipi(raw: string): VeriTipi {
  const folded = foldTurkish(raw)
  if (folded.includes('tarih')) return 'tarih_ggaayyyy'
  if (folded.includes('evet')) return 'evet_hayir'
  if (folded.includes('kod')) return 'kat_kodu'
  if (folded.includes('tamsayi')) return 'tamsayi'
  if (folded.includes('olcu')) return 'olcu_degeri'
  if (folded.includes('alan degeri')) return 'alan_degeri'
  if (folded.includes('metin')) return 'metin'
  return 'bilinmeyen'
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function toDefaultValue(value: unknown): string | number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') return value
  return String(value).trim()
}

/**
 * Pure transform from raw dictionary rows to a typed, level-grouped FieldDictionary.
 * No file I/O here so it can run identically in the main process and in tests.
 */
export function normalizeDictionary(
  rows: DictionaryRow[],
  meta: { sourcePath: string; loadedAt: string }
): FieldDictionary {
  const fields: FieldDef[] = []
  const uyariSet = new Set<string>()

  for (const row of rows) {
    const alan = toText(row.alan)
    if (!alan) continue

    const kayitSeviyesiRaw = toText(row.kayitSeviyesi)
    const foldedLevel = foldTurkish(kayitSeviyesiRaw)
    const kayitSeviyesi = LEVEL_MAP[foldedLevel]
    if (!kayitSeviyesi) {
      uyariSet.add(kayitSeviyesiRaw || '(boş)')
      continue
    }

    const gerekliliktRaw = toText(row.gereklilik)
    const foldedGereklilik = foldTurkish(gerekliliktRaw)
    const gereklilik = GEREKLILIK_MAP[foldedGereklilik] ?? 'kosullu'

    const veriTipiRaw = toText(row.veriTipi)
    const bosIzinliRaw = foldTurkish(toText(row.bosIzinli))

    fields.push({
      alan,
      gereklilik,
      veriTipiRaw,
      veriTipi: classifyVeriTipi(veriTipiRaw),
      varsayilan: toDefaultValue(row.varsayilan),
      bosIzinli: bosIzinliRaw === 'evet',
      kayitSeviyesi,
      kayitSeviyesiRaw
    })
  }

  const byLevel: FieldDictionary['byLevel'] = {
    bina: [],
    kat: [],
    bagimsiz_bolum: [],
    oda: [],
    pencere: [],
    kapi: [],
    balkon: [],
    ortak_alan: []
  }
  for (const field of fields) {
    if (field.kayitSeviyesi === 'cikarim_kaydi') continue
    byLevel[field.kayitSeviyesi].push(field)
  }

  return {
    fields,
    byLevel,
    uyariniz: [...uyariSet],
    sourcePath: meta.sourcePath,
    loadedAt: meta.loadedAt
  }
}
