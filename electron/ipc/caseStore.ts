import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { VakaCalismaBelgesi, VakaExport } from '@shared/model/types'
import type { VakaOzeti } from '@shared/ipc/types'
import { iceAktarBelgesi } from '@shared/model/emptyFactory'
import { getCaseDir, getCaseWorkingFilePath, getResourcesRoot, getWorkspaceRoot } from '../paths'

export function listCases(): VakaOzeti[] {
  const root = getWorkspaceRoot()
  if (!existsSync(root)) return []

  const ozetler: VakaOzeti[] = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const caseFile = join(root, entry.name, `${entry.name}.case.json`)
    if (!existsSync(caseFile)) continue
    try {
      const doc = JSON.parse(readFileSync(caseFile, 'utf-8')) as VakaCalismaBelgesi
      ozetler.push({
        vakaKimligi: doc.vaka_kimligi,
        guncellenmeTarihi: doc._workspace?.guncellenmeTarihi ?? '',
        dosyaYolu: caseFile
      })
    } catch {
      // skip unreadable/corrupt case files rather than failing the whole listing
    }
  }
  return ozetler.sort((a, b) => b.guncellenmeTarihi.localeCompare(a.guncellenmeTarihi))
}

export function caseExists(vakaKimligi: string): boolean {
  return existsSync(getCaseWorkingFilePath(vakaKimligi))
}

export function openCase(vakaKimligi: string): VakaCalismaBelgesi {
  const path = getCaseWorkingFilePath(vakaKimligi)
  return JSON.parse(readFileSync(path, 'utf-8')) as VakaCalismaBelgesi
}

export function saveCase(doc: VakaCalismaBelgesi): VakaCalismaBelgesi {
  getCaseDir(doc.vaka_kimligi) // ensures the directory exists
  const updated: VakaCalismaBelgesi = {
    ...doc,
    _workspace: { ...doc._workspace, guncellenmeTarihi: new Date().toISOString() }
  }
  writeFileSync(getCaseWorkingFilePath(doc.vaka_kimligi), JSON.stringify(updated, null, 2), 'utf-8')
  return updated
}

export function deleteCase(vakaKimligi: string): void {
  const dir = getCaseDir(vakaKimligi)
  rmSync(dir, { recursive: true, force: true })
}

const DEMO_CASE_ID = 'VAKA_DEMO'

/** Opens the bundled synthetic demo case, saving it into the workspace on first use. */
export function openDemoCase(): VakaCalismaBelgesi {
  if (caseExists(DEMO_CASE_ID)) return openCase(DEMO_CASE_ID)
  const demoPath = join(getResourcesRoot(), 'resources/demo/VAKA_DEMO.json')
  const exportDoc = JSON.parse(readFileSync(demoPath, 'utf-8')) as VakaExport
  return saveCase(iceAktarBelgesi(exportDoc))
}
