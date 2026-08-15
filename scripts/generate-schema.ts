import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeDictionary } from '../shared/dictionary/normalize'
import { readDictionaryRows } from '../shared/dictionary/xlsxRowsNode'
import { semaOlustur } from '../shared/schema/buildSchema'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function main(): Promise<void> {
  const dictPath = resolve(__dirname, '../resources/dictionary/Cikarilacak_Data_guncel.xlsx')
  const rows = await readDictionaryRows(dictPath)
  const dictionary = normalizeDictionary(rows, { sourcePath: dictPath, loadedAt: new Date().toISOString() })

  if (dictionary.uyariniz.length > 0) {
    console.warn('Tanınmayan kayıt seviyesi etiketleri (atlandı):', dictionary.uyariniz)
  }

  const schema = semaOlustur(dictionary)
  const outPath = resolve(__dirname, '../schema/vaka.schema.json')
  writeFileSync(outPath, JSON.stringify(schema, null, 2) + '\n', 'utf-8')
  console.log(`Şema yazıldı: ${outPath} (${dictionary.fields.length} alan, ${dictionary.uyariniz.length} uyarı)`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
