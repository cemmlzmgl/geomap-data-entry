import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeDictionary } from '../shared/dictionary/normalize'
import { readDictionaryRows } from '../shared/dictionary/xlsxRowsNode'
import { semaOlustur } from '../shared/schema/buildSchema'
import { dogrulayiciOlustur } from '../shared/schema/validate'

const DICT_PATH = resolve(__dirname, '../resources/dictionary/Cikarilacak_Data_guncel.xlsx')
const DEMO_PATH = resolve(__dirname, '../resources/demo/VAKA_DEMO.json')
const CHECKED_IN_SCHEMA_PATH = resolve(__dirname, '../schema/vaka.schema.json')

async function buildFreshSchema() {
  const rows = await readDictionaryRows(DICT_PATH)
  const dict = normalizeDictionary(rows, { sourcePath: DICT_PATH, loadedAt: 'test' })
  return semaOlustur(dict)
}

describe('generated JSON Schema', () => {
  it('matches the checked-in schema/vaka.schema.json (run `npm run generate-schema` if this fails)', async () => {
    const fresh = await buildFreshSchema()
    const checkedIn = JSON.parse(readFileSync(CHECKED_IN_SCHEMA_PATH, 'utf-8'))
    expect(fresh).toEqual(checkedIn)
  })

  it('validates the synthetic demo document as fully valid', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))

    const sonuc = dogrula(demo)
    expect(sonuc.hatalar).toEqual([])
    expect(sonuc.gecerli).toBe(true)
  })

  it('fails when a required (zorunlu) field is missing', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))
    delete demo.bina.Ada_No_Tiff

    const sonuc = dogrula(demo)
    expect(sonuc.gecerli).toBe(false)
    expect(sonuc.hatalar.some((h) => h.mesaj.includes('Ada_No_Tiff'))).toBe(true)
  })

  it('rejects a null deger for a field where empty is not allowed', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))
    // Oda_Alani_Tiff is zorunlu with "Yoksa boş" not set -> empty not allowed
    demo.katlar[0].bagimsiz_bolumler[0].odalar[0].Oda_Alani_Tiff.deger = null

    const sonuc = dogrula(demo)
    expect(sonuc.gecerli).toBe(false)
  })

  it('accepts a null deger for a field where the dictionary allows empty', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))
    // Bagimsiz_Bolum_Brut_Alan_Tiff is zorunlu but "Yoksa boş" = Evet
    demo.katlar[0].bagimsiz_bolumler[0].Bagimsiz_Bolum_Brut_Alan_Tiff = {
      deger: null,
      kaynak: 'tiff',
      durum: 'bos_izinli'
    }

    const sonuc = dogrula(demo)
    expect(sonuc.gecerli).toBe(true)
  })

  it('rejects an unknown durum value (basic structural check)', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))
    demo.bina.Ada_No_Tiff.durum = 'gecersiz_durum'

    const sonuc = dogrula(demo)
    expect(sonuc.gecerli).toBe(false)
  })

  it('rejects a non-integer deger for a tamsayı field', async () => {
    const schema = await buildFreshSchema()
    const dogrula = dogrulayiciOlustur(schema)
    const demo = JSON.parse(readFileSync(DEMO_PATH, 'utf-8'))
    demo.bina.Ada_No_Tiff.deger = 'yüz yirmi iki'

    const sonuc = dogrula(demo)
    expect(sonuc.gecerli).toBe(false)
  })
})
