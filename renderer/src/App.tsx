import { useEffect, useRef, useState } from 'react'
import { useCaseStore } from './state/caseStore'
import CaseManager from './components/CaseManager/CaseManager'
import Tree from './components/Tree/Tree'
import FormPanel from './components/FormPanel/FormPanel'
import TiffViewer from './components/TiffViewer/TiffViewer'
import XlsxPanel from './components/XlsxPanel/XlsxPanel'
import JsonPreview from './components/JsonPreview/JsonPreview'

const AUTOSAVE_MS = 15000

type OrtaSekme = 'tiff' | 'xlsx'

export default function App(): JSX.Element {
  const dictionary = useCaseStore((s) => s.dictionary)
  const doc = useCaseStore((s) => s.doc)
  const dirty = useCaseStore((s) => s.dirty)
  const hataMesaji = useCaseStore((s) => s.hataMesaji)
  const loadDictionary = useCaseStore((s) => s.loadDictionary)
  const saveCase = useCaseStore((s) => s.saveCase)
  const closeCase = useCaseStore((s) => s.closeCase)
  const attachTiff = useCaseStore((s) => s.attachTiff)
  const attachXlsx = useCaseStore((s) => s.attachXlsx)

  const [sekme, setSekme] = useState<OrtaSekme>('tiff')
  const [previewAcik, setPreviewAcik] = useState(false)
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty

  useEffect(() => {
    loadDictionary()
  }, [loadDictionary])

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent): void => {
      if (dirtyRef.current) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  useEffect(() => {
    if (!doc) return
    const id = window.setInterval(() => {
      if (dirtyRef.current) saveCase()
    }, AUTOSAVE_MS)
    return () => window.clearInterval(id)
  }, [doc, saveCase])

  if (!dictionary) {
    return <div className="yukleniyor">Alan sözlüğü yükleniyor…</div>
  }

  if (!doc) {
    return <CaseManager />
  }

  return (
    <div className="uygulama">
      <header className="ust-cubuk">
        <div className="ust-cubuk-baslik">
          <strong>{doc.vaka_kimligi}</strong>
          {dirty && <span className="kirli-rozet" title="Kaydedilmemiş değişiklikler var">●</span>}
        </div>
        <div className="ust-cubuk-eylemler">
          <button onClick={attachTiff}>TIFF Ekle</button>
          <button onClick={attachXlsx}>XLSX Ekle</button>
          <button onClick={() => saveCase()}>Kaydet</button>
          <button onClick={() => setPreviewAcik(true)}>JSON Önizleme / Dışa Aktar</button>
          <button
            onClick={() => {
              if (dirty && !window.confirm('Kaydedilmemiş değişiklikler var. Vakayı kapatmak istiyor musunuz?')) return
              closeCase()
            }}
          >
            Vakayı Kapat
          </button>
        </div>
      </header>

      {hataMesaji && <div className="hata-satiri">{hataMesaji}</div>}

      <div className="govde">
        <aside className="sol-panel">
          <Tree />
        </aside>

        <main className="orta-panel">
          <div className="sekme-cubugu">
            <button className={sekme === 'tiff' ? 'aktif' : ''} onClick={() => setSekme('tiff')}>
              TIFF Görüntüleyici
            </button>
            <button className={sekme === 'xlsx' ? 'aktif' : ''} onClick={() => setSekme('xlsx')}>
              XLSX Kaynak
            </button>
          </div>
          <div className="sekme-icerik">
            {sekme === 'tiff' ? <TiffViewer /> : <XlsxPanel />}
          </div>
        </main>

        <aside className="sag-panel">
          <FormPanel />
        </aside>
      </div>

      {previewAcik && <JsonPreview onClose={() => setPreviewAcik(false)} />}
    </div>
  )
}
