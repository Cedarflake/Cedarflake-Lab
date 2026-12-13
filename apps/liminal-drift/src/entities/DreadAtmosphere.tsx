import { useRef } from "react"

import { useFrame } from "@react-three/fiber"
import { Vector2 } from "three"
import type { Group } from "three"

import { trackConfig } from "@/game/gameConfig"
import { useRoadWorld } from "@/game/roadWorld"

import { resolveSceneryDistance } from "./dream-objects/shared"

const shroud = [
  new Vector2(0.34, 0),
  new Vector2(0.2, 1.12),
  new Vector2(0.26, 1.66),
  new Vector2(0.09, 1.8),
  new Vector2(0.13, 1.97),
  new Vector2(0.1, 2.1),
  new Vector2(0, 2.14),
]
const figures = Array.from({ length: 8 }, (_, index) => index)

export function DreadAtmosphere() {
  const world = useRoadWorld()
  const refs = useRef<Array<Group | null>>([])
  useFrame(() => {
    figures.forEach((index) => {
      const node = refs.current[index]
      if (!node) return
      const station = resolveSceneryDistance(36 + index * 53, world.distance, 560)
      const side = index % 2 ? 1 : -1
      const pose = world.pose(
        station,
        side * (trackConfig.roadHalfWidth + 3.4 + (index % 4) * 2.15),
      )
      const blink = Math.sin(world.elapsed * 0.9 + index * 2.7) > 0.94
      node.position.set(pose.x, -0.14, pose.z)
      node.scale.y = (0.86 + (index % 5) * 0.14) * (blink ? 1.65 : 1)
      node.rotation.y = pose.heading
    })
  })

  return (
    <group>
      {figures.map((index) => (
        <group
          key={index}
          ref={(node) => {
            refs.current[index] = node
          }}
        >
          <mesh scale={[1, 1, 0.66]}>
            <latheGeometry args={[shroud, 8]} />
            <meshBasicMaterial color="#251e39" transparent opacity={0.72} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
