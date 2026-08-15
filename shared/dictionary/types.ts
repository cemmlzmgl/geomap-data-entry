/** Field dictionary types, derived from Cikarilacak_Data_guncel.xlsx. */

export type Gereklilik = 'zorunlu' | 'kosullu' | 'varsayilan_uygulanabilir'

/** Internal record-level keys. `cikarim_kaydi` rows are meta (durum concept) and excluded from entity forms. */
export type KayitSeviyesi =
  | 'bina'
  | 'kat'
  | 'bagimsiz_bolum'
  | 'oda'
  | 'pencere'
  | 'kapi'
  | 'balkon'
  | 'ortak_alan'
  | 'cikarim_kaydi'

/** Coarse data type used for basic (non-CAD, non-CityMax) type checking. */
export type VeriTipi =
  | 'tamsayi'
  | 'metin'
  | 'olcu_degeri'
  | 'alan_degeri'
  | 'kat_kodu'
  | 'tarih_ggaayyyy'
  | 'evet_hayir'
  | 'bilinmeyen'

export interface FieldDef {
  /** Stable JSON key, e.g. Ada_No_Tiff. Exactly as written in the dictionary. */
  alan: string
  gereklilik: Gereklilik
  /** Raw "Veri tipi / değer biçimi" text from the dictionary, shown verbatim in the UI. */
  veriTipiRaw: string
  veriTipi: VeriTipi
  /** Default value, if the dictionary provides one (only meaningful when gereklilik allows a default). */
  varsayilan: string | number | null
  /** Whether an empty value is an allowed terminal state for this field. */
  bosIzinli: boolean
  kayitSeviyesi: KayitSeviyesi
  /** Raw level label from the dictionary, e.g. "Bağımsız bölüm", for display/diagnostics. */
  kayitSeviyesiRaw: string
}

export interface FieldDictionary {
  /** All fields in dictionary row order, including cikarim_kaydi rows. */
  fields: FieldDef[]
  /** Fields grouped by record level, cikarim_kaydi excluded. */
  byLevel: Record<Exclude<KayitSeviyesi, 'cikarim_kaydi'>, FieldDef[]>
  /** Level labels found in the source workbook that could not be mapped to a known level. */
  uyariniz: string[]
  sourcePath: string
  loadedAt: string
}
