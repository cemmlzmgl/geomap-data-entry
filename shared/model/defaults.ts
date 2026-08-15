import type { FieldDef } from '../dictionary/types'
import type { DegerHucresi } from './types'

/**
 * Builds the value cell for "varsayılanı kullan" (use dictionary default).
 * Only ever called from an explicit operator action — defaults are never applied automatically.
 */
export function varsayilaniUygula(field: FieldDef): DegerHucresi {
  if (field.varsayilan === null) {
    throw new Error(`${field.alan} alanı için sözlükte tanımlı bir varsayılan değer yok`)
  }
  return { deger: field.varsayilan, kaynak: 'varsayilan', durum: 'cizimde_belirtilmemis' }
}
