import { useEffect, useState } from 'react'
import { useCaseStore } from '../../state/caseStore'

export default function CaseManager(): JSX.Element {
  const caseList = useCaseStore((s) => s.caseList)
  const workspaceRoot = useCaseStore((s) => s.workspaceRoot)
  const hataMesaji = useCaseStore((s) => s.hataMesaji)
  const refreshCaseList = useCaseStore((s) => s.refreshCaseList)
  const newCase = useCaseStore((s) => s.newCase)
  const openCase = useCaseStore((s) => s.openCase)
  const openDemoCase = useCaseStore((s) => s.openDemoCase)
  const pickWorkspaceRoot = useCaseStore((s) => s.pickWorkspaceRoot)

  const [yeniKimlik, setYeniKimlik] = useState('')

  useEffect(() => {
    refreshCaseList()
  }, [refreshCaseList])

  return (
    <div className="vaka-yoneticisi">
      <h1>GeoMap Veri Girişi</h1>
      <p className="aciklama">
        Bir bina için TIFF çizim ve XLSX kaynağından yapılandırılmış etiket verisi girin. Tüm veriler yalnızca
        yerel bilgisayarınızda saklanır.
      </p>

      <section className="calisma-klasoru">
        <span>Çalışma klasörü: {workspaceRoot || '(yükleniyor…)'}</span>
        <button onClick={pickWorkspaceRoot}>Klasörü Değiştir</button>
      </section>

      <section className="yeni-vaka">
        <h2>Yeni Vaka</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!yeniKimlik.trim()) return
            newCase(yeniKimlik.trim()).then(() => refreshCaseList())
            setYeniKimlik('')
          }}
        >
          <input
            value={yeniKimlik}
            onChange={(e) => setYeniKimlik(e.target.value)}
            placeholder="örn. VAKA_01"
          />
          <button type="submit">Oluştur</button>
        </form>
        {hataMesaji && <div className="hata-satiri">{hataMesaji}</div>}
      </section>

      <section className="vaka-listesi">
        <h2>Mevcut Vakalar</h2>
        {caseList.length === 0 && <p className="aciklama">Henüz vaka yok.</p>}
        <ul>
          {caseList.map((v) => (
            <li key={v.vakaKimligi}>
              <button className="vaka-satiri" onClick={() => openCase(v.vakaKimligi)}>
                <strong>{v.vakaKimligi}</strong>
                <span>{v.guncellenmeTarihi ? new Date(v.guncellenmeTarihi).toLocaleString('tr-TR') : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="demo-vaka">
        <button onClick={openDemoCase}>Örnek Demo Vakasını Aç</button>
      </section>
    </div>
  )
}
