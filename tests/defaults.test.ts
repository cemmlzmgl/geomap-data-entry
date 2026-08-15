import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeDictionary } from '../shared/dictionary/normalize'
import { readDictionaryRows } from '../shared/dictionary/xlsxRowsNode'
import { varsayilaniUygula } from '../shared/model/defaults'
import { yeniPencere } from '../shared/model/emptyFactory'
import { alanAyarla, alanGetir } from '../shared/model/fieldAccess'

const DICT_PATH = resolve(__dirname, '../resources/dictionary/Cikarilacak_Data_guncel.xlsx')

async function loadDictionary() {
  const rows = await readDictionaryRows(DICT_PATH)
  return normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })
}

describe('defaultable fields are never applied automatically', () => {
  it('leaves a freshly created entity with no value for a defaultable field', () => {
    const pencere = yeniPencere([])
    expect(alanGetir(pencere, 'Pencere_Yuksekligi_Tiff')).toBeUndefined()
  })

  it('only sets a default value when the operator explicitly applies it', async () => {
    const dict = await loadDictionary()
    const field = dict.byLevel.pencere.find((f) => f.alan === 'Pencere_Yuksekligi_Tiff')!
    expect(field.gereklilik).toBe('varsayilan_uygulanabilir')

    const pencere = yeniPencere([])
    expect(alanGetir(pencere, field.alan)).toBeUndefined()

    alanAyarla(pencere, field.alan, varsayilaniUygula(field))

    expect(alanGetir(pencere, field.alan)).toEqual({
      deger: '130 cm',
      kaynak: 'varsayilan',
      durum: 'cizimde_belirtilmemis'
    })
  })

  it('throws if asked to apply a default for a field with no dictionary default', async () => {
    const dict = await loadDictionary()
    const field = dict.byLevel.bina.find((f) => f.alan === 'Ada_No_Tiff')!
    expect(field.varsayilan).toBeNull()
    expect(() => varsayilaniUygula(field)).toThrow()
  })
})
