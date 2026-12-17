export const FILE_LIMIT: number
export const TOTAL_LIMIT: number
export const FILES_LIMIT: number
export const TEXT_EXT: Set<string>
export const SKIP_DIRS: Set<string>
export type ProjectFile = { path: string; size: number; off: boolean }
export type ProjectScan = { root: string; files: ProjectFile[]; skipped: { large: Array<{ path: string; size: number }>; excluded: number }; total: number; error?: { code: string; total?: number; limit?: number; top?: Array<{ dir: string; size: number }> } }
export function isExcluded(rel: string, exclude?: string[]): boolean
export function scanProject(rootPath: string, options?: { exclude?: string[]; off?: string[] }): ProjectScan
export function readProject(rootPath: string, options?: { exclude?: string[]; off?: string[] }): ProjectScan & { text: string }
export function insideRoot(rootPath: string, relPath: string): string | null
