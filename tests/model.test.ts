import { describe, expect, it } from 'vitest'
import {
  disaAktarBelgesi,
  iceAktarBelgesi,
  yeniBagimsizBolum,
  yeniKapi,
  yeniKat,
  yeniOda,
  yeniPencere,
  yeniVaka
} from '../shared/model/emptyFactory'
import { alanAyarla, alanGetir } from '../shared/model/fieldAccess'

describe('stable local numbering', () => {
  it('assigns sequential numbers starting at 1', () => {
    const odalar = [yeniOda([])]
    odalar.push(yeniOda(odalar))
    odalar.push(yeniOda(odalar))
    expect(odalar.map((o) => o.oda_no)).toEqual([1, 2, 3])
  })

  it('does not reuse a number after the entity holding it is removed', () => {
    let odalar = [yeniOda([])]
    odalar.push(yeniOda(odalar)) // [1, 2]
    odalar.push(yeniOda(odalar)) // [1, 2, 3]

    // remove oda_no 2 (simulating operator deletion)
    odalar = odalar.filter((o) => o.oda_no !== 2)
    expect(odalar.map((o) => o.oda_no)).toEqual([1, 3])

    // adding another must not reuse 2
    odalar.push(yeniOda(odalar))
    expect(odalar.map((o) => o.oda_no)).toEqual([1, 3, 4])
  })

  it('applies independently per parent for nested entities (pencereler under a bağımsız bölüm)', () => {
    const bolumler = [yeniBagimsizBolum([])]
    const bolum = bolumler[0]
    bolum.pencereler.push(yeniPencere(bolum.pencereler))
    bolum.pencereler.push(yeniPencere(bolum.pencereler))
    bolum.kapilar.push(yeniKapi(bolum.kapilar))

    expect(bolum.pencereler.map((p) => p.pencere_no)).toEqual([1, 2])
    expect(bolum.kapilar.map((k) => k.kapi_no)).toEqual([1])
  })
})

describe('field access helpers', () => {
  it('reads and writes dynamic dictionary fields alongside structural keys', () => {
    const oda = yeniOda([])
    expect(alanGetir(oda, 'Oda_Adi_Tiff')).toBeUndefined()

    alanAyarla(oda, 'Oda_Adi_Tiff', { deger: 'Salon', kaynak: 'tiff', durum: 'belirtilmis' })
    expect(alanGetir(oda, 'Oda_Adi_Tiff')).toEqual({ deger: 'Salon', kaynak: 'tiff', durum: 'belirtilmis' })
    // structural key untouched
    expect(oda.oda_no).toBe(1)
  })
})

describe('export / import round trip', () => {
  it('is lossless for the schema-visible content, stripping only _workspace', () => {
    const doc = yeniVaka('VAKA_TEST')
    doc._workspace.tiffPath = '/tmp/plan.tif'
    alanAyarla(doc.bina, 'Ada_No_Tiff', { deger: 122, kaynak: 'tiff', durum: 'belirtilmis' })

    const kat = yeniKat('B1')
    const bolum = yeniBagimsizBolum([])
    const oda = yeniOda([])
    alanAyarla(oda, 'Oda_Adi_Tiff', { deger: 'Salon', kaynak: 'tiff', durum: 'belirtilmis' })
    bolum.odalar.push(oda)
    kat.bagimsiz_bolumler.push(bolum)
    doc.katlar.push(kat)

    const exported = disaAktarBelgesi(doc)
    expect(exported).not.toHaveProperty('_workspace')
    expect(exported.katlar[0].bagimsiz_bolumler[0].odalar[0]).toMatchObject({
      oda_no: 1,
      Oda_Adi_Tiff: { deger: 'Salon', kaynak: 'tiff', durum: 'belirtilmis' }
    })

    const reimported = iceAktarBelgesi(exported, { tiffPath: '/tmp/plan.tif' })
    expect(disaAktarBelgesi(reimported)).toEqual(exported)
    expect(reimported._workspace.tiffPath).toBe('/tmp/plan.tif')
  })
})
