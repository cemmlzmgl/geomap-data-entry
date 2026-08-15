import type {
  BagimsizBolum,
  Balkon,
  Kapi,
  Kat,
  OrtakAlan,
  Oda,
  Pencere,
  VakaCalismaBelgesi,
  VakaExport,
  WorkspaceInfo
} from './types'

const SURUM = '1.0'

/**
 * Stable local numbering: max existing sibling number + 1, starting at 1.
 * Never reused after a sibling is removed, so surviving siblings keep their numbers.
 */
function sonrakiNo(existing: { no: number }[]): number {
  if (existing.length === 0) return 1
  return Math.max(...existing.map((e) => e.no)) + 1
}

export function yeniVaka(vakaKimligi: string): VakaCalismaBelgesi {
  return {
    surum: SURUM,
    vaka_kimligi: vakaKimligi,
    kaynaklar: { tiff_dosya_adi: null, xlsx_dosya_adi: null },
    bina: {},
    katlar: [],
    _workspace: {
      tiffPath: null,
      xlsxPath: null,
      tilesDir: null,
      guncellenmeTarihi: new Date().toISOString()
    }
  }
}

export function yeniKat(katNo: string): Kat {
  return { kat_no: katNo, bagimsiz_bolumler: [], ortak_alanlar: [] }
}

export function yeniBagimsizBolum(existing: BagimsizBolum[]): BagimsizBolum {
  return {
    bagimsiz_bolum_no: sonrakiNo(existing.map((b) => ({ no: b.bagimsiz_bolum_no }))),
    odalar: [],
    pencereler: [],
    kapilar: [],
    balkonlar: []
  }
}

export function yeniOrtakAlan(existing: OrtakAlan[]): OrtakAlan {
  return {
    ortak_alan_no: sonrakiNo(existing.map((o) => ({ no: o.ortak_alan_no }))),
    pencereler: [],
    kapilar: []
  }
}

export function yeniOda(existing: Oda[]): Oda {
  return { oda_no: sonrakiNo(existing.map((o) => ({ no: o.oda_no }))) }
}

export function yeniPencere(existing: Pencere[]): Pencere {
  return { pencere_no: sonrakiNo(existing.map((p) => ({ no: p.pencere_no }))) }
}

export function yeniKapi(existing: Kapi[]): Kapi {
  return { kapi_no: sonrakiNo(existing.map((k) => ({ no: k.kapi_no }))) }
}

export function yeniBalkon(existing: Balkon[]): Balkon {
  return { balkon_no: sonrakiNo(existing.map((b) => ({ no: b.balkon_no }))) }
}

/** Strips internal workspace info to produce the clean, spec-example-compatible export shape. */
export function disaAktarBelgesi(doc: VakaCalismaBelgesi): VakaExport {
  const { _workspace, ...rest } = doc
  return JSON.parse(JSON.stringify(rest)) as VakaExport
}

/** Rehydrates a previously exported (or working) JSON document into an editable working document. */
export function iceAktarBelgesi(
  disaAktarilan: VakaExport,
  workspace: Partial<WorkspaceInfo> = {}
): VakaCalismaBelgesi {
  return {
    ...JSON.parse(JSON.stringify(disaAktarilan)),
    _workspace: {
      tiffPath: workspace.tiffPath ?? null,
      xlsxPath: workspace.xlsxPath ?? null,
      tilesDir: workspace.tilesDir ?? null,
      guncellenmeTarihi: workspace.guncellenmeTarihi ?? new Date().toISOString()
    }
  }
}
