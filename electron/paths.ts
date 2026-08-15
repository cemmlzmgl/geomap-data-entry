import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const WORKSPACE_CONFIG_FILE = (): string => join(app.getPath('userData'), 'workspace.json')
const DEFAULT_WORKSPACE_ROOT = (): string => join(homedir(), 'GeoMap-VeriGirisi')

export function getWorkspaceRoot(): string {
  const configPath = WORKSPACE_CONFIG_FILE()
  if (existsSync(configPath)) {
    try {
      const { workspaceRoot } = JSON.parse(readFileSync(configPath, 'utf-8'))
      if (typeof workspaceRoot === 'string' && workspaceRoot.length > 0) return workspaceRoot
    } catch {
      // fall through to default
    }
  }
  return DEFAULT_WORKSPACE_ROOT()
}

export function setWorkspaceRoot(newRoot: string): void {
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(WORKSPACE_CONFIG_FILE(), JSON.stringify({ workspaceRoot: newRoot }, null, 2))
}

function sanitizeCaseId(vakaKimligi: string): string {
  return vakaKimligi.replace(/[^\p{L}0-9_-]/gu, '_')
}

export function getCaseDir(vakaKimligi: string): string {
  const dir = join(getWorkspaceRoot(), sanitizeCaseId(vakaKimligi))
  mkdirSync(dir, { recursive: true })
  return dir
}

export function getCaseWorkingFilePath(vakaKimligi: string): string {
  return join(getCaseDir(vakaKimligi), `${sanitizeCaseId(vakaKimligi)}.case.json`)
}

export function getTilesCacheRoot(): string {
  const dir = join(app.getPath('userData'), 'tile-cache')
  mkdirSync(dir, { recursive: true })
  return dir
}

/** Cheap, stat-based cache key: same path+size+mtime reuses the previously generated pyramid. */
/**
 * Root for bundled read-only resources (field dictionary, demo case). In dev this is the
 * project root; in a packaged build, electron-builder's `extraResources` copies `resources/`
 * next to (not inside) app.asar, so it must be resolved via `process.resourcesPath` instead.
 */
export function getResourcesRoot(): string {
  return app.isPackaged ? process.resourcesPath : app.getAppPath()
}

export function getTiffCacheKey(tiffPath: string): string {
  const stat = statSync(tiffPath)
  const base = tiffPath.replace(/[^\p{L}0-9]/gu, '_').slice(-80)
  return `${base}-${stat.size}-${Math.round(stat.mtimeMs)}`
}
