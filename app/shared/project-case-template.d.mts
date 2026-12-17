import type { ChainNode } from './hypothesis-template.mjs'
export const PROMPTS: Record<string, string>
export const GAP_MARK: string
type Folder = { key: string; name: string; kind?: 'folder' | 'board' }
export function projectCaseChain(options: { project: { path: string; exclude?: string[]; off?: string[] }; skill?: string; skillChips?: string[]; frames: Folder; title?: string; focus?: string }): { nodes: ChainNode[]; edges: Array<[string, string]>; stages: Array<{ id: string; label: string; hue: number; members: string[] }> }
