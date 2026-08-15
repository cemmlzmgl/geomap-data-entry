import { app, BrowserWindow, dialog, ipcMain, protocol, session } from 'electron'
import { existsSync } from 'node:fs'
import { join, normalize, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadDictionary } from './ipc/dictionary'
import { caseExists, deleteCase, listCases, openCase, openDemoCase, saveCase } from './ipc/caseStore'
import { exportCaseToFile, validateForExport } from './ipc/exportJson'
import { ensureTiles } from './ipc/tiff'
import { readCaseXlsx } from './ipc/xlsx'
import { getTilesCacheRoot, getWorkspaceRoot, setWorkspaceRoot } from './paths'
import { yeniVaka } from '@shared/model/emptyFactory'
import type { VakaCalismaBelgesi } from '@shared/model/types'

const isDev = !app.isPackaged

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'geomap-tiles',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
  }
])

let isDirty = false
let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.on('close', (event) => {
    if (!isDirty) return
    const choice = dialog.showMessageBoxSync(mainWindow!, {
      type: 'warning',
      buttons: ['Çık', 'İptal'],
      defaultId: 1,
      cancelId: 1,
      title: 'Kaydedilmemiş değişiklikler',
      message: 'Kaydedilmemiş değişiklikleriniz var. Yine de çıkmak istiyor musunuz?'
    })
    if (choice !== 0) event.preventDefault()
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  if (isDev && devServerUrl) {
    mainWindow.loadURL(devServerUrl)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function registerTileProtocol(): void {
  const tilesRoot = normalize(getTilesCacheRoot())

  protocol.handle('geomap-tiles', (request) => {
    const url = new URL(request.url)
    const cacheKey = url.hostname
    const relPath = decodeURIComponent(url.pathname).replace(/^\/+/, '')
    const target = normalize(join(tilesRoot, cacheKey, relPath))

    // Path-traversal guard: resolved path must stay inside the tile cache root.
    const rel = relative(tilesRoot, target)
    if (rel.startsWith('..') || !existsSync(target)) {
      return new Response('Bulunamadı', { status: 404 })
    }
    return fetch(pathToFileURL(target).toString())
  })
}

function registerIpcHandlers(): void {
  ipcMain.handle('dictionary:load', () => loadDictionary())
  ipcMain.handle('dictionary:reload', (_e, customPath?: string) => loadDictionary(customPath))

  ipcMain.handle('case:list', () => listCases())
  ipcMain.handle('case:exists', (_e, vakaKimligi: string) => caseExists(vakaKimligi))
  ipcMain.handle('case:create', (_e, vakaKimligi: string) => {
    if (caseExists(vakaKimligi)) throw new Error(`"${vakaKimligi}" adlı vaka zaten var`)
    return saveCase(yeniVaka(vakaKimligi))
  })
  ipcMain.handle('case:open', (_e, vakaKimligi: string) => openCase(vakaKimligi))
  ipcMain.handle('case:openDemo', () => openDemoCase())
  ipcMain.handle('case:save', (_e, doc: VakaCalismaBelgesi) => saveCase(doc))
  ipcMain.handle('case:delete', async (_e, vakaKimligi: string) => {
    if (!mainWindow) return false
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'warning',
      buttons: ['Sil', 'İptal'],
      defaultId: 1,
      cancelId: 1,
      title: 'Vakayı sil',
      message: `"${vakaKimligi}" vakası ve yerel çalışma dosyası silinsin mi? Bu işlem geri alınamaz.`
    })
    if (response !== 0) return false
    deleteCase(vakaKimligi)
    return true
  })
  ipcMain.handle('case:validate', (_e, doc: VakaCalismaBelgesi) => validateForExport(doc))
  ipcMain.handle('case:export', async (_e, doc: VakaCalismaBelgesi) => {
    if (!mainWindow) return { basarili: false, hatalar: [], iptal: true }
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'JSON olarak dışa aktar',
      defaultPath: `${doc.vaka_kimligi}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })
    if (canceled || !filePath) return { basarili: false, hatalar: [], iptal: true }
    return exportCaseToFile(doc, filePath)
  })
  ipcMain.handle('case:getWorkspaceRoot', () => getWorkspaceRoot())
  ipcMain.handle('case:pickWorkspaceRoot', async () => {
    if (!mainWindow) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Çalışma klasörünü seç',
      properties: ['openDirectory', 'createDirectory']
    })
    if (canceled || filePaths.length === 0) return null
    setWorkspaceRoot(filePaths[0])
    return filePaths[0]
  })

  ipcMain.on('app:setDirty', (_e, dirty: boolean) => {
    isDirty = dirty
  })

  ipcMain.handle('files:pickTiff', async () => {
    if (!mainWindow) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'TIFF çizim dosyasını seç',
      properties: ['openFile'],
      filters: [{ name: 'TIFF', extensions: ['tif', 'tiff'] }]
    })
    return canceled || filePaths.length === 0 ? null : filePaths[0]
  })
  ipcMain.handle('files:pickXlsx', async () => {
    if (!mainWindow) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'XLSX dosyasını seç',
      properties: ['openFile'],
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })
    return canceled || filePaths.length === 0 ? null : filePaths[0]
  })
  ipcMain.handle('files:readXlsxTable', (_e, path: string) => readCaseXlsx(path))

  ipcMain.handle('tiff:ensureTiles', (_e, path: string) => ensureTiles(path))
}

app.whenReady().then(async () => {
  if (!isDev) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self'; img-src 'self' geomap-tiles: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' geomap-tiles:;"
          ]
        }
      })
    })
  }

  registerTileProtocol()
  registerIpcHandlers()
  await loadDictionary().catch((err) => console.error('Sözlük yüklenemedi:', err))

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
