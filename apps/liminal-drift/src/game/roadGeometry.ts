import { BufferGeometry, Float32BufferAttribute } from "three"

import { resolveDesertGroundHeight } from "./desertTerrain"
import { trackConfig } from "./gameConfig"
import { EndlessRoad, roadChunkLength, roadSampleSpacing } from "./trackPath"

export function createRoadRibbon(
  road: EndlessRoad,
  start: number,
  offsets: readonly number[],
  height: number | "terrain",
  isDashed = false,
) {
  const anchor = road.sample(start)
  const positions: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  const rows = roadChunkLength / roadSampleSpacing
  for (let row = 0; row <= rows; row += 1) {
    const distance = start + row * roadSampleSpacing
    for (const offset of offsets) {
      const point = road.atOffset(distance, offset)
      uv.push(0.5 + offset / (trackConfig.roadHalfWidth * 2), row / rows)
      positions.push(
        point.x - anchor.x,
        height === "terrain" ? resolveDesertGroundHeight(offset, distance) : height,
        point.z - anchor.z,
      )
    }
    if (row === rows || (isDashed && Math.floor(distance / 6) % 2 !== 0)) continue
    for (let column = 0; column < offsets.length - 1; column += 1) {
      const a = row * offsets.length + column
      const b = a + offsets.length
      indices.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// Fold the sheet along the road normals so the leading edge coincides with the barrier collider.
export function createGuardrail(road: EndlessRoad, start: number) {
  const anchor = road.sample(start)
  const positions: number[] = []
  const indices: number[] = []
  const { barrierHalfWidth, barrierOffset } = trackConfig
  const inside = barrierOffset - barrierHalfWidth
  const profile: [number, number][] = [
    [barrierOffset, 0.526],
    [inside, 0.58],
    [inside, 0.63],
    [barrierOffset - 0.027, 0.714],
    [inside, 0.798],
    [inside, 0.853],
    [barrierOffset, 0.91],
    [barrierOffset + 0.04, 0.91],
  ]
  for (const side of [-1, 1]) {
    for (let d = 0; d <= roadChunkLength; d += roadSampleSpacing) {
      for (const [index, [offset, y]] of profile.entries()) {
        const point = road.atOffset(start + d, side * offset)
        const a = positions.length / 3
        const b = a + profile.length
        positions.push(point.x - anchor.x, y, point.z - anchor.z)
        if (index && d < roadChunkLength) indices.push(a - 1, a, b, b, b - 1, a - 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
