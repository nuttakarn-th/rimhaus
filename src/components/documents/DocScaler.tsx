"use client"

import { useRef, useState, useEffect } from "react"

const DOC_MIN_WIDTH = 600

export function DocScaler({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const w = el.offsetWidth
      setZoom(w < DOC_MIN_WIDTH ? w / DOC_MIN_WIDTH : 1)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <>
      {/* Force A4 paper with consistent margins on every device/browser */}
      <style>{`
        @page { size: A4 portrait; margin: 15mm; }
        @media print {
          .doc-scaler { zoom: 1 !important; transform: none !important; }
          .doc-scaler-outer { width: 100% !important; overflow: visible !important; }
          .doc-print-scale { zoom: 0.9; transform-origin: top left; }
        }
      `}</style>
      <div ref={containerRef} className="doc-scaler-outer w-full overflow-x-clip print:overflow-visible">
        <div className="doc-scaler" style={zoom < 1 ? { zoom } : undefined}>
          {children}
        </div>
      </div>
    </>
  )
}
