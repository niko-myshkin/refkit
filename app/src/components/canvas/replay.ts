import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Node } from '@xyflow/react'

// Режим проигрыша — только для ролика (05_experiments/video-2026-12-02/replay-brief.md). Адрес: /?replay#/card/<id холста>.
// Сцена ролика снаружи iframe зовёт window.__replay(кадр): подменяет у нод данные и раскладку (статус, результат, размеры)
// и ставит камеру. Подмена живёт только в отрисовке: в состояние доски не попадает, на сервер ничего не пишется.
// Без флага в адресе холст работает как обычно.
export const REPLAY = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('replay')

export type ReplayNode = { data?: Record<string, unknown>; position?: { x: number; y: number }; width?: number; height?: number; hidden?: boolean }
// agent — что показывает панель агента: набираемый запрос, «агент думает», ответ (по словам) и решение по правкам; ghosts — призраки предложения на холсте
export type ReplayAgent = { typed?: string; sent?: string; answer?: string; streaming?: boolean; applied?: boolean }
export type ReplayFrame = { nodes?: Record<string, ReplayNode>; viewport?: { x: number; y: number; zoom: number }; agent?: ReplayAgent; ghosts?: boolean }

// Состояние панели агента для проигрыша: хранилище вне React, чтобы панель подписывалась на него, не зная про холст
let agentNow: ReplayAgent | undefined
const agentListeners = new Set<() => void>()
const setAgent = (next?: ReplayAgent) => { agentNow = next; agentListeners.forEach((fn) => fn()) }
export const useReplayAgent = () => useSyncExternalStore((fn) => { agentListeners.add(fn); return () => { agentListeners.delete(fn) } }, () => agentNow)

export function useReplay(setViewport: (viewport: { x: number; y: number; zoom: number }) => unknown) {
  const [frame, setFrame] = useState<ReplayFrame>({})
  useEffect(() => {
    if (!REPLAY) return
    const w = window as unknown as { __replay?: (next: ReplayFrame) => Promise<void> }
    // Промис ждёт два кадра отрисовки: к этому моменту React и холст уже нарисовали новое состояние
    w.__replay = (next) => new Promise((done) => { setFrame(next); setAgent(next.agent); requestAnimationFrame(() => requestAnimationFrame(() => done())) })
    return () => { delete w.__replay }
  }, [])
  useEffect(() => { if (frame.viewport) void setViewport(frame.viewport) }, [frame]) // eslint-disable-line react-hooks/exhaustive-deps
  return frame
}

export const replayNodes = (nodes: Node[], frame: ReplayFrame) => !frame.nodes ? nodes : nodes.map((node) => {
  const over = frame.nodes![node.id]
  if (!over) return node
  return { ...node, ...(over.position ? { position: over.position } : {}), ...(over.width ? { width: over.width } : {}), ...(over.height ? { height: over.height } : {}), ...(over.hidden !== undefined ? { hidden: over.hidden } : {}), data: { ...node.data, ...over.data } }
})
