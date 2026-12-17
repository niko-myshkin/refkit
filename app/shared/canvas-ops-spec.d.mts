export type CanvasOp = { op: string; id?: string; type?: string; position?: { x: number; y: number }; width?: number; height?: number; data?: Record<string, unknown>; source?: string; target?: string }
export const OP_NAMES: string[]
export function opsDoc(): string
export const opsJsonSchema: Record<string, unknown>
export function opsFromModel(items: unknown): CanvasOp[]
