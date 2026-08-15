import type { FieldDef } from '@shared/dictionary/types'
import { alanEtiketiOlustur, GEREKLILIK_ETIKETLERI, SEVIYE_ETIKETLERI } from '@shared/dictionary/labels'
import type { DegerHucresi, Durum, Kaynak } from '@shared/model/types'
import { varsayilaniUygula } from '@shared/model/defaults'
import { alanGetir } from '@shared/model/fieldAccess'
import { resolveNode, useCaseStore } from '../../state/caseStore'

const KAYNAK_SECENEKLERI: { deger: Kaynak; etiket: string }[] = [
  { deger: 'tiff', etiket: 'TIFF' },
  { deger: 'xlsx', etiket: 'XLSX' },
  { deger: 'varsayilan', etiket: 'Varsayılan' },
  { deger: 'manuel', etiket: 'Manuel' }
]

const DURUM_SECENEKLERI: { deger: Durum; etiket: string }[] = [
  { deger: 'belirtilmis', etiket: 'Belirtilmiş' },
  { deger: 'cizimde_belirtilmemis', etiket: 'Çizimde belirtilmemiş' },
  { deger: 'bos_izinli', etiket: 'Boş (izinli)' },
  { deger: 'belirsiz', etiket: 'Belirsiz' }
]

function DegerGirisi(props: {
  field: FieldDef
  cell: DegerHucresi | undefined
  onChange: (deger: DegerHucresi['deger']) => void
}): JSX.Element {
  const { field, cell, onChange } = props
  const deger = cell?.deger ?? ''

  if (field.veriTipi === 'tamsayi') {
    return (
      <input
        type="number"
        value={typeof deger === 'number' ? deger : ''}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
    )
  }
  if (field.veriTipi === 'evet_hayir') {
    return (
      <select value={typeof deger === 'string' ? deger : ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">(seçilmedi)</option>
        <option value="Evet">Evet</option>
        <option value="Hayır">Hayır</option>
      </select>
    )
  }
  return (
    <input
      type="text"
      value={typeof deger === 'string' || typeof deger === 'number' ? String(deger) : ''}
      onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
    />
  )
}

function AlanSatiri(props: { field: FieldDef; entity: Record<string, unknown> }): JSX.Element {
  const { field, entity } = props
  const setField = useCaseStore((s) => s.setField)
  const clearField = useCaseStore((s) => s.clearField)
  const cell = alanGetir(entity, field.alan)
  const { etiket, kaynakIpucu } = alanEtiketiOlustur(field.alan)

  function guncelle(kismi: Partial<DegerHucresi>): void {
    const yeni: DegerHucresi = {
      deger: cell?.deger ?? null,
      kaynak: cell?.kaynak ?? 'manuel',
      durum: cell?.durum ?? 'belirsiz',
      ...kismi
    }
    setField(field.alan, yeni)
  }

  return (
    <div className="alan-satiri">
      <div className="alan-baslik">
        <span className="alan-etiket">
          {etiket}
          {kaynakIpucu && <span className="alan-kaynak-ipucu"> ({kaynakIpucu})</span>}
        </span>
        <span className={`rozet rozet-${field.gereklilik}`}>{GEREKLILIK_ETIKETLERI[field.gereklilik]}</span>
        <span className="rozet rozet-tip" title={field.veriTipiRaw}>
          {field.veriTipiRaw}
        </span>
        {field.varsayilan !== null && <span className="varsayilan-ipucu">Varsayılan: {field.varsayilan}</span>}
        {!field.bosIzinli && <span className="bos-degil-ipucu">boş bırakılamaz</span>}
      </div>
      <div className="alan-girisleri">
        <DegerGirisi field={field} cell={cell} onChange={(deger) => guncelle({ deger, durum: 'belirtilmis' })} />
        <select
          value={cell?.kaynak ?? ''}
          onChange={(e) => guncelle({ kaynak: (e.target.value || null) as Kaynak | null })}
        >
          <option value="">(kaynak seç)</option>
          {KAYNAK_SECENEKLERI.map((k) => (
            <option key={k.deger} value={k.deger}>
              {k.etiket}
            </option>
          ))}
        </select>
        <select value={cell?.durum ?? 'belirsiz'} onChange={(e) => guncelle({ durum: e.target.value as Durum })}>
          {DURUM_SECENEKLERI.map((d) => (
            <option key={d.deger} value={d.deger}>
              {d.etiket}
            </option>
          ))}
        </select>
        {field.varsayilan !== null && (
          <button onClick={() => setField(field.alan, varsayilaniUygula(field))}>Varsayılanı Kullan</button>
        )}
        {cell && (
          <button className="alan-temizle" onClick={() => clearField(field.alan)}>
            Temizle
          </button>
        )}
      </div>
    </div>
  )
}

export default function FormPanel(): JSX.Element {
  const doc = useCaseStore((s) => s.doc)
  const dictionary = useCaseStore((s) => s.dictionary)
  const selection = useCaseStore((s) => s.selection)
  const renameKat = useCaseStore((s) => s.renameKat)

  if (!doc || !dictionary) return <div />

  const resolved = resolveNode(doc, selection)
  if (!resolved) return <div className="form-panel">Bir öğe seçin</div>

  const { entity, level } = resolved
  const fields = dictionary.byLevel[level]

  return (
    <div className="form-panel">
      <h2>{SEVIYE_ETIKETLERI[level]}</h2>

      {level === 'kat' && selection.length === 1 && selection[0].k === 'kat' && (
        <div className="kat-kodu-duzenle">
          <label>Kat kodu:</label>
          <input
            type="text"
            defaultValue={String(entity.kat_no ?? '')}
            onBlur={(e) => renameKat(selection[0].i!, e.target.value)}
          />
        </div>
      )}

      {fields.length === 0 && <p className="aciklama">Bu seviyede tanımlı alan yok.</p>}

      {fields.map((field) => (
        <AlanSatiri key={field.alan} field={field} entity={entity} />
      ))}
    </div>
  )
}
