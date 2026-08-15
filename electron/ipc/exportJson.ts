import { writeFileSync } from 'node:fs'
import { disaAktarBelgesi } from '@shared/model/emptyFactory'
import type { VakaCalismaBelgesi, VakaExport } from '@shared/model/types'
import { semaOlustur } from '@shared/schema/buildSchema'
import { dogrulayiciOlustur, type DogrulamaSonucu } from '@shared/schema/validate'
import type { DisaAktarSonucu } from '@shared/ipc/types'
import { getCachedDictionary, loadDictionary } from './dictionary'

let validatorFor: string | null = null
let validator: ((doc: unknown) => DogrulamaSonucu) | null = null

async function getValidator(): Promise<(doc: unknown) => DogrulamaSonucu> {
  const dict = getCachedDictionary() ?? (await loadDictionary())
  if (validator === null || validatorFor !== dict.loadedAt) {
    validator = dogrulayiciOlustur(semaOlustur(dict))
    validatorFor = dict.loadedAt
  }
  return validator
}

export async function validateForExport(doc: VakaCalismaBelgesi): Promise<DogrulamaSonucu> {
  const dogrula = await getValidator()
  const exportDoc: VakaExport = disaAktarBelgesi(doc)
  return dogrula(exportDoc)
}

/** Validates then writes the clean export JSON. Only writes when validation passes. */
export async function exportCaseToFile(
  doc: VakaCalismaBelgesi,
  destPath: string
): Promise<DisaAktarSonucu> {
  const sonuc = await validateForExport(doc)
  if (!sonuc.gecerli) {
    return { basarili: false, hatalar: sonuc.hatalar }
  }
  const exportDoc = disaAktarBelgesi(doc)
  writeFileSync(destPath, JSON.stringify(exportDoc, null, 2), 'utf-8')
  return { basarili: true, hatalar: [], dosyaYolu: destPath }
}
