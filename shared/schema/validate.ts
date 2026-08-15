import Ajv2020, { type ErrorObject } from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

export interface DogrulamaHatasi {
  yol: string
  mesaj: string
}

export interface DogrulamaSonucu {
  gecerli: boolean
  hatalar: DogrulamaHatasi[]
}

function yolBicimlendir(instancePath: string): string {
  if (!instancePath) return '(belge kökü)'
  return instancePath
    .split('/')
    .filter(Boolean)
    .map((parca) => (/^\d+$/.test(parca) ? `[${parca}]` : ` > ${parca}`))
    .join('')
    .replace(/^ > /, '')
}

function hataBicimlendir(err: ErrorObject): DogrulamaHatasi {
  const yol = yolBicimlendir(err.instancePath)
  let mesaj = err.message ?? 'geçersiz değer'
  if (err.keyword === 'required') {
    mesaj = `zorunlu alan eksik: ${(err.params as { missingProperty?: string }).missingProperty}`
  } else if (err.keyword === 'enum') {
    mesaj = `izin verilmeyen değer, beklenen: ${((err.params as { allowedValues?: unknown[] }).allowedValues ?? []).join(', ')}`
  } else if (err.keyword === 'pattern') {
    mesaj = `beklenen biçime uymuyor (${(err.params as { pattern?: string }).pattern})`
  } else if (err.keyword === 'type') {
    mesaj = `beklenen veri tipi: ${(err.params as { type?: string }).type}`
  }
  return { yol, mesaj }
}

/** Compiles the generated JSON Schema once and validates export documents against it. */
export function dogrulayiciOlustur(schema: object): (doc: unknown) => DogrulamaSonucu {
  const ajv = new Ajv2020({ allErrors: true, strict: false })
  addFormats(ajv)
  const validateFn = ajv.compile(schema)

  return (doc: unknown): DogrulamaSonucu => {
    const gecerli = validateFn(doc) as boolean
    const hatalar = (validateFn.errors ?? []).map(hataBicimlendir)
    return { gecerli, hatalar }
  }
}
