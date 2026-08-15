import ExcelJS from 'exceljs'
import type { XlsxTablosu } from '@shared/ipc/types'

function hucreDegeri(value: ExcelJS.CellValue): string | number | boolean | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text
    if ('result' in value) return hucreDegeri(value.result as ExcelJS.CellValue)
    if (value instanceof Date) return value.toISOString()
    return String(value)
  }
  return value as string | number | boolean
}

/** Reads a case's accompanying XLSX read-only, as a plain table for operator reference. */
export async function readCaseXlsx(filePath: string): Promise<XlsxTablosu> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(filePath)
  const sheet = workbook.worksheets[0]
  if (!sheet) return { sayfaAdi: '', basliklar: [], satirlar: [] }

  const basliklar: string[] = []
  const satirlar: Array<Array<string | number | boolean | null>> = []

  sheet.eachRow((row, rowNumber) => {
    const degerler = (row.values as ExcelJS.CellValue[]).slice(1).map(hucreDegeri)
    if (rowNumber === 1) {
      basliklar.push(...degerler.map((v) => (v === null ? '' : String(v))))
    } else {
      satirlar.push(degerler)
    }
  })

  return { sayfaAdi: sheet.name, basliklar, satirlar }
}
