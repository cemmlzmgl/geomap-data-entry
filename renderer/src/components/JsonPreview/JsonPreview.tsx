import { useEffect, useState } from 'react'
import { disaAktarBelgesi } from '@shared/model/emptyFactory'
import { useCaseStore } from '../../state/caseStore'

export default function JsonPreview(props: { onClose: () => void }): JSX.Element {
  const doc = useCaseStore((s) => s.doc)
  const validation = useCaseStore((s) => s.validation)
  const runValidation = useCaseStore((s) => s.runValidation)
  const exportJson = useCaseStore((s) => s.exportJson)
  const [disaAktarSonucu, setDisaAktarSonucu] = useState<string | null>(null)

  useEffect(() => {
    runValidation()
  }, [runValidation])

  if (!doc) return <div />

  const jsonMetni = JSON.stringify(disaAktarBelgesi(doc), null, 2)

  return (
    <div className="modal-katman">
      <div className="modal-kutu">
        <div className="modal-baslik">
          <h2>JSON Önizleme</h2>
          <button onClick={props.onClose}>Kapat</button>
        </div>

        {validation && !validation.gecerli && (
          <div className="dogrulama-hatalari">
            <strong>{validation.hatalar.length} doğrulama hatası bulundu:</strong>
            <ul>
              {validation.hatalar.map((h, i) => (
                <li key={i}>
                  <code>{h.yol}</code>: {h.mesaj}
                </li>
              ))}
            </ul>
          </div>
        )}
        {validation && validation.gecerli && <div className="dogrulama-basarili">Belge dışa aktarıma hazır.</div>}

        <pre className="json-onizleme">{jsonMetni}</pre>

        <div className="modal-eylemler">
          <button
            onClick={async () => {
              const sonuc = await exportJson()
              if (!sonuc) return
              if (sonuc.iptal) return
              setDisaAktarSonucu(
                sonuc.basarili ? `Dışa aktarıldı: ${sonuc.dosyaYolu}` : `${sonuc.hatalar.length} hata nedeniyle dışa aktarılamadı`
              )
            }}
          >
            Dışa Aktar
          </button>
          {disaAktarSonucu && <span className="disa-aktar-sonuc">{disaAktarSonucu}</span>}
        </div>
      </div>
    </div>
  )
}
