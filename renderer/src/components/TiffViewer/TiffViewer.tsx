import { useEffect, useRef } from 'react'
import OpenSeadragon from 'openseadragon'
import { useCaseStore } from '../../state/caseStore'

export default function TiffViewer(): JSX.Element {
  const doc = useCaseStore((s) => s.doc)
  const tileInfo = useCaseStore((s) => s.tileInfo)
  const attachTiff = useCaseStore((s) => s.attachTiff)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    viewerRef.current = OpenSeadragon({
      element: containerRef.current,
      showNavigationControl: false,
      showZoomControl: false,
      showHomeControl: false,
      showFullPageControl: false,
      gestureSettingsMouse: { clickToZoom: false },
      maxZoomPixelRatio: 4,
      crossOriginPolicy: 'Anonymous'
    })
    return () => {
      viewerRef.current?.destroy()
      viewerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!viewerRef.current || !tileInfo) return
    viewerRef.current.open({ tileSource: tileInfo.dziUrl })
  }, [tileInfo])

  return (
    <div className="tiff-goruntuleyici">
      {!doc?._workspace.tiffPath && (
        <div className="bos-durum bos-durum-ustte">
          <p>Bu vaka için henüz bir TIFF dosyası eklenmedi.</p>
          <button onClick={attachTiff}>TIFF Ekle</button>
        </div>
      )}
      {doc?._workspace.tiffPath && !tileInfo && (
        <div className="bos-durum bos-durum-ustte">Çizim işleniyor, büyük dosyalarda biraz sürebilir…</div>
      )}
      <div className="tiff-kontroller">
        <button onClick={() => viewerRef.current?.viewport.zoomBy(1.4)}>+</button>
        <button onClick={() => viewerRef.current?.viewport.zoomBy(0.7)}>−</button>
        <button onClick={() => viewerRef.current?.viewport.goHome()}>Sığdır</button>
      </div>
      <div ref={containerRef} className="tiff-tuval" />
    </div>
  )
}
