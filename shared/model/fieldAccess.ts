import type { DegerHucresi, Durum, Kaynak } from './types'

const KAYNAKLAR: Kaynak[] = ['tiff', 'xlsx', 'varsayilan', 'manuel']
const DURUMLAR: Durum[] = ['belirtilmis', 'cizimde_belirtilmemis', 'bos_izinli', 'belirsiz']

function isDegerHucresi(value: unknown): value is DegerHucresi {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    'deger' in v &&
    'durum' in v &&
    typeof v.durum === 'string' &&
    (DURUMLAR as string[]).includes(v.durum) &&
    (v.kaynak === null || (typeof v.kaynak === 'string' && (KAYNAKLAR as string[]).includes(v.kaynak)))
  )
}

/** Reads a dictionary-driven field cell off an entity that also carries structural keys. */
export function alanGetir(entity: unknown, alan: string): DegerHucresi | undefined {
  const rec = entity as Record<string, unknown>
  const value = rec[alan]
  return isDegerHucresi(value) ? value : undefined
}

/** Writes/overwrites a dictionary-driven field cell on an entity object in place. */
export function alanAyarla(entity: object, alan: string, hucre: DegerHucresi): void {
  ;(entity as Record<string, unknown>)[alan] = hucre
}

/** Removes a field cell entirely (field goes back to "never touched"). */
export function alanSil(entity: object, alan: string): void {
  delete (entity as Record<string, unknown>)[alan]
}

/** All dictionary-field keys currently present on an entity, structural keys excluded. */
export function alanAnahtarlari(entity: unknown, yapisalAnahtarlar: readonly string[]): string[] {
  const rec = entity as Record<string, unknown>
  return Object.keys(rec).filter(
    (key) => !yapisalAnahtarlar.includes(key) && isDegerHucresi(rec[key])
  )
}
