import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeDictionary } from '../shared/dictionary/normalize'
import { readDictionaryRows } from '../shared/dictionary/xlsxRowsNode'

const DICT_PATH = resolve(__dirname, '../resources/dictionary/Cikarilacak_Data_guncel.xlsx')

describe('field dictionary parsing', () => {
  it('parses every row of the real bundled workbook with no unrecognized levels', async () => {
    const rows = await readDictionaryRows(DICT_PATH)
    const dict = normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })

    expect(dict.fields.length).toBe(41)
    expect(dict.uyariniz).toEqual([])
  })

  it('excludes the cikarim_kaydi meta row from every level group', async () => {
    const rows = await readDictionaryRows(DICT_PATH)
    const dict = normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })

    const allLevelFields = Object.values(dict.byLevel).flat()
    expect(allLevelFields.find((f) => f.alan === 'Cizimde_Belirtilmemis_Mi')).toBeUndefined()
    expect(dict.fields.find((f) => f.alan === 'Cizimde_Belirtilmemis_Mi')).toBeDefined()
  })

  it('assigns known fields to the correct hierarchy level', async () => {
    const rows = await readDictionaryRows(DICT_PATH)
    const dict = normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })

    expect(dict.byLevel.bina.map((f) => f.alan)).toContain('Ada_No_Tiff')
    expect(dict.byLevel.kat.map((f) => f.alan)).toContain('Kat_Taban_Kotu_Tiff')
    expect(dict.byLevel.bagimsiz_bolum.map((f) => f.alan)).toContain('Bagimsiz_Bolum_No_Tiff')
    expect(dict.byLevel.oda.map((f) => f.alan)).toEqual(
      expect.arrayContaining(['Oda_Adi_Tiff', 'Oda_Alani_Tiff'])
    )
    expect(dict.byLevel.pencere.map((f) => f.alan)).toEqual(
      expect.arrayContaining(['Pencere_Tipi_Tiff', 'Pencere_Yuksekligi_Tiff'])
    )
    expect(dict.byLevel.kapi.map((f) => f.alan)).toEqual(
      expect.arrayContaining(['Kapi_Genisligi_Tiff', 'Kapi_Yuksekligi_Tiff'])
    )
    expect(dict.byLevel.balkon.map((f) => f.alan)).toEqual(
      expect.arrayContaining(['Balkon_M2_Tiff', 'Balkon_Yuksekligi_Tiff'])
    )
  })

  it('reads required/conditional/defaultable status and default values correctly', async () => {
    const rows = await readDictionaryRows(DICT_PATH)
    const dict = normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })

    const adaNo = dict.fields.find((f) => f.alan === 'Ada_No_Tiff')!
    expect(adaNo.gereklilik).toBe('zorunlu')
    expect(adaNo.bosIzinli).toBe(false)
    expect(adaNo.varsayilan).toBeNull()

    const kapiYuksekligi = dict.fields.find((f) => f.alan === 'Kapi_Yuksekligi_Tiff')!
    expect(kapiYuksekligi.gereklilik).toBe('varsayilan_uygulanabilir')
    expect(kapiYuksekligi.varsayilan).toBe('210 cm')

    const pencereTipi = dict.fields.find((f) => f.alan === 'Pencere_Tipi_Tiff')!
    expect(pencereTipi.gereklilik).toBe('kosullu')
    expect(pencereTipi.bosIzinli).toBe(true)
  })

  it('unrecognized level labels are reported as warnings, not crashes', () => {
    const dict = normalizeDictionary(
      [
        {
          alan: 'Deneme_Alani',
          gereklilik: 'Zorunlu',
          veriTipi: 'Metin',
          varsayilan: null,
          bosIzinli: null,
          kayitSeviyesi: 'Bilinmeyen Seviye'
        }
      ],
      { sourcePath: 'test', loadedAt: 'test' }
    )
    expect(dict.uyariniz).toEqual(['Bilinmeyen Seviye'])
    expect(dict.fields).toEqual([])
  })
})
