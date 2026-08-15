import type { FieldDef, FieldDictionary, VeriTipi } from '../dictionary/types'

const KAYNAK_ENUM = ['tiff', 'xlsx', 'varsayilan', 'manuel']
const DURUM_ENUM = ['belirtilmis', 'cizimde_belirtilmemis', 'bos_izinli', 'belirsiz']

/**
 * Basic (non-CAD, non-CityMax/TKGM) data-type check per the dictionary's "Veri tipi / değer
 * biçimi" column. `allowNull` reflects the dictionary's "Yoksa boş" flag: when a field may not
 * be empty, `null` is dropped from its value type so the schema itself enforces "allowed empty
 * values" for that specific field.
 */
function degerTipiSemasi(veriTipi: VeriTipi, allowNull: boolean): Record<string, unknown> {
  const withNull = (types: string[]): string[] => (allowNull ? [...types, 'null'] : types)

  switch (veriTipi) {
    case 'tamsayi':
      return { type: withNull(['integer']) }
    case 'evet_hayir':
      return { enum: allowNull ? ['Evet', 'Hayır', null] : ['Evet', 'Hayır'] }
    case 'tarih_ggaayyyy':
      return {
        type: withNull(['string']),
        ...(allowNull ? {} : {}),
        pattern: '^\\d{2}\\.\\d{2}\\.\\d{4}$'
      }
    case 'kat_kodu':
      return {
        type: withNull(['string']),
        pattern: '^[A-Za-zÇĞİÖŞÜçğıöşü]+[0-9]*$'
      }
    case 'olcu_degeri':
    case 'alan_degeri':
    case 'metin':
      return { type: withNull(['string']) }
    case 'bilinmeyen':
    default:
      return {}
  }
}

function alanHucreSemasi(field: FieldDef): Record<string, unknown> {
  return {
    type: 'object',
    description: `${field.alan} (${field.gereklilik}, ${field.kayitSeviyesiRaw})`,
    properties: {
      deger: degerTipiSemasi(field.veriTipi, field.bosIzinli),
      kaynak: { type: 'string', enum: KAYNAK_ENUM },
      durum: { type: 'string', enum: DURUM_ENUM },
      guven: { type: 'number', minimum: 0, maximum: 1 },
      kutu: { $ref: '#/$defs/kutu' }
    },
    required: ['deger', 'kaynak', 'durum'],
    additionalProperties: false
  }
}

function seviyeAlanlariSemasi(fields: FieldDef[]): {
  properties: Record<string, unknown>
  required: string[]
} {
  const properties: Record<string, unknown> = {}
  const required: string[] = []
  for (const field of fields) {
    properties[field.alan] = alanHucreSemasi(field)
    if (field.gereklilik === 'zorunlu') required.push(field.alan)
  }
  return { properties, required }
}

function varlikSemasi(
  fields: FieldDef[],
  yapisalOzellikler: Record<string, unknown>,
  yapisalZorunlu: string[]
): Record<string, unknown> {
  const { properties, required } = seviyeAlanlariSemasi(fields)
  return {
    type: 'object',
    properties: { ...yapisalOzellikler, ...properties },
    required: [...yapisalZorunlu, ...required],
    additionalProperties: false
  }
}

/** Builds the full JSON Schema (2020-12) for the exported case document, from the field dictionary. */
export function semaOlustur(dictionary: FieldDictionary): Record<string, unknown> {
  const pencereSemasi = varlikSemasi(
    dictionary.byLevel.pencere,
    { pencere_no: { type: 'integer', minimum: 1 } },
    ['pencere_no']
  )
  const kapiSemasi = varlikSemasi(dictionary.byLevel.kapi, { kapi_no: { type: 'integer', minimum: 1 } }, [
    'kapi_no'
  ])
  const balkonSemasi = varlikSemasi(
    dictionary.byLevel.balkon,
    { balkon_no: { type: 'integer', minimum: 1 } },
    ['balkon_no']
  )
  const odaSemasi = varlikSemasi(dictionary.byLevel.oda, { oda_no: { type: 'integer', minimum: 1 } }, [
    'oda_no'
  ])
  const ortakAlanSemasi = varlikSemasi(
    dictionary.byLevel.ortak_alan,
    {
      ortak_alan_no: { type: 'integer', minimum: 1 },
      pencereler: { type: 'array', items: pencereSemasi },
      kapilar: { type: 'array', items: kapiSemasi }
    },
    ['ortak_alan_no', 'pencereler', 'kapilar']
  )
  const bagimsizBolumSemasi = varlikSemasi(
    dictionary.byLevel.bagimsiz_bolum,
    {
      bagimsiz_bolum_no: { type: 'integer', minimum: 1 },
      odalar: { type: 'array', items: odaSemasi },
      pencereler: { type: 'array', items: pencereSemasi },
      kapilar: { type: 'array', items: kapiSemasi },
      balkonlar: { type: 'array', items: balkonSemasi }
    },
    ['bagimsiz_bolum_no', 'odalar', 'pencereler', 'kapilar', 'balkonlar']
  )
  const katSemasi = varlikSemasi(
    dictionary.byLevel.kat,
    {
      kat_no: { type: 'string', minLength: 1, pattern: '^[A-Za-zÇĞİÖŞÜçğıöşü]+[0-9]*$' },
      bagimsiz_bolumler: { type: 'array', items: bagimsizBolumSemasi },
      ortak_alanlar: { type: 'array', items: ortakAlanSemasi }
    },
    ['kat_no', 'bagimsiz_bolumler', 'ortak_alanlar']
  )
  const { properties: binaProperties, required: binaRequired } = seviyeAlanlariSemasi(
    dictionary.byLevel.bina
  )

  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://geomap.local/schema/vaka.schema.json',
    title: 'GeoMap Bina Etiket Belgesi',
    type: 'object',
    $defs: {
      kutu: {
        type: 'object',
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
          genislik: { type: 'number' },
          yukseklik: { type: 'number' }
        },
        required: ['x', 'y', 'genislik', 'yukseklik'],
        additionalProperties: false
      }
    },
    properties: {
      surum: { type: 'string', const: '1.0' },
      vaka_kimligi: { type: 'string', minLength: 1, pattern: '^\\S+$' },
      kaynaklar: {
        type: 'object',
        properties: {
          tiff_dosya_adi: { type: ['string', 'null'] },
          xlsx_dosya_adi: { type: ['string', 'null'] }
        },
        required: ['tiff_dosya_adi', 'xlsx_dosya_adi'],
        additionalProperties: false
      },
      bina: {
        type: 'object',
        properties: binaProperties,
        required: binaRequired,
        additionalProperties: false
      },
      katlar: { type: 'array', items: katSemasi }
    },
    required: ['surum', 'vaka_kimligi', 'kaynaklar', 'bina', 'katlar'],
    additionalProperties: false
  }
}
