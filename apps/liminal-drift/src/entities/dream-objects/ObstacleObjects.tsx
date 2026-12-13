import { useCallback, useRef } from "react"
import type { MutableRefObject } from "react"

import { useFrame } from "@react-three/fiber"
import type { Group, MeshBasicMaterial } from "three"

import { resolveObstacleHalfWidth, wallObstacleWidth } from "@/game/collision"
import { trackConfig } from "@/game/gameConfig"
import { useRoadWorld } from "@/game/roadWorld"
import type { Obstacle } from "@/shared/types"

import { ModelDetails } from "../ModelDetails"

interface ObstacleObjectsProps {
  obstacles: Obstacle[]
}

interface ObstacleNodeProps {
  obstacle: Obstacle
  obstacleRefs: MutableRefObject<Map<string, Group>>
}

const iron = "#362c3c"
const paint = "#bf4838"
const ivory = "#fff1bb"
const amber = "#ffad2a"
const sides = [-1, 1]
type Parts = Parameters<typeof ModelDetails>[0]["parts"]

function WarningLamp() {
  const world = useRoadWorld()
  const light = useRef<MeshBasicMaterial>(null)
  useFrame(() => {
    const pulse = 0.5 + 0.5 * Math.sin(world.elapsed * 5)
    light.current?.color.setRGB(1, 0.13 + 0.6 * pulse, 0.009 + 0.14 * pulse)
  })
  return (
    <mesh>
      <cylinderGeometry args={[0.091, 0.116, 0.19, 10]} />
      <meshBasicMaterial ref={light} color={amber} toneMapped={false} />
    </mesh>
  )
}

function Roadblock() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.075, 0]}>
        <boxGeometry args={[wallObstacleWidth - 0.09, 0.988, 0.248]} />
        <meshStandardMaterial color={paint} roughness={0.78} />
      </mesh>
      <ModelDetails
        parts={[
          { position: [0, 0.344, 0], size: [wallObstacleWidth, 0.52, 0.319], color: ivory },
          { position: [0, -0.189, 0], size: [wallObstacleWidth, 0.24, 0.306], color: ivory },
          { position: [0, 0.635, 0], size: [wallObstacleWidth, 0.075, 0.336], color: iron },
          ...sides.flatMap((side): Parts => [
            { position: [side * 0.928, -0.056, 0], size: [0.208, 1.267, 0.386], color: iron },
            { position: [side * 0.928, -0.642, 0], size: [0.571, 0.166, 0.48], color: iron },
            { position: [side * 0.928, -0.536, 0], size: [0.412, 0.068, 0.418], color: "#756269" },
            { position: [side * 0.928, 0.703, 0], size: [0.292, 0.079, 0.259], color: "#706169" },
            { position: [side * 0.928, 0.864, 0], size: [0.232, 0.041, 0.23], color: iron },
            ...sides.flatMap((face): Parts => [
              {
                position: [side * 0.928, 0.342, face * 0.21],
                size: [0.125, 0.14, 0.032],
                color: "#ffd799",
              },
              {
                position: [side * 0.928, -0.18, face * 0.21],
                size: [0.085, 0.081, 0.031],
                color: "#afa194",
              },
              ...[0, 1].map((n): Parts[number] => ({
                position: [side * (0.19 + n * 0.418), 0.348, face * 0.178],
                size: [0.207, 0.479, 0.033],
                rotation: [0, 0, side * 0.52],
                color: "#bd291f",
              })),
              ...[0, 1, 2].map((n): Parts[number] => ({
                position: [side * (0.128 + n * 0.271), -0.191, face * 0.172],
                size: [0.12, 0.223, 0.031],
                rotation: [0, 0, side * 0.52],
                color: paint,
              })),
            ]),
          ]),
        ]}
      />
      {sides.map((side) => (
        <group key={side} position={[side * 0.928, 0.794, 0]}>
          <WarningLamp />
        </group>
      ))}
    </group>
  )
}

