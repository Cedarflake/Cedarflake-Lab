import { useMemo } from "react"
import type { RefObject } from "react"

import { Shape } from "three"
import type { Group } from "three"

import { resolveDesertGroundHeight } from "@/game/desertTerrain"
import { dreamPalette, sceneryConfig, trackConfig } from "@/game/gameConfig"

import { ModelDetails } from "../ModelDetails"

import { DuneCross } from "./DuneCross"
import { createSideSceneryItems } from "./shared"
import { useWorldScenery } from "./useWorldScenery"

interface TombstonesProps {
  distanceRef: RefObject<number>
}

interface TombstoneNodeProps {
  index: number
  nodeRef: (node: Group | null) => void
}

const { tombstones } = sceneryConfig

function carvedStone(style: number) {
  const face = new Shape()
  face.moveTo(-0.51, 0)
  face.lineTo(0.51, 0)
  if (style === 0) {
    face.lineTo(0.51, 1.11)
    face.absarc(0, 1.11, 0.51, 0, Math.PI, false)
  } else if (style === 1) {
    face.lineTo(0.44, 1.216)
    face.lineTo(0.278, 1.345)
    face.lineTo(0.173, 1.314)
    face.lineTo(0.134, 1.465)
    face.lineTo(0, 1.55)
    face.lineTo(-0.44, 1.245)
  } else {
    face.lineTo(0.51, 0.832)
    face.quadraticCurveTo(0.328, 0.826, 0.328, 1.087)
    face.lineTo(-0.328, 1.087)
    face.quadraticCurveTo(-0.328, 0.826, -0.51, 0.832)
  }
  face.closePath()
  return face
}

const stones = [0, 1, 2].map(carvedStone)
const bevel = {
  depth: 0.245,
  bevelSize: 0.036,
  bevelThickness: 0.033,
  bevelSegments: 1,
  curveSegments: 7,
}

function TombstoneNode({ index, nodeRef }: TombstoneNodeProps) {
  const style = index % 3
  const tint = ["#ae9790", "#776475", "#92828a", "#746371"][index % 4] ?? dreamPalette.ruin
  const worn = "#4a3d50"
  const scale = 0.88 + (index % 5) * 0.102
  return (
    <group ref={nodeRef} name={`tombstone-${index}`} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.132, 0]}>
        <boxGeometry args={[1.43, 0.294, 0.88]} />
        <meshStandardMaterial color={worn} roughness={1} />
      </mesh>
      <ModelDetails
        parts={[
          { position: [0, 0.307, 0], size: [1.25, 0.123, 0.715], color: tint },
          { position: [0, 0.423, 0], size: [1.114, 0.145, 0.478], color: worn },
          { position: [0, 0.453, 0], size: [1.18, 0.051, 0.516], color: "#cfb4a4" },
          ...[0.64, 0.763, 0.881].map(
            (y, i): Parameters<typeof ModelDetails>[0]["parts"][number] => ({
              position: [0, y, 0.163],
              size: [0.34 + i * 0.117, 0.052, 0.029],
              color: worn,
            }),
          ),
          {
            position: [0.324, 1.09, 0.17],
            size: [0.028, 0.337, 0.032],
            rotation: [0, 0, 0.23],
            color: worn,
          },
          {
            position: [0.344, 0.911, 0.17],
            size: [0.024, 0.106, 0.033],
            rotation: [0, 0, -0.456],
            color: worn,
          },
          { position: [0, 1.162, 0.168], size: [0.21, 0.066, 0.035], color: "#d2b7a4" },
          { position: [0, 1.125, 0.169], size: [0.059, 0.31, 0.032], color: "#d2b7a4" },
        ]}
      />
      <mesh castShadow receiveShadow position={[0, 0.39, -0.122]}>
        <extrudeGeometry args={[stones[style], bevel]} />
        <meshStandardMaterial color={tint} roughness={0.93} flatShading />
      </mesh>
      {style === 2 && (
        <group position={[0, 1.49, 0]}>
          <DuneCross color={tint} rotation={[0, 0, 0.033]} scale={0.94} />
        </group>
      )}
      {index % 3 !== 1 && (
        <group position={[-0.39, 0.31, 0.299]}>
          <mesh castShadow position={[0, 0.179, 0]}>
            <cylinderGeometry args={[0.089, 0.098, 0.326, 8]} />
            <meshStandardMaterial color="#b13435" />
          </mesh>
          <mesh position={[0, 0.403, 0]} userData={{ isDecoration: true }}>
            <octahedronGeometry args={[0.06]} />
            <meshBasicMaterial color="#ffda84" toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  )
}

export function Tombstones({ distanceRef }: TombstonesProps) {
  const tombstoneItems = useMemo(() => createSideSceneryItems(tombstones.count), [])
  const setTombstoneRef = useWorldScenery({
    isSolid: true,
    cycleDistance: tombstones.cycleDistance,
    distanceRef,
    items: tombstoneItems,
    originDistance: ({ index }) =>
      tombstones.originStart + index * tombstones.spacing + Math.sin(index * 4.71) * 18,
    update: ({ item, node, z }) => {
      const { index, side } = item
      const sideBand = index % tombstones.sideBandCount
      const x =
        side *
        (trackConfig.roadHalfWidth +
          tombstones.baseSideOffset +
          sideBand * tombstones.sideBandOffset +
          (index % tombstones.indexOffsetCount) * tombstones.indexOffset)
      const groundY = resolveDesertGroundHeight(x, -z)
      node.position.set(x, groundY - 0.015, z)
      node.rotation.set(0, -side * (tombstones.yawBase + sideBand * tombstones.yawBandOffset), 0)
    },
  })

  return (
    <>
      {tombstoneItems.map(({ index }) => (
        <TombstoneNode
          key={index}
          index={index}
          nodeRef={(node) => {
            setTombstoneRef(index, node)
          }}
        />
      ))}
    </>
  )
}
