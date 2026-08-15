import type { GeomapApi } from '@shared/ipc/types'

declare global {
  interface Window {
    geomap: GeomapApi
  }
}

export {}
