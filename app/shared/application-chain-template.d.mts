import type { ChainNode } from './hypothesis-template.mjs'
export const PROMPTS: Record<string, string>
type Folder = { key: string; name: string; kind?: 'folder' | 'board' }
export function applicationChain(options: { vacancy?: string; profile?: string; cases?: string; siteStyle?: string; style: Folder; images: Folder; company?: string }): { nodes: ChainNode[]; edges: Array<[string, string]>; stages: Array<{ id: string; label: string; hue: number; members: string[] }> }
