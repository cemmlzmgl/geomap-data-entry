import { useCaseStore } from '../../state/caseStore'

export default function XlsxPanel(): JSX.Element {
  const doc = useCaseStore((s) => s.doc)
  const xlsxTable = useCaseStore((s) => s.xlsxTable)
  const attachXlsx = useCaseStore((s) => s.attachXlsx)

  if (!doc?._workspace.xlsxPath) {
    return (
      <div className="bos-durum">
        <p>Bu vaka için henüz bir XLSX dosyası eklenmedi.</p>
        <button onClick={attachXlsx}>XLSX Ekle</button>
      </div>
    )
  }

  if (!xlsxTable) {
    return <div className="bos-durum">XLSX yükleniyor…</div>
  }

  return (
    <div className="xlsx-panel">
      <div className="xlsx-baslik">
        <span>{doc.kaynaklar.xlsx_dosya_adi}</span> — sayfa: <span>{xlsxTable.sayfaAdi}</span>
      </div>
      <div className="xlsx-tablo-sarici">
        <table className="xlsx-tablo">
          <thead>
            <tr>
              {xlsxTable.basliklar.map((b, i) => (
                <th key={i}>{b}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {xlsxTable.satirlar.map((row, i) => (
              <tr key={i}>
                {row.map((hucre, j) => (
                  <td key={j}>{hucre === null ? '' : String(hucre)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
