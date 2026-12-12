import { useEffect, useMemo, useRef } from "react"

import { useFrame } from "@react-three/fiber"
import { LinearFilter, TextureLoader } from "three"
import type { Group } from "three"

import { SkyApparitions } from "@/game/apparitions"
import { useRoadWorld } from "@/game/roadWorld"
import { useGameStore } from "@/game/useGameStore"

const imageEyeTextureSrc = "/image/eyes-edit.png"

export function SkyEyes() {
  const world = useRoadWorld()
  const eyeRefs = useRef<Array<Group | null>>([])
  const apparitions = useMemo(() => new SkyApparitions(), [])
  const eyeTexture = useMemo(() => {
    const texture = new TextureLoader().load(imageEyeTextureSrc)
    texture.minFilter = LinearFilter
    texture.magFilter = LinearFilter
    return texture
  }, [])

  useEffect(() => {
    return () => {
      eyeTexture.dispose()
    }
  }, [eyeTexture])

  useFrame((state) => {
    const elapsed = world.elapsed
    const eyes = apparitions.update(
      elapsed,
      useGameStore.getState().integrity,
      world.vehicleX,
      world.vehicleZ,
    )
    for (const eye of eyes) {
      const group = eyeRefs.current[eye.index]
      if (!group) continue
      group.visible = eye.visible
      if (!eye.visible) continue
      group.position.set(eye.x - world.origin.x, eye.y, eye.z - world.origin.z)
      group.scale.set(eye.size, eye.size * 0.48, 1)
      group.lookAt(state.camera.position)
      group.rotation.z += Math.sin(elapsed * 0.13 + eye.index) * 0.025
    }
  })

  return (
    <group>
      {apparitions.eyes.map((eye, index) => (
        <group
          key={`eye-${index}`}
          name={`sky-eye-${index}`}
          ref={(node) => {
            eyeRefs.current[index] = node
          }}
          visible={false}
        >
          <mesh>
            <planeGeometry args={[1, 0.58]} />
            <meshBasicMaterial
              alphaTest={0.08}
              color="#ffd7dc"
              depthWrite={false}
              opacity={eye.opacity}
              transparent
            >
              <primitive attach="map" object={eyeTexture} />
            </meshBasicMaterial>
          </mesh>
        </group>
      ))}
    </group>
  )
}
