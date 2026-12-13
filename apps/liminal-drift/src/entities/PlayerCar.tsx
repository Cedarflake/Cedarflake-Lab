import { useEffect, useMemo, useRef } from "react"
import type { RefObject } from "react"

import { useFrame } from "@react-three/fiber"
import { BufferGeometry, DoubleSide, Float32BufferAttribute } from "three"
import type { Group } from "three"

import { dreamPalette } from "@/game/gameConfig"
import { lerp } from "@/game/number"

import { axleZ, Coupe } from "./Coupe"

interface WheelRef {
  rotation: {
    set: (x: number, y: number, z: number) => void
  }
}

interface SkidMaterialRef {
  opacity: number
}

interface PlayerCarProps {
  carRef: RefObject<Group | null>
  distanceRef: RefObject<number>
  skidIntensityRef: RefObject<number>
  steeringRef: RefObject<number>
}

interface WheelPlacement {
  position: [number, number, number]
  canSteer: boolean
}

const skidRayY = -0.38
const skidRayNearZ = axleZ + 0.46
const skidRayFarZ = skidRayNearZ + 1.26
const skidRayNearHalfWidth = 0.095
const skidRayFarHalfWidth = 0.018
const wheelColor = "#1b1826"

function createSkidRayGeometry() {
  const geometry = new BufferGeometry()

  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(
      [
        -skidRayNearHalfWidth,
        0,
        skidRayNearZ,
        skidRayNearHalfWidth,
        0,
        skidRayNearZ,
        -skidRayFarHalfWidth,
        0,
        skidRayFarZ,
        skidRayFarHalfWidth,
        0,
        skidRayFarZ,
      ],
      3,
    ),
  )
  geometry.setIndex([0, 2, 1, 1, 2, 3])
  geometry.computeVertexNormals()

  return geometry
}

export function PlayerCar({ carRef, distanceRef, skidIntensityRef, steeringRef }: PlayerCarProps) {
  const wheelRefs = useRef<Array<WheelRef | null>>([])
  const wheelSteeringRefs = useRef<Array<WheelRef | null>>([])
  const skidMaterialRefs = useRef<Array<SkidMaterialRef | null>>([])
  const skidRayGeometry = useMemo(createSkidRayGeometry, [])
  const wheelPlacements = useMemo(
    (): WheelPlacement[] => [
      { position: [-0.86, -0.28, axleZ], canSteer: false },
      { position: [0.86, -0.28, axleZ], canSteer: false },
      { position: [-0.86, -0.28, -axleZ], canSteer: true },
      { position: [0.86, -0.28, -axleZ], canSteer: true },
    ],
    [],
  )

  useEffect(() => {
    return () => {
      skidRayGeometry.dispose()
    }
  }, [skidRayGeometry])

  useFrame(() => {
    const wheelRotation = -distanceRef.current / 0.31
    const steeringAngle = -steeringRef.current * 0.26
    const skidOpacity = skidIntensityRef.current * 0.46

    wheelRefs.current.forEach((wheel) => {
      if (!wheel) return

      wheel.rotation.set(wheelRotation, 0, Math.PI / 2)
    })

    wheelSteeringRefs.current.forEach((wheelSteering) => {
      if (!wheelSteering) return

      wheelSteering.rotation.set(0, steeringAngle, 0)
    })

    skidMaterialRefs.current.forEach((material) => {
      if (!material) return

      material.opacity = lerp(material.opacity, skidOpacity, 0.18)
    })
  })

  return (
    <group ref={carRef} name="player-car">
      <Coupe />

      {wheelPlacements.map(({ position: [x, y, z], canSteer }, index) => (
        <group key={index} position={[x, y, z]}>
          <group
            ref={(wheelSteering) => {
              wheelSteeringRefs.current[index] = canSteer ? wheelSteering : null
            }}
          >
            <group
              ref={(wheel) => {
                wheelRefs.current[index] = wheel
              }}
            >
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.31, 0.31, 0.25, 18]} />
                <meshStandardMaterial color={wheelColor} roughness={0.68} />
              </mesh>
              <mesh position={[0, x > 0 ? -0.128 : 0.128, 0]}>
                <cylinderGeometry args={[0.205, 0.205, 0.023, 16]} />
                <meshStandardMaterial color="#cec6b3" roughness={0.44} metalness={0.4} />
              </mesh>
              <mesh position={[0, x > 0 ? -0.14 : 0.14, 0]}>
                <cylinderGeometry args={[0.167, 0.167, 0.009, 16]} />
                <meshStandardMaterial color="#574e61" metalness={0.48} roughness={0.47} />
              </mesh>
              <mesh position={[0, x > 0 ? -0.15 : 0.15, 0]}>
                <cylinderGeometry args={[0.069, 0.069, 0.028, 8]} />
                <meshStandardMaterial color="#c7ad91" metalness={0.5} roughness={0.6} />
              </mesh>
              {[0, 1, 2, 3].map((spoke) => (
                <mesh
                  key={spoke}
                  position={[0, x > 0 ? -0.151 : 0.151, 0]}
                  rotation={[0, (spoke * Math.PI) / 4, 0]}
                >
                  <boxGeometry args={[0.361, 0.011, 0.039]} />
                  <meshStandardMaterial color="#bba99a" metalness={0.38} roughness={0.42} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      ))}

      {[-0.86, 0.86].map((x, index) => (
        <mesh key={x} position={[x, skidRayY, 0]} renderOrder={6}>
          <primitive attach="geometry" object={skidRayGeometry} />
          <meshBasicMaterial
            ref={(material) => {
              skidMaterialRefs.current[index] = material
            }}
            color={dreamPalette.carGlow}
            depthTest={false}
            depthWrite={false}
            side={DoubleSide}
            transparent
            opacity={0}
          />
        </mesh>
      ))}
    </group>
  )
}
