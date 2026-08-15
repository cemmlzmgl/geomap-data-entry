import { create } from 'zustand'
import { produce } from 'immer'
import type { FieldDictionary, KayitSeviyesi } from '@shared/dictionary/types'
import type { VakaCalismaBelgesi, DegerHucresi, Kat, BagimsizBolum, OrtakAlan } from '@shared/model/types'
import {
  yeniKat,
  yeniBagimsizBolum,
  yeniOrtakAlan,
  yeniOda,
  yeniPencere,
  yeniKapi,
  yeniBalkon
} from '@shared/model/emptyFactory'
import { alanAyarla, alanSil } from '@shared/model/fieldAccess'
import type { VakaOzeti, XlsxTablosu, TileBilgisi, DisaAktarSonucu } from '@shared/ipc/types'
import type { DogrulamaSonucu } from '@shared/schema/validate'

/** A navigation path from the building root down to the selected tree node. */
export type PathStep =
  | { k: 'kat'; i: number }
  | { k: 'bolum'; i: number }
  | { k: 'ortak_alan'; i: number }
  | { k: 'oda'; i: number }
  | { k: 'pencere'; i: number }
  | { k: 'kapi'; i: number }
  | { k: 'balkon'; i: number }

export type SelectionPath = PathStep[]

type VarlikSeviyesi = Exclude<KayitSeviyesi, 'cikarim_kaydi'>

export function resolveNode(
  doc: VakaCalismaBelgesi,
  path: SelectionPath
): { entity: Record<string, unknown>; level: VarlikSeviyesi } | null {
  if (path.length === 0) return { entity: doc.bina as unknown as Record<string, unknown>, level: 'bina' }

  let node: unknown = doc
  let level: VarlikSeviyesi = 'bina'
  let kat: Kat | null = null

  for (const step of path) {
    if (step.k === 'kat') {
      kat = doc.katlar[step.i]
      node = kat
      level = 'kat'
    } else if (step.k === 'bolum') {
      if (!kat) return null
      node = kat.bagimsiz_bolumler[step.i]
      level = 'bagimsiz_bolum'
    } else if (step.k === 'ortak_alan') {
      if (!kat) return null
      node = kat.ortak_alanlar[step.i]
      level = 'ortak_alan'
    } else if (step.k === 'oda') {
      node = (node as BagimsizBolum).odalar[step.i]
      level = 'oda'
    } else if (step.k === 'pencere') {
      node = (node as BagimsizBolum | OrtakAlan).pencereler[step.i]
      level = 'pencere'
    } else if (step.k === 'kapi') {
      node = (node as BagimsizBolum | OrtakAlan).kapilar[step.i]
      level = 'kapi'
    } else if (step.k === 'balkon') {
      node = (node as BagimsizBolum).balkonlar[step.i]
      level = 'balkon'
    }
    if (node === undefined) return null
  }
  return { entity: node as Record<string, unknown>, level }
}

interface CaseState {
  dictionary: FieldDictionary | null
  dictionaryUyari: string[]
  doc: VakaCalismaBelgesi | null
  dirty: boolean
  selection: SelectionPath
  caseList: VakaOzeti[]
  workspaceRoot: string
  xlsxTable: XlsxTablosu | null
  tileInfo: TileBilgisi | null
  validation: DogrulamaSonucu | null
  hataMesaji: string | null

  loadDictionary(): Promise<void>
  refreshCaseList(): Promise<void>
  newCase(vakaKimligi: string): Promise<void>
  openCase(vakaKimligi: string): Promise<void>
  openDemoCase(): Promise<void>
  closeCase(): void
  saveCase(): Promise<void>
  select(path: SelectionPath): void

  setField(alan: string, hucre: DegerHucresi): void
  clearField(alan: string): void

  addKat(katNo: string): void
  removeKat(katIdx: number): void
  renameKat(katIdx: number, katNo: string): void
  addBagimsizBolum(katIdx: number): void
  removeBagimsizBolum(katIdx: number, bolumIdx: number): void
  addOrtakAlan(katIdx: number): void
  removeOrtakAlan(katIdx: number, alanIdx: number): void
  addOda(katIdx: number, bolumIdx: number): void
  removeOda(katIdx: number, bolumIdx: number, odaIdx: number): void
  addPencere(katIdx: number, parent: { k: 'bolum' | 'ortak_alan'; i: number }): void
  removePencere(katIdx: number, parent: { k: 'bolum' | 'ortak_alan'; i: number }, pencereIdx: number): void
  addKapi(katIdx: number, parent: { k: 'bolum' | 'ortak_alan'; i: number }): void
  removeKapi(katIdx: number, parent: { k: 'bolum' | 'ortak_alan'; i: number }, kapiIdx: number): void
  addBalkon(katIdx: number, bolumIdx: number): void
  removeBalkon(katIdx: number, bolumIdx: number, balkonIdx: number): void

  attachTiff(): Promise<void>
  attachXlsx(): Promise<void>
  runValidation(): Promise<void>
  exportJson(): Promise<DisaAktarSonucu | null>
  pickWorkspaceRoot(): Promise<void>
}

