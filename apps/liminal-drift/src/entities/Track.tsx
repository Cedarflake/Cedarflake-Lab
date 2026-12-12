import { useEffect, useMemo, useRef } from "react"

import { useFrame } from "@react-three/fiber"
import { DoubleSide, Object3D } from "three"
import type { Group, InstancedMesh, Texture } from "three"

import { dreamPalette, trackConfig } from "@/game/gameConfig"
import { createGuardrail, createRoadRibbon } from "@/game/roadGeometry"
import { useRoadWorld } from "@/game/roadWorld"
import { roadChunkLength, roadLookAhead, roadLookBehind, roadWindowStart } from "@/game/trackPath"

import { UtilityLines } from "./UtilityLines"

function RoadChunk({ start, asphalt }: { start: number; asphalt: Texture }) {
  const world = useRoadWorld()
  const groupRef = useRef<Group>(null)
  const postsRef = useRef<InstancedMesh>(null)
  const studsRef = useRef<InstancedMesh>(null)
  const rail = useMemo(() => createGuardrail(world.road, start), [world, start])
  useEffect(() => () => rail.dispose(), [rail])
  const surfaces = useMemo(() => {
    const half = trackConfig.roadHalfWidth
    return [
      {
        geometry: createRoadRibbon(world.road, start, [-9, 9], -0.09),
        color: "#928393",
      },
      { geometry: createRoadRibbon(world.road, start, [-half, half], 0), color: dreamPalette.road },
      ...[-1, 1].map((side) => ({
        geometry: createRoadRibbon(
          world.road,
          start,
          [side * (half - 0.28) - 0.085, side * (half - 0.28) + 0.085],
          0.008,
        ),
        color: dreamPalette.roadEdge,
      })),
      ...[-1, 0, 1].map((lane) => ({
        geometry: createRoadRibbon(
          world.road,
          start,
          [lane * trackConfig.laneWidth - 0.053, lane * trackConfig.laneWidth + 0.053],
          0.008,
          true,
        ),
        color: "#fff3ce",
      })),
    ]
  }, [start, world])

  useEffect(() => () => surfaces.forEach(({ geometry }) => geometry.dispose()), [surfaces])
  useEffect(() => {
    const anchor = world.road.sample(start)
    const transform = new Object3D()
    let index = 0
    for (const side of [-1, 1]) {
      for (let station = start; station < start + roadChunkLength; station += 4) {
        const point = world.road.atOffset(station, side * trackConfig.barrierOffset)
        transform.position.set(point.x - anchor.x, 0.43, point.z - anchor.z)
        transform.rotation.set(0, point.heading, 0)
        transform.scale.set(0.12, 1.08, 0.18)
        transform.updateMatrix()
        postsRef.current?.setMatrixAt(index, transform.matrix)
        if ((station - start) % 12 === 0) {
          transform.position.y = 0.983
          transform.scale.set(0.102, 0.135, 0.097)
          transform.updateMatrix()
          studsRef.current?.setMatrixAt(index / 3, transform.matrix)
        }
        index += 1
      }
    }
    for (const mesh of [postsRef.current, studsRef.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, [start, world])
  useFrame(() => {
    const point = world.pose(start)
    groupRef.current?.position.set(point.x, 0, point.z)
  })

  return (
    <group ref={groupRef} name={`road-chunk-${start}`}>
      {surfaces.map(({ geometry, color }, index) => (
        <mesh key={index} receiveShadow>
          <primitive object={geometry} attach="geometry" />
          <meshStandardMaterial
            color={color}
            map={asphalt}
            roughness={index === 1 ? 0.68 : 0.94}
            polygonOffset={index > 1}
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-2}
          />
        </mesh>
      ))}
      <instancedMesh
        ref={postsRef}
        args={[undefined, undefined, roadChunkLength / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry />
        <meshStandardMaterial color="#645b60" roughness={0.84} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={studsRef} args={[undefined, undefined, roadChunkLength / 6]}>
        <boxGeometry />
        <meshBasicMaterial color="#ffbe63" toneMapped={false} />
      </instancedMesh>
      <mesh castShadow receiveShadow>
        <primitive object={rail} attach="geometry" />
        <meshStandardMaterial
          color="#b7b2c0"
          roughness={0.49}
          metalness={0.5}
          flatShading
          side={DoubleSide}
        />
      </mesh>
      <UtilityLines start={start} />
    </group>
  )
}

export function Track({ distance, asphalt }: { distance: number; asphalt: Texture }) {
  const start = roadWindowStart(distance)
  const count = (roadLookAhead + roadLookBehind) / roadChunkLength + 1
  return (
    <group name="endless-road">
      {Array.from({ length: count }, (_, index) => (
        <RoadChunk
          asphalt={asphalt}
          key={start + index * roadChunkLength}
          start={start + index * roadChunkLength}
        />
      ))}
    </group>
  )
}
