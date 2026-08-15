import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import type { TileBilgisi } from '@shared/ipc/types'
import { getTiffCacheKey, getTilesCacheRoot } from '../paths'

/**
 * Generates (or reuses) a Deep Zoom Image tile pyramid for a TIFF, via sharp/libvips.
 * Handles arbitrary TIFF compressions (including CCITT G3/G4 scanned plans) and huge images,
 * without ever touching the original file. Cached by file path + size + mtime.
 */
export async function ensureTiles(tiffPath: string): Promise<TileBilgisi> {
  const cacheKey = getTiffCacheKey(tiffPath)
  const cacheDir = join(getTilesCacheRoot(), cacheKey)
  const dziPath = join(cacheDir, 'image.dzi')

  if (!existsSync(dziPath)) {
    mkdirSync(cacheDir, { recursive: true })
    // failOn: 'none' — real scanned plans often carry slightly malformed EXIF-ish ASCII tags
    // (null-byte-truncated Make/Model/Software) that libvips otherwise treats as fatal warnings.
    await sharp(tiffPath, { limitInputPixels: false, failOn: 'none' })
      .tile({ layout: 'dz', overlap: 1, size: 254 })
      .toFile(join(cacheDir, 'image'))
  }

  return { dziUrl: `geomap-tiles://${cacheKey}/image.dzi`, cacheKey }
}
