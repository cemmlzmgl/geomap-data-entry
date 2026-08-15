import { join } from 'node:path'
import { normalizeDictionary } from '@shared/dictionary/normalize'
import { readDictionaryRows } from '@shared/dictionary/xlsxRowsNode'
import type { FieldDictionary } from '@shared/dictionary/types'
import { getResourcesRoot } from '../paths'

let cached: FieldDictionary | null = null
let cachedPath: string | null = null

function bundledDictionaryPath(): string {
  return join(getResourcesRoot(), 'resources/dictionary/Cikarilacak_Data_guncel.xlsx')
}

/** Loads (and caches) the field dictionary. Never writes to the source workbook. */
export async function loadDictionary(customPath?: string): Promise<FieldDictionary> {
  const path = customPath ?? cachedPath ?? bundledDictionaryPath()
  const rows = await readDictionaryRows(path)
  cached = normalizeDictionary(rows, { sourcePath: path, loadedAt: new Date().toISOString() })
  cachedPath = path
  return cached
}

export function getCachedDictionary(): FieldDictionary | null {
  return cached
}
