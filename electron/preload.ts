import { contextBridge, ipcRenderer } from 'electron'
import type { GeomapApi } from '@shared/ipc/types'

const api: GeomapApi = {
  dictionary: {
    load: () => ipcRenderer.invoke('dictionary:load'),
    reload: (customPath) => ipcRenderer.invoke('dictionary:reload', customPath)
  },
  case: {
    list: () => ipcRenderer.invoke('case:list'),
    exists: (vakaKimligi) => ipcRenderer.invoke('case:exists', vakaKimligi),
    create: (vakaKimligi) => ipcRenderer.invoke('case:create', vakaKimligi),
    open: (vakaKimligi) => ipcRenderer.invoke('case:open', vakaKimligi),
    openDemo: () => ipcRenderer.invoke('case:openDemo'),
    save: (doc) => ipcRenderer.invoke('case:save', doc),
    delete: (vakaKimligi) => ipcRenderer.invoke('case:delete', vakaKimligi),
    validate: (doc) => ipcRenderer.invoke('case:validate', doc),
    exportJson: (doc) => ipcRenderer.invoke('case:export', doc),
    getWorkspaceRoot: () => ipcRenderer.invoke('case:getWorkspaceRoot'),
    pickWorkspaceRoot: () => ipcRenderer.invoke('case:pickWorkspaceRoot'),
    setDirty: (dirty) => ipcRenderer.send('app:setDirty', dirty)
  },
  files: {
    pickTiff: () => ipcRenderer.invoke('files:pickTiff'),
    pickXlsx: () => ipcRenderer.invoke('files:pickXlsx'),
    readXlsxTable: (path) => ipcRenderer.invoke('files:readXlsxTable', path)
  },
  tiff: {
    ensureTiles: (path) => ipcRenderer.invoke('tiff:ensureTiles', path)
  }
}

contextBridge.exposeInMainWorld('geomap', api)
