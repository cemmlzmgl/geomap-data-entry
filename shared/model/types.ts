/** Case document model. Mirrors the spec's example JSON shape 1:1 for export. */

export type Kaynak = 'tiff' | 'xlsx' | 'varsayilan' | 'manuel'
export type Durum = 'belirtilmis' | 'cizimde_belirtilmemis' | 'bos_izinli' | 'belirsiz'

export interface DegerHucresi {
  deger: string | number | boolean | null
  kaynak: Kaynak | null
  durum: Durum
  /** Optional, forward-compatible with future OCR output. Never required for manual entry. */
  guven?: number
  kutu?: { x: number; y: number; genislik: number; yukseklik: number }
}

/** Field-name -> captured value. Only holds keys the operator has actually touched. */
export type FieldBag = Record<string, DegerHucresi>

/**
 * Repeated entities store their structural keys (stable local number, child arrays) as
 * declared TypeScript properties, but dictionary fields (Ada_No_Tiff, Oda_Alani_Tiff, ...)
 * are attached as plain dynamic properties directly on the same object, exactly matching
 * the spec's flat export shape (e.g. `{ "oda_no": 1, "Oda_Adi_Tiff": {...} }`).
 * Because the field set is dictionary-driven (not statically known), dynamic fields are
 * read/written through the typed helpers in `fieldAccess.ts` rather than declared here.
 */

export interface Pencere {
  pencere_no: number
}

export interface Kapi {
  kapi_no: number
}

export interface Balkon {
  balkon_no: number
}

export interface Oda {
  oda_no: number
}

export interface OrtakAlan {
  ortak_alan_no: number
  pencereler: Pencere[]
  kapilar: Kapi[]
}

export interface BagimsizBolum {
  bagimsiz_bolum_no: number
  odalar: Oda[]
  pencereler: Pencere[]
  kapilar: Kapi[]
  balkonlar: Balkon[]
}

export interface Kat {
  /** Operator-entered floor code: B, B1, B2, Z, K1, K2, ... Free text, not auto-assigned. */
  kat_no: string
  bagimsiz_bolumler: BagimsizBolum[]
  ortak_alanlar: OrtakAlan[]
}

export interface Kaynaklar {
  tiff_dosya_adi: string | null
  xlsx_dosya_adi: string | null
}

/** The canonical exportable document shape, matching the spec's example exactly. */
export interface VakaExport {
  surum: string
  vaka_kimligi: string
  kaynaklar: Kaynaklar
  bina: FieldBag
  katlar: Kat[]
}

/** Internal, main-process-only info needed to keep editing a case; stripped before export. */
export interface WorkspaceInfo {
  tiffPath: string | null
  xlsxPath: string | null
  tilesDir: string | null
  guncellenmeTarihi: string
}

/** The working/autosave document: export shape + local workspace pointers. */
export interface VakaCalismaBelgesi extends VakaExport {
  _workspace: WorkspaceInfo
}
