import ExcelJS from 'exceljs'
import type { DictionaryRow } from './normalize'

/** Reads the field-dictionary workbook's first sheet into raw rows. Read-only, never writes. */
export async function readDictionaryRows(filePath: string): Promise<DictionaryRow[]> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)
  const sheet = workbook.worksheets[0]
  if (!sheet) return []

  const rows: DictionaryRow[] = []
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return // header row
    const cell = (i: number): unknown => row.getCell(i).value
    rows.push({
      alan: cell(1),
      gereklilik: cell(2),
      veriTipi: cell(3),
      varsayilan: cell(4),
      bosIzinli: cell(5),
      kayitSeviyesi: cell(6)
    })
  })
  return rows
}
