import { useState } from 'react'
import { useCaseStore, type SelectionPath } from '../../state/caseStore'
import type { BagimsizBolum, OrtakAlan } from '@shared/model/types'

function ayniYol(a: SelectionPath, b: SelectionPath): boolean {
  if (a.length !== b.length) return false
  return a.every((step, i) => step.k === b[i].k && step.i === b[i].i)
}

function Dugum(props: {
  etiket: string
  yol: SelectionPath
  onEkle?: { etiket: string; onClick: () => void }[]
  onSil?: () => void
  children?: React.ReactNode
}): JSX.Element {
  const [acik, setAcik] = useState(true)
  const selection = useCaseStore((s) => s.selection)
  const select = useCaseStore((s) => s.select)
  const secili = ayniYol(selection, props.yol)
  const genisletilebilir = Boolean(props.children)

  return (
    <div className="agac-dugumu">
      <div className={`agac-satiri${secili ? ' secili' : ''}`}>
        {genisletilebilir && (
          <button className="agac-daraltma" onClick={() => setAcik((v) => !v)} aria-label="genişlet/daralt">
            {acik ? '▾' : '▸'}
          </button>
        )}
        <button className="agac-etiket" onClick={() => select(props.yol)}>
          {props.etiket}
        </button>
        {props.onSil && (
          <button className="agac-sil" title="Sil" onClick={props.onSil}>
            ✕
          </button>
        )}
      </div>
      {acik && props.children && <div className="agac-alt">{props.children}</div>}
      {acik && props.onEkle && (
        <div className="agac-ekle-satiri">
          {props.onEkle.map((btn) => (
            <button key={btn.etiket} className="agac-ekle" onClick={btn.onClick}>
              + {btn.etiket}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function BolumDugumleri(props: {
  katIdx: number
  bolumIdx: number
  bolum: BagimsizBolum
}): JSX.Element {
  const store = useCaseStore()
  const { katIdx, bolumIdx, bolum } = props
  const temelYol: SelectionPath = [{ k: 'kat', i: katIdx }, { k: 'bolum', i: bolumIdx }]

  return (
    <Dugum
      etiket={`Bağımsız Bölüm ${bolum.bagimsiz_bolum_no}`}
      yol={temelYol}
      onSil={() => store.removeBagimsizBolum(katIdx, bolumIdx)}
      onEkle={[
        { etiket: 'Oda', onClick: () => store.addOda(katIdx, bolumIdx) },
        { etiket: 'Pencere', onClick: () => store.addPencere(katIdx, { k: 'bolum', i: bolumIdx }) },
        { etiket: 'Kapı', onClick: () => store.addKapi(katIdx, { k: 'bolum', i: bolumIdx }) },
        { etiket: 'Balkon', onClick: () => store.addBalkon(katIdx, bolumIdx) }
      ]}
    >
      {bolum.odalar.map((oda, i) => (
        <Dugum
          key={i}
          etiket={`Oda ${oda.oda_no}`}
          yol={[...temelYol, { k: 'oda', i }]}
          onSil={() => store.removeOda(katIdx, bolumIdx, i)}
        />
      ))}
      {bolum.pencereler.map((p, i) => (
        <Dugum
          key={i}
          etiket={`Pencere ${p.pencere_no}`}
          yol={[...temelYol, { k: 'pencere', i }]}
          onSil={() => store.removePencere(katIdx, { k: 'bolum', i: bolumIdx }, i)}
        />
      ))}
      {bolum.kapilar.map((k, i) => (
        <Dugum
          key={i}
          etiket={`Kapı ${k.kapi_no}`}
          yol={[...temelYol, { k: 'kapi', i }]}
          onSil={() => store.removeKapi(katIdx, { k: 'bolum', i: bolumIdx }, i)}
        />
      ))}
      {bolum.balkonlar.map((b, i) => (
        <Dugum
          key={i}
          etiket={`Balkon ${b.balkon_no}`}
          yol={[...temelYol, { k: 'balkon', i }]}
          onSil={() => store.removeBalkon(katIdx, bolumIdx, i)}
        />
      ))}
    </Dugum>
  )
}

function OrtakAlanDugumu(props: { katIdx: number; alanIdx: number; alan: OrtakAlan }): JSX.Element {
  const store = useCaseStore()
  const { katIdx, alanIdx, alan } = props
  const temelYol: SelectionPath = [{ k: 'kat', i: katIdx }, { k: 'ortak_alan', i: alanIdx }]

  return (
    <Dugum
      etiket={`Ortak Alan ${alan.ortak_alan_no}`}
      yol={temelYol}
      onSil={() => store.removeOrtakAlan(katIdx, alanIdx)}
      onEkle={[
        { etiket: 'Pencere', onClick: () => store.addPencere(katIdx, { k: 'ortak_alan', i: alanIdx }) },
        { etiket: 'Kapı', onClick: () => store.addKapi(katIdx, { k: 'ortak_alan', i: alanIdx }) }
      ]}
    >
      {alan.pencereler.map((p, i) => (
        <Dugum
          key={i}
          etiket={`Pencere ${p.pencere_no}`}
          yol={[...temelYol, { k: 'pencere', i }]}
          onSil={() => store.removePencere(katIdx, { k: 'ortak_alan', i: alanIdx }, i)}
        />
      ))}
      {alan.kapilar.map((k, i) => (
        <Dugum
          key={i}
          etiket={`Kapı ${k.kapi_no}`}
          yol={[...temelYol, { k: 'kapi', i }]}
          onSil={() => store.removeKapi(katIdx, { k: 'ortak_alan', i: alanIdx }, i)}
        />
      ))}
    </Dugum>
  )
}

export default function Tree(): JSX.Element {
  const doc = useCaseStore((s) => s.doc)
  const addKat = useCaseStore((s) => s.addKat)
  const removeKat = useCaseStore((s) => s.removeKat)
  const addBagimsizBolum = useCaseStore((s) => s.addBagimsizBolum)
  const addOrtakAlan = useCaseStore((s) => s.addOrtakAlan)

  if (!doc) return <div />

  return (
    <div className="agac">
      <Dugum etiket="Bina" yol={[]}>
        {doc.katlar.map((kat, katIdx) => (
          <Dugum
            key={katIdx}
            etiket={`Kat ${kat.kat_no}`}
            yol={[{ k: 'kat', i: katIdx }]}
            onSil={() => removeKat(katIdx)}
            onEkle={[
              { etiket: 'Bağımsız Bölüm', onClick: () => addBagimsizBolum(katIdx) },
              { etiket: 'Ortak Alan', onClick: () => addOrtakAlan(katIdx) }
            ]}
          >
            {kat.bagimsiz_bolumler.map((bolum, bolumIdx) => (
              <BolumDugumleri key={bolumIdx} katIdx={katIdx} bolumIdx={bolumIdx} bolum={bolum} />
            ))}
            {kat.ortak_alanlar.map((alan, alanIdx) => (
              <OrtakAlanDugumu key={alanIdx} katIdx={katIdx} alanIdx={alanIdx} alan={alan} />
            ))}
          </Dugum>
        ))}
      </Dugum>
      <div className="agac-yeni-kat">
        <input
          type="text"
          placeholder="Kat kodu (B, B1, Z, K1…)"
          onKeyDown={(e) => {
            const input = e.currentTarget
            if (e.key === 'Enter' && input.value.trim()) {
              addKat(input.value.trim())
              input.value = ''
            }
          }}
        />
        <span className="ipucu">Enter'a basarak kat ekleyin</span>
      </div>
    </div>
  )
}
