'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"
import { GraphEngine } from "@/lib/graph/engine"
import { GNode, GraphModel } from "@/lib/graph/types"

export interface GraphCanvasHandle {
  fit: () => void
  clearSelection: () => void
}

interface Props {
  model: GraphModel | null
  cacheKey: string
  dark: boolean
  emptyText?: string
  padTop?: number
  padBottom?: number
  wheel?: "always" | "modifier"
  bg?: string
  onSelect?: (n: GNode | null) => void
}

const GraphCanvas = forwardRef<GraphCanvasHandle, Props>(function GraphCanvas(
  { model, cacheKey, dark, emptyText, padTop, padBottom, wheel, bg, onSelect },
  ref,
) {
  const cv = useRef<HTMLCanvasElement>(null)
  const eng = useRef<GraphEngine | null>(null)
  const sel = useRef(onSelect)
  sel.current = onSelect

  useEffect(() => {
    if (!cv.current) return
    const e = new GraphEngine(cv.current, cacheKey, {
      dark,
      bg: bg ?? (dark ? "#1b1a21" : "#ffffff"),
      emptyText,
      wheel,
      padTop,
      padBottom,
      onSelect: n => sel.current?.(n),
    })
    eng.current = e
    return () => {
      e.destroy()
      eng.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey])

  useEffect(() => {
    eng.current?.setOptions({ dark, bg: bg ?? (dark ? "#1b1a21" : "#ffffff"), emptyText, padTop, padBottom, wheel })
  }, [dark, bg, emptyText, padTop, padBottom, wheel])

  useEffect(() => {
    if (model) eng.current?.setModel(model)
  }, [model, cacheKey])

  useImperativeHandle(ref, () => ({
    fit: () => eng.current?.fit(),
    clearSelection: () => eng.current?.select(null),
  }))

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas ref={cv} className="block touch-none select-none" aria-label="Граф роста" role="img" />
    </div>
  )
})

export default GraphCanvas
