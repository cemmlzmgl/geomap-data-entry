import type { Gereklilik, KayitSeviyesi } from './types'

export const SEVIYE_ETIKETLERI: Record<Exclude<KayitSeviyesi, 'cikarim_kaydi'>, string> = {
  bina: 'Bina',
  kat: 'Kat',
  bagimsiz_bolum: 'Bağımsız Bölüm',
  oda: 'Oda',
  pencere: 'Pencere',
  kapi: 'Kapı',
  balkon: 'Balkon',
  ortak_alan: 'Ortak Alan'
}

export const GEREKLILIK_ETIKETLERI: Record<Gereklilik, string> = {
  zorunlu: 'Zorunlu',
  kosullu: 'Koşullu',
  varsayilan_uygulanabilir: 'Varsayılan uygulanabilir'
}

/** Turns a dictionary key like "Oda_Alani_Tiff" into a readable Turkish-ish label + source hint. */
export function alanEtiketiOlustur(alan: string): { etiket: string; kaynakIpucu: string | null } {
  const kaynakEsleme: Record<string, string> = { Tiff: 'TIFF', Xlsx: 'XLSX' }
  const parcalar = alan.split('_')
  const son = parcalar[parcalar.length - 1]
  const kaynakIpucu = kaynakEsleme[son] ?? null
  const govde = kaynakIpucu ? parcalar.slice(0, -1) : parcalar
  return { etiket: govde.join(' '), kaynakIpucu }
}
