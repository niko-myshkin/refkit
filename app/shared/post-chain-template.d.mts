import type { ChainNode } from './hypothesis-template.mjs'
export const VOICE: string
export const PROMPTS: Record<string, string>
type Folder = { key: string; name: string; kind?: 'folder' | 'board' }
export function postChain(options: { line?: string; refs: Folder; voice?: string }): { nodes: ChainNode[]; edges: Array<[string, string]>; stages: Array<{ id: string; label: string; hue: number; members: string[] }> }
