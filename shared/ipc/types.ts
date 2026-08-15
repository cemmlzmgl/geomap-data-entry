import type { FieldDictionary } from '../dictionary/types'
import type { VakaCalismaBelgesi } from '../model/types'
import type { DogrulamaSonucu } from '../schema/validate'

export interface VakaOzeti {
  vakaKimligi: string
  guncellenmeTarihi: string
  dosyaYolu: string
}

export interface DisaAktarSonucu {
  basarili: boolean
  hatalar: DogrulamaSonucu['hatalar']
  dosyaYolu?: string
  iptal?: boolean
}

export interface TileBilgisi {
  dziUrl: string
  cacheKey: string
}

export interface XlsxTablosu {
  sayfaAdi: string
  basliklar: string[]
  satirlar: Array<Array<string | number | boolean | null>>
}

/** The full API surface exposed to the renderer via contextBridge as `window.geomap`. */
export interface GeomapApi {
  dictionary: {
    load(): Promise<FieldDictionary>
    reload(customPath?: string): Promise<FieldDictionary>
  }
  case: {
    list(): Promise<VakaOzeti[]>
    exists(vakaKimligi: string): Promise<boolean>
    create(vakaKimligi: string): Promise<VakaCalismaBelgesi>
    open(vakaKimligi: string): Promise<VakaCalismaBelgesi>
    openDemo(): Promise<VakaCalismaBelgesi>
    save(doc: VakaCalismaBelgesi): Promise<VakaCalismaBelgesi>
    delete(vakaKimligi: string): Promise<boolean>
    validate(doc: VakaCalismaBelgesi): Promise<DogrulamaSonucu>
    exportJson(doc: VakaCalismaBelgesi): Promise<DisaAktarSonucu>
    getWorkspaceRoot(): Promise<string>
    pickWorkspaceRoot(): Promise<string | null>
    setDirty(dirty: boolean): void
  }
  files: {
    pickTiff(): Promise<string | null>
    pickXlsx(): Promise<string | null>
    readXlsxTable(path: string): Promise<XlsxTablosu>
  }
  tiff: {
    ensureTiles(path: string): Promise<TileBilgisi>
  }
}
