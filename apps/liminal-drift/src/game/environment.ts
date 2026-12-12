import { apartments, arcade, motel, pool, staircase } from "./desertStructures"
import type { BuildPart } from "./desertStructures"
import { trackConfig } from "./gameConfig"
import type { SolidBox } from "./solidCollision"
import type { EndlessRoad } from "./trackPath"

export const environmentTileSize = 56
export const environmentRadius = 7
export const environmentFogEnd = 320

export interface EnvironmentPart {
  shape: "box" | "stone" | "dune" | "column" | "arch" | "light"
  tilt?: number
  roll?: number
  x: number
  y: number
  z: number
  width: number
  height: number
  depth: number
  heading: number
  color: string
}

export interface EnvironmentTile {
  key: string
  region: string
  parts: EnvironmentPart[]
  solids: SolidBox[]
}

function randomFor(x: number, z: number) {
  let seed = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ 0x6c696d
  return () => {
    seed = Math.imul(seed ^ (seed >>> 16), 2246822519)
    seed = Math.imul(seed ^ (seed >>> 13), 3266489917)
    return ((seed ^ (seed >>> 16)) >>> 0) / 4294967296
  }
}

export function createEnvironmentTile(
  tileX: number,
  tileZ: number,
  road: EndlessRoad,
): EnvironmentTile {
  const random = randomFor(tileX, tileZ)
  const tile: EnvironmentTile = {
    key: `${tileX}:${tileZ}`,
    region: `${Math.floor(tileX / 3)}:${Math.floor(tileZ / 3)}`,
    parts: [],
    solids: [],
  }
  const add = (part: EnvironmentPart, solid = false) => {
    tile.parts.push(part)
    if (solid) {
      const collider: SolidBox = {
        id: `landscape:${tile.key}:${tile.parts.length}`,
        x: part.x,
        z: part.z,
        heading: part.heading,
        halfWidth: part.width / 2,
        halfDepth: part.depth / 2,
      }
      if (part.shape === "column") {
        collider.outline = Array.from({ length: 8 }, (_, index): [number, number] => [
          (Math.sin((index * Math.PI) / 4) * part.width) / 2,
          (Math.cos((index * Math.PI) / 4) * part.depth) / 2,
        ])
      } else if (part.shape === "stone") {
        collider.outline = [
          [0, 0.514],
          [0.514, 0.196],
          [0.514, -0.196],
          [0, -0.514],
          [-0.514, -0.196],
          [-0.514, 0.196],
        ].map(([px = 0, pz = 0]): [number, number] => [px * part.width, pz * part.depth])
      }
      tile.solids.push(collider)
    }
  }
  const x = (tileX + 0.27 + random() * 0.46) * environmentTileSize
  const z = (tileZ + 0.27 + random() * 0.46) * environmentTileSize
  const kind = random()
  const heading = (random() - 0.5) * Math.PI * 0.76
  const clearance = road.clearanceAt(x, z)
  const hasBuilding =
    clearance > trackConfig.barrierOffset + 16 && kind < 0.63 && (kind < 0.395 || kind >= 0.47)
  const box: BuildPart = (
    px,
    y,
    pz,
    width,
    height,
    depth,
    color,
    solid = false,
    shape = "box",
    tilt = 0,
    roll = 0,
  ) => {
    add(
      {
        shape,
        x: x + px * Math.cos(heading) + pz * Math.sin(heading),
        y,
        z: z - px * Math.sin(heading) + pz * Math.cos(heading),
        width,
        height,
        depth,
        heading,
        color,
        tilt,
        roll,
      },
      solid,
    )
  }

  if (hasBuilding) {
    if (kind < 0.155) apartments(box, random)
    else if (kind < 0.29) motel(box, random)
    else if (kind < 0.395) arcade(box)
    else if (kind < 0.513) staircase(box)
    else pool(box)
  } else if (clearance > 29 && kind > 0.7 && kind < 0.85) {
    for (let i = 0; i < 5; i++) {
      const height = 0.47 + random() * 2.55
      const px = (random() - 0.5) * 18
      const pz = (random() - 0.5) * 16
      box(
        px,
        height / 2 - 0.17,
        pz,
        1.43 + random() * 2.18,
        height,
        1.15 + random() * 2.38,
        "#9d7775",
        true,
        "stone",
      )
      if (i === 0) {
        box(px, height + 0.59, pz, 0.16, 2.4, 0.18, "#443348", true)
        box(px, height + 1.19, pz, 1.14, 0.14, 0.18, "#443348")
      }
    }
  }
  // Keep dune footprints inside their own lots, away from neighbouring foundations.
  for (let i = 0; i < 3; i++) {
    const radius = hasBuilding ? 5 + random() * 6 : 10 + random() * 12
    const span = environmentTileSize - 2.4 * radius
    const dx = (tileX + 0.5) * environmentTileSize + (random() - 0.5) * span
    const dz = (tileZ + 0.5) * environmentTileSize + (random() - 0.5) * span
    if (road.clearanceAt(dx, dz) < radius * 1.2 + 18) continue
    if (hasBuilding && Math.hypot(dx - x, dz - z) < 13 + radius * 1.2) continue
    add({
      shape: "dune",
      x: dx,
      z: dz,
      y: -0.152,
      width: radius * 2,
      height: radius * (0.16 + random() * 0.23),
      depth: radius * 1.6,
      heading: random() * Math.PI * 2,
      color: i % 2 ? "#d7a288" : "#dbac9c",
    })
  }
  return tile
}

export class WorldEnvironment {
  readonly tiles = new Map<string, EnvironmentTile>()
  revision = 0
  centerX = Infinity
  centerZ = Infinity
  solids: SolidBox[] = []

  update(x: number, z: number, road: EndlessRoad) {
    const centerX = Math.floor(x / environmentTileSize)
    const centerZ = Math.floor(z / environmentTileSize)
    if (centerX === this.centerX && centerZ === this.centerZ) return
    this.centerX = centerX
    this.centerZ = centerZ
    const retained = new Set<string>()
    for (let dx = -environmentRadius; dx <= environmentRadius; dx += 1) {
      for (let dz = -environmentRadius; dz <= environmentRadius; dz += 1) {
        const tx = centerX + dx
        const tz = centerZ + dz
        const key = `${tx}:${tz}`
        retained.add(key)
        if (!this.tiles.has(key)) this.tiles.set(key, createEnvironmentTile(tx, tz, road))
      }
    }
    for (const key of this.tiles.keys()) if (!retained.has(key)) this.tiles.delete(key)
    this.solids = [...this.tiles.values()].flatMap((tile) => tile.solids)
    this.revision += 1
  }
}