function SignalPillar({ width }: { width: number }) {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, -0.045, 0]}>
        <boxGeometry args={[width * 0.797, 1.12, width * 0.797]} />
        <meshStandardMaterial color="#b18c80" roughness={0.9} />
      </mesh>
      <ModelDetails
        parts={[
          { position: [0, -0.588, 0], size: [width, 0.274, width], color: iron },
          { position: [0, -0.417, 0], size: [width * 0.92, 0.088, width * 0.92], color: ivory },
          { position: [0, 0.511, 0], size: [width * 0.92, 0.119, width * 0.92], color: ivory },
          { position: [0, 0.612, 0], size: [width, 0.109, width], color: iron },
          { position: [0, 1.11, 0], size: [width * 0.736, 0.09, width * 0.736], color: iron },
          ...sides.flatMap((side): Parts => [
            {
              position: [0, -0.219, side * width * 0.401],
              size: [width * 0.625, 0.166, 0.049],
              color: paint,
            },
            {
              position: [side * width * 0.401, -0.219, 0],
              size: [0.049, 0.166, width * 0.625],
              color: paint,
            },
            {
              position: [0, 0.149, side * width * 0.406],
              size: [0.412, 0.412, 0.067],
              rotation: [0, 0, 0.785],
              color: iron,
            },
            {
              position: [0, 0.149, side * width * 0.434],
              size: [0.27, 0.27, 0.056],
              rotation: [0, 0, 0.785],
              color: "#ff8d22",
            },
            ...sides.map((x): Parts[number] => ({
              position: [x * width * 0.291, 0.847, side * width * 0.291],
              size: [0.084, 0.48, 0.084],
              color: iron,
            })),
          ]),
        ]}
      />
      <mesh position={[0, 0.856, 0]}>
        <boxGeometry args={[width * 0.543, 0.44, width * 0.543]} />
        <meshBasicMaterial color="#ffb856" toneMapped={false} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 1.312, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[width * 0.514, 0.351, 4]} />
        <meshStandardMaterial color="#764044" flatShading />
      </mesh>
    </group>
  )
}

function Sinkhole({ radius }: { radius: number }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 36]} />
        <meshBasicMaterial color="#090716" polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.67, radius * 0.852, 36]} />
        <meshBasicMaterial color="#302132" polygonOffset polygonOffsetFactor={-3} />
      </mesh>
      <ModelDetails
        parts={Array.from({ length: 24 }, (_, index) => {
          const angle = (index * Math.PI) / 12
          const r = radius * 0.927
          const height = 0.051 + (index % 3) * 0.034
          return {
            position: [Math.sin(angle) * r, height / 2, Math.cos(angle) * r],
            size: [radius * 0.221, height, radius * 0.146],
            rotation: [0, angle, 0],
            color: index % 2 ? iron : "#ffb339",
          }
        })}
      />
    </group>
  )
}

function ObstacleNode({ obstacle, obstacleRefs }: ObstacleNodeProps) {
  const nodeRef = useCallback(
    (node: Group | null) => {
      if (node) {
        obstacleRefs.current.set(obstacle.id, node)
        return
      }

      obstacleRefs.current.delete(obstacle.id)
    },
    [obstacle.id, obstacleRefs],
  )

  return (
    <group ref={nodeRef} name={obstacle.id}>
      {obstacle.kind === "hole" ? (
        <Sinkhole radius={resolveObstacleHalfWidth(obstacle)} />
      ) : obstacle.kind === "wall" ? (
        <Roadblock />
      ) : (
        <SignalPillar width={obstacle.width} />
      )}
    </group>
  )
}

export function ObstacleObjects({ obstacles }: ObstacleObjectsProps) {
  const world = useRoadWorld()
  const obstacleRefs = useRef<Map<string, Group>>(new Map())

  useFrame(() => {
    obstacles.forEach((obstacle) => {
      const obstacleGroup = obstacleRefs.current.get(obstacle.id)
      if (!obstacleGroup) return

      const pose = world.pose(obstacle.distance, obstacle.lane * trackConfig.laneWidth)
      const y = obstacle.kind === "hole" ? 0.01 : 0.725

      obstacleGroup.position.set(pose.x, y, pose.z)
      obstacleGroup.rotation.set(0, pose.heading, 0)
      obstacleGroup.visible = true
    })
  })

  return (
    <>
      {obstacles.map((obstacle) => (
        <ObstacleNode key={obstacle.id} obstacle={obstacle} obstacleRefs={obstacleRefs} />
      ))}
    </>
  )
}
