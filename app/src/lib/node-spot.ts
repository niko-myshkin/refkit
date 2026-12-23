type Box = { x: number; y: number; width?: number }

// A node inserted "at the centre" must not land exactly on top of an earlier one
// (it would hide it): step down and right until the spot is free.
export const cascadeFree = (boxes: Box[], pos: { x: number; y: number }, width = 280, step = 32, tolerance = 24) => {
  const next = { ...pos }
  const taken = () => boxes.some((box) => Math.abs(box.x + (box.width ?? 280) / 2 - (next.x + width / 2)) < tolerance && Math.abs(box.y - next.y) < tolerance)
  while (taken()) { next.x += step; next.y += step }
  return next
}