function markDirty(dirty: boolean): void {
  window.geomap?.case.setDirty(dirty)
}

export const useCaseStore = create<CaseState>((set, get) => ({
  dictionary: null,
  dictionaryUyari: [],
  doc: null,
  dirty: false,
  selection: [],
  caseList: [],
  workspaceRoot: '',
  xlsxTable: null,
  tileInfo: null,
  validation: null,
  hataMesaji: null,

  async loadDictionary() {
    const dictionary = await window.geomap.dictionary.load()
    set({ dictionary, dictionaryUyari: dictionary.uyariniz })
    const workspaceRoot = await window.geomap.case.getWorkspaceRoot()
    set({ workspaceRoot })
  },

  async refreshCaseList() {
    const caseList = await window.geomap.case.list()
    set({ caseList })
  },

  async newCase(vakaKimligi: string) {
    try {
      const doc = await window.geomap.case.create(vakaKimligi)
      set({ doc, selection: [], xlsxTable: null, tileInfo: null, validation: null, dirty: false, hataMesaji: null })
    } catch (err) {
      set({ hataMesaji: err instanceof Error ? err.message : String(err) })
    }
  },

  async openCase(vakaKimligi: string) {
    const doc = await window.geomap.case.open(vakaKimligi)
    set({ doc, selection: [], xlsxTable: null, tileInfo: null, validation: null, dirty: false, hataMesaji: null })
    if (doc._workspace.xlsxPath) {
      window.geomap.files.readXlsxTable(doc._workspace.xlsxPath).then((xlsxTable) => set({ xlsxTable }))
    }
    if (doc._workspace.tiffPath) {
      window.geomap.tiff.ensureTiles(doc._workspace.tiffPath).then((tileInfo) => set({ tileInfo }))
    }
  },

  async openDemoCase() {
    const doc = await window.geomap.case.openDemo()
    set({ doc, selection: [], xlsxTable: null, tileInfo: null, validation: null, dirty: false, hataMesaji: null })
  },

  closeCase() {
    markDirty(false)
    set({ doc: null, selection: [], xlsxTable: null, tileInfo: null, validation: null, dirty: false })
  },

  async saveCase() {
    const { doc } = get()
    if (!doc) return
    const saved = await window.geomap.case.save(doc)
    set({ doc: saved, dirty: false })
    markDirty(false)
  },

  select(path) {
    set({ selection: path })
  },

  setField(alan, hucre) {
    set(
      produce((state: CaseState) => {
        if (!state.doc) return
        const node = resolveNode(state.doc, state.selection)
        if (!node) return
        alanAyarla(node.entity, alan, hucre)
      })
    )
    set({ dirty: true })
    markDirty(true)
  },

  clearField(alan) {
    set(
      produce((state: CaseState) => {
        if (!state.doc) return
        const node = resolveNode(state.doc, state.selection)
        if (!node) return
        alanSil(node.entity, alan)
      })
    )
    set({ dirty: true })
    markDirty(true)
  },

  addKat(katNo) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar.push(yeniKat(katNo))
      })
    )
    const idx = (get().doc?.katlar.length ?? 1) - 1
    set({ selection: [{ k: 'kat', i: idx }], dirty: true })
    markDirty(true)
  },

  removeKat(katIdx) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar.splice(katIdx, 1)
      })
    )
    set({ selection: [], dirty: true })
    markDirty(true)
  },

  renameKat(katIdx, katNo) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (kat) kat.kat_no = katNo
      })
    )
    set({ dirty: true })
    markDirty(true)
  },

  addBagimsizBolum(katIdx) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        kat.bagimsiz_bolumler.push(yeniBagimsizBolum(kat.bagimsiz_bolumler))
      })
    )
    const len = get().doc?.katlar[katIdx]?.bagimsiz_bolumler.length ?? 1
    set({ selection: [{ k: 'kat', i: katIdx }, { k: 'bolum', i: len - 1 }], dirty: true })
    markDirty(true)
  },

  removeBagimsizBolum(katIdx, bolumIdx) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar[katIdx]?.bagimsiz_bolumler.splice(bolumIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }], dirty: true })
    markDirty(true)
  },

  addOrtakAlan(katIdx) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        kat.ortak_alanlar.push(yeniOrtakAlan(kat.ortak_alanlar))
      })
    )
    const len = get().doc?.katlar[katIdx]?.ortak_alanlar.length ?? 1
    set({ selection: [{ k: 'kat', i: katIdx }, { k: 'ortak_alan', i: len - 1 }], dirty: true })
    markDirty(true)
  },

  removeOrtakAlan(katIdx, alanIdx) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar[katIdx]?.ortak_alanlar.splice(alanIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }], dirty: true })
    markDirty(true)
  },

  addOda(katIdx, bolumIdx) {
    set(
      produce((state: CaseState) => {
        const bolum = state.doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]
        if (!bolum) return
        bolum.odalar.push(yeniOda(bolum.odalar))
      })
    )
    const len = get().doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]?.odalar.length ?? 1
    set({
      selection: [{ k: 'kat', i: katIdx }, { k: 'bolum', i: bolumIdx }, { k: 'oda', i: len - 1 }],
      dirty: true
    })
    markDirty(true)
  },

  removeOda(katIdx, bolumIdx, odaIdx) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]?.odalar.splice(odaIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }, { k: 'bolum', i: bolumIdx }], dirty: true })
    markDirty(true)
  },

  addPencere(katIdx, parent) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        const container = parent.k === 'bolum' ? kat.bagimsiz_bolumler[parent.i] : kat.ortak_alanlar[parent.i]
        if (!container) return
        container.pencereler.push(yeniPencere(container.pencereler))
      })
    )
    const kat = get().doc?.katlar[katIdx]
    const container = parent.k === 'bolum' ? kat?.bagimsiz_bolumler[parent.i] : kat?.ortak_alanlar[parent.i]
    const len = container?.pencereler.length ?? 1
    set({
      selection: [{ k: 'kat', i: katIdx }, { k: parent.k, i: parent.i }, { k: 'pencere', i: len - 1 }],
      dirty: true
    })
    markDirty(true)
  },

  removePencere(katIdx, parent, pencereIdx) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        const container = parent.k === 'bolum' ? kat.bagimsiz_bolumler[parent.i] : kat.ortak_alanlar[parent.i]
        container?.pencereler.splice(pencereIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }, { k: parent.k, i: parent.i }], dirty: true })
    markDirty(true)
  },

  addKapi(katIdx, parent) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        const container = parent.k === 'bolum' ? kat.bagimsiz_bolumler[parent.i] : kat.ortak_alanlar[parent.i]
        if (!container) return
        container.kapilar.push(yeniKapi(container.kapilar))
      })
    )
    const kat = get().doc?.katlar[katIdx]
    const container = parent.k === 'bolum' ? kat?.bagimsiz_bolumler[parent.i] : kat?.ortak_alanlar[parent.i]
    const len = container?.kapilar.length ?? 1
    set({
      selection: [{ k: 'kat', i: katIdx }, { k: parent.k, i: parent.i }, { k: 'kapi', i: len - 1 }],
      dirty: true
    })
    markDirty(true)
  },

  removeKapi(katIdx, parent, kapiIdx) {
    set(
      produce((state: CaseState) => {
        const kat = state.doc?.katlar[katIdx]
        if (!kat) return
        const container = parent.k === 'bolum' ? kat.bagimsiz_bolumler[parent.i] : kat.ortak_alanlar[parent.i]
        container?.kapilar.splice(kapiIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }, { k: parent.k, i: parent.i }], dirty: true })
    markDirty(true)
  },

  addBalkon(katIdx, bolumIdx) {
    set(
      produce((state: CaseState) => {
        const bolum = state.doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]
        if (!bolum) return
        bolum.balkonlar.push(yeniBalkon(bolum.balkonlar))
      })
    )
    const len = get().doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]?.balkonlar.length ?? 1
    set({
      selection: [{ k: 'kat', i: katIdx }, { k: 'bolum', i: bolumIdx }, { k: 'balkon', i: len - 1 }],
      dirty: true
    })
    markDirty(true)
  },

  removeBalkon(katIdx, bolumIdx, balkonIdx) {
    set(
      produce((state: CaseState) => {
        state.doc?.katlar[katIdx]?.bagimsiz_bolumler[bolumIdx]?.balkonlar.splice(balkonIdx, 1)
      })
    )
    set({ selection: [{ k: 'kat', i: katIdx }, { k: 'bolum', i: bolumIdx }], dirty: true })
    markDirty(true)
  },

  async attachTiff() {
    const path = await window.geomap.files.pickTiff()
    if (!path || !get().doc) return
    set(
      produce((state: CaseState) => {
        if (!state.doc) return
        state.doc._workspace.tiffPath = path
        state.doc.kaynaklar.tiff_dosya_adi = path.split(/[/\\]/).pop() ?? path
      })
    )
    set({ dirty: true })
    markDirty(true)
    const tileInfo = await window.geomap.tiff.ensureTiles(path)
    set({ tileInfo })
  },

  async attachXlsx() {
    const path = await window.geomap.files.pickXlsx()
    if (!path || !get().doc) return
    set(
      produce((state: CaseState) => {
        if (!state.doc) return
        state.doc._workspace.xlsxPath = path
        state.doc.kaynaklar.xlsx_dosya_adi = path.split(/[/\\]/).pop() ?? path
      })
    )
    set({ dirty: true })
    markDirty(true)
    const xlsxTable = await window.geomap.files.readXlsxTable(path)
    set({ xlsxTable })
  },

  async runValidation() {
    const { doc } = get()
    if (!doc) return
    const validation = await window.geomap.case.validate(doc)
    set({ validation })
  },

  async exportJson() {
    const { doc } = get()
    if (!doc) return null
    const sonuc = await window.geomap.case.exportJson(doc)
    set({ validation: { gecerli: sonuc.basarili, hatalar: sonuc.hatalar } })
    return sonuc
  },

  async pickWorkspaceRoot() {
    const root = await window.geomap.case.pickWorkspaceRoot()
    if (root) set({ workspaceRoot: root })
  }
}))
