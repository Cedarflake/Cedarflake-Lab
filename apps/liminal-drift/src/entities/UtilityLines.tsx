import { useEffect, useMemo } from "react"

import { BufferGeometry, Float32BufferAttribute } from "three"

import { useRoadWorld } from "@/game/roadWorld"
import { roadChunkLength } from "@/game/trackPath"
import type { EndlessRoad } from "@/game/trackPath"

import { ModelDetails } from "./ModelDetails"

const lines = [-1.26, -0.64, 0.64, 1.26]
const offset = 12.85
const poleWidth = 0.28
const wood = "#443142"
const parts: Parameters<typeof ModelDetails>[0]["parts"] = [
  { position: [0, 4.83, 0], size: [poleWidth, 9.94, poleWidth], color: wood },
  { position: [0, 1.02, 0], size: [0.34, 2.32, 0.34], color: "#372b3f" },
  { position: [0, 1.69, 0], size: [0.35, 0.32, 0.35], color: "#de9b69" },
  { position: [0, 8.96, 0.144], size: [3.02, 0.148, 0.19], color: wood },
  ...[-1, 1].map((side): Parameters<typeof ModelDetails>[0]["parts"][number] => ({
    position: [side * 0.48, 8.6, 0.151],
    size: [0.061, 1.22, 0.056],
    rotation: [0, 0, -side * 0.91],
    color: wood,
  })),
  ...lines.flatMap((x): Parameters<typeof ModelDetails>[0]["parts"] => [
    { position: [x, 9.142, 0.14], size: [0.081, 0.28, 0.081], color: "#312438" },
    { position: [x, 9.16, 0.14], size: [0.151, 0.104, 0.15], color: "#aaa2a0" },
  ]),
]

function makeWires(road: EndlessRoad, start: number) {
  const points: number[] = []
  const anchor = road.sample(start)
  for (const x of lines) {
    const a = road.atOffset(start, offset + x)
    const b = road.atOffset(start + roadChunkLength, offset + x)
    const sag = x > 0 ? 1.21 : 1.56
    for (let i = 0; i < 12; i++) {
      for (const t of [i / 12, (i + 1) / 12]) {
        points.push(
          a.x -
            anchor.x +
            (b.x - a.x) * t +
            0.14 * ((1 - t) * Math.sin(a.heading) + t * Math.sin(b.heading)),
          9.24 - sag * 4 * t * (1 - t),
          a.z -
            anchor.z +
            (b.z - a.z) * t +
            0.14 * ((1 - t) * Math.cos(a.heading) + t * Math.cos(b.heading)),
        )
      }
    }
  }
  const wires = new BufferGeometry()
  wires.setAttribute("position", new Float32BufferAttribute(points, 3))
  return wires
}

export function UtilityLines({ start }: { start: number }) {
  const world = useRoadWorld()
  const wires = useMemo(() => makeWires(world.road, start), [world, start])
  const anchor = world.road.sample(start)
  const pole = world.road.atOffset(start, offset)
  useEffect(() => {
    const id = "pole-" + start
    const { x, z, heading } = world.road.atOffset(start, offset)
    world.scenerySolids.set(id, [{ id, x, z, heading, halfWidth: 0.175, halfDepth: 0.175 }])
    return () => {
      world.scenerySolids.delete(id)
      wires.dispose()
    }
  }, [start, world, wires])
  return (
    <group>
      <group position={[pole.x - anchor.x, 0, pole.z - anchor.z]} rotation={[0, pole.heading, 0]}>
        <ModelDetails parts={parts} />
      </group>
      <lineSegments>
        <primitive object={wires} attach="geometry" />
        <lineBasicMaterial color="#23192e" transparent depthWrite={false} opacity={0.76} />
      </lineSegments>
    </group>
  )
}
