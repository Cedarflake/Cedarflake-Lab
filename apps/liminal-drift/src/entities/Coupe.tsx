import { useEffect, useMemo, useRef } from "react"

import { useFrame } from "@react-three/fiber"
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
} from "three"
import type { MeshBasicMaterial } from "three"

import { dreamPalette } from "@/game/gameConfig"
import { useInputStore } from "@/game/useInputStore"

import { ModelDetails } from "./ModelDetails"

type Point = [number, number, number]
type Trim = Parameters<typeof ModelDetails>[0]["parts"]

export const axleZ = 1.045
const paint = dreamPalette.car
const rubber = "#201c2a"
const chrome = "#d2c6c9"
const sides = [-1, 1]

function createCoachwork() {
  const positions: number[] = []
  const colors: number[] = []
  const color = new Color()
  function panel(a: Point, b: Point, c: Point, d: Point, start: string, end = start) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d)
    for (const tone of [start, start, end, start, end, end]) {
      color.set(tone)
      colors.push(color.r, color.g, color.b)
    }
  }

  // Transverse sections let the shoulders flare over open wheel wells.
  const section = (z: number, side: number) => {
    const offset = Math.abs(Math.abs(z) - axleZ)
    const arch = Math.sqrt(Math.max(0, 0.36 ** 2 - offset ** 2))
    const width = 0.908 + arch * 0.215 - Math.max(0, Math.abs(z) - 1.4) * 0.48
    const height = 0.304 + 0.04 * z - Math.max(0, -z - 0.8) * 0.135
    return [
      [side * (width - 0.024), -0.28 + arch, z],
      [side * width, 0.106, z],
      [side * (width - 0.017), height - 0.055, z],
      [side * (width - 0.11), height + 0.012, z],
      [0, height + 0.033, z],
    ] as const satisfies readonly Point[]
  }
  const stations = [-1.52]
  for (const side of sides) {
    for (let i = 0; i <= 10; i++) stations.push(side * axleZ - 0.36 * Math.cos((i * Math.PI) / 10))
  }
  stations.push(1.52)
  for (const side of sides) {
    let prev = section(-1.52, side)
    for (const z of stations.slice(1)) {
      const next = section(z, side)
      panel(prev[0], prev[1], next[1], next[0], "#4a4350")
      panel(prev[1], prev[2], next[2], next[1], paint)
      panel(prev[2], prev[3], next[3], next[2], "#fff2d7")
      panel(prev[3], prev[4], next[4], next[3], paint)
      prev = next
    }
    for (const end of [-1.52, 1.52]) {
      const [bottom, belt, crease, shoulder, center] = section(end, side)
      const lower: Point = [0, bottom[1], end]
      panel(bottom, belt, crease, lower, paint)
      panel(crease, shoulder, center, lower, paint)
    }
    const edge = (x: number, y: number, z: number): Point => [side * x, y, z]
    const front = edge(0.798, 0.286, -1.02)
    const back = edge(0.809, 0.372, 1.04)
    const topFront = edge(0.63, 0.776, -0.41)
    const topBack = edge(0.64, 0.788, 0.364)
    panel(front, back, topBack, topFront, "#242439", "#777b9c")
    panel(front, edge(0.79, 0.3, -0.945), edge(0.632, 0.774, -0.34), topFront, paint)
    panel(
      edge(0.812, 0.364, 0.663),
      edge(0.812, 0.372, 1.04),
      edge(0.644, 0.788, 0.364),
      edge(0.644, 0.785, 0.224),
      paint,
    )
    panel(
      edge(0.815, 0.34, 0.052),
      edge(0.815, 0.34, 0.126),
      edge(0.646, 0.789, 0.11),
      edge(0.646, 0.789, 0.034),
      rubber,
    )
    panel(topFront, topBack, edge(0.56, 0.816, 0.324), edge(0.55, 0.807, -0.359), paint)
    panel(
      edge(0.55, 0.807, -0.359),
      edge(0.56, 0.816, 0.324),
      [0, 0.839, 0.326],
      [0, 0.837, -0.36],
      paint,
    )
    for (const [lower, upper, base, ridge] of [
      [back, topBack, 0.398, 0.839],
      [front, topFront, 0.29, 0.837],
    ] as const) {
      const inset = lower[2] > 0 ? 0.104 : 0.052
      const bottom = edge(Math.abs(lower[0]) - inset, base, lower[2])
      const top = edge(Math.abs(upper[0]) - 0.059, ridge - 0.032, upper[2])
      panel(lower, bottom, top, upper, paint)
      panel(bottom, [0, base, lower[2]], [0, ridge - 0.032, upper[2]], top, "#171629", "#9392c1")
      const rear = upper[2] > 0
      const roofCorner: Point = rear ? edge(0.56, 0.816, 0.324) : edge(0.55, 0.807, -0.359)
      const roofCenter: Point = rear ? [0, 0.839, 0.326] : [0, 0.837, -0.36]
      panel(upper, top, roofCenter, roofCorner, paint)
      panel(top, [0, ridge - 0.032, upper[2]], roofCenter, roofCenter, paint)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function createTrim() {
  const parts: Trim = []
  const moulding = (position: Point, size: Point, color: string, rotation?: Point) =>
    parts.push(rotation ? { position, size, color, rotation } : { position, size, color })
  moulding([0, -0.085, 0], [1.4, 0.49, 3.02], rubber)
  moulding([0, 0.074, 1.49], [1.71, 0.602, 0.073], paint)
  moulding([0, 0.148, 1.535], [1.72, 0.275, 0.064], rubber)
  moulding([0, 0.32, 1.534], [1.726, 0.059, 0.068], paint)
  moulding([0, -0.097, 1.504], [1.846, 0.162, 0.214], "#403342")
  moulding([0, -0.048, 1.604], [1.81, 0.022, 0.027], chrome)
  moulding([0, -0.218, 1.488], [1.71, 0.108, 0.15], paint)
  moulding([0, 0.141, 1.572], [0.44, 0.188, 0.025], "#806e70")
  moulding([0, 0.141, 1.587], [0.397, 0.145, 0.012], "#f8d9aa")
  for (let i = 0; i < 6; i++) {
    moulding([(i - 2.5) * 0.049, 0.135, 1.596], [i % 3 === 0 ? 0.019 : 0.032, 0.068, 0.008], rubber)
  }
  moulding([0, 0.429, 1.415], [1.798, 0.056, 0.144], rubber, [-0.14, 0, 0])
  moulding([0, 0.459, 1.415], [1.81, 0.024, 0.145], paint, [-0.14, 0, 0])
  moulding([0, 0.399, 1.061], [1.47, 0.03, 0.065], rubber)
  moulding([0, 0.814, 0.365], [1.237, 0.045, 0.098], paint)
  for (let i = 1; i < 7; i++) {
    const t = i / 7
    moulding(
      [0, 0.814 - 0.409 * t, 0.374 + 0.676 * t],
      [1.162 + 0.248 * t, 0.013, 0.016],
      "#443044",
      [-0.54, 0, 0],
    )
  }
  moulding([0, 0.469, 0.974], [0.36, 0.043, 0.033], "#b12c37")
  moulding([-0.59, 0.679, 1.181], [0.014, 0.592, 0.014], rubber, [0.35, 0, 0])
  moulding([0, -0.045, -1.516], [1.728, 0.383, 0.079], paint)
  moulding([0, -0.162, -1.52], [1.829, 0.161, 0.191], rubber)
  moulding([0, 0.028, -1.562], [1.611, 0.197, 0.03], rubber)
  for (const y of [-0.019, 0.026, 0.07]) moulding([0, y, -1.582], [0.69, 0.015, 0.016], "#786571")
  moulding([0, -0.152, -1.614], [1.76, 0.018, 0.01], chrome)
  moulding([0, -0.191, -1.606], [0.373, 0.14, 0.026], "#cebba1")
  moulding([0, 0.294, -1.011], [1.513, 0.048, 0.093], rubber, [0.17, 0, 0])
  for (const side of sides) {
    moulding([side * 0.913, -0.187, 0], [0.092, 0.103, 1.33], paint)
    moulding([side * 0.922, 0.113, 0], [0.022, 0.039, 1.49], rubber)
    moulding([side * 0.812, 0.342, 0.012], [0.028, 0.042, 1.965], chrome, [-0.043, 0, 0])
    moulding([side * 0.916, 0.228, 0.317], [0.025, 0.034, 0.164], rubber)
    moulding([side * 0.877, 0.381, -0.66], [0.2, 0.048, 0.07], rubber, [0, 0, side * 0.35])
    moulding([side * 0.98, 0.438, -0.674], [0.215, 0.122, 0.135], paint)
    moulding([side * 0.98, 0.438, -0.602], [0.181, 0.096, 0.024], rubber)
    moulding([side * 0.98, 0.438, -0.587], [0.15, 0.067, 0.012], "#98add0")
    moulding([side * 0.593, 0.027, -1.582], [0.024, 0.161, 0.044], rubber)
    moulding([side * 0.811, 0.027, -1.57], [0.058, 0.14, 0.043], "#f59935")
    moulding([side * 0.641, -0.239, -1.566], [0.246, 0.089, 0.071], "#f9b863")
    moulding([side * 0.889, 0.201, 0.458], [0.018, 0.149, 0.014], "#856578")
    moulding([side * 0.554, 0.398, 1.392], [0.068, 0.085, 0.116], rubber)
    moulding([side * 0.55, 0.155, 1.566], [0.541, 0.194, 0.021], "#922137")
    moulding([side * 0.793, 0.158, 1.58], [0.069, 0.145, 0.024], "#ffa750")
    moulding([side * 0.329, 0.112, 1.583], [0.083, 0.048, 0.02], "#fff6c6")
    moulding([side * 0.641, -0.247, 1.484], [0.19, 0.152, 0.18], rubber)
  }
  return parts
}

const trim = createTrim()

function createFalloff() {
  const bytes = new Uint8Array(64 * 64 * 4).fill(255)
  for (let i = 0; i < 4096; i++) {
    const radius = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32
    bytes[i * 4 + 3] = Math.round(255 * Math.max(0, 1 - radius * radius) ** 3)
  }
  const texture = new DataTexture(bytes, 64, 64)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function Coupe() {
  const geometry = useMemo(createCoachwork, [])
  const glow = useMemo(createFalloff, [])
  const rearLights = useRef<Array<MeshBasicMaterial | null>>([])
  useEffect(
    () => () => {
      geometry.dispose()
      glow.dispose()
    },
    [geometry, glow],
  )
  useFrame(() => {
    const { keyboardInput, gamepadInput } = useInputStore.getState()
    const braking = Math.max(keyboardInput.brake, gamepadInput.brake)
    for (const light of rearLights.current) {
      if (light) light.opacity = 0.46 + 0.54 * braking
    }
  })

  return (
    <group name="fastback">
      <mesh castShadow>
        <primitive object={geometry} attach="geometry" />
        <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.34} metalness={0.16} />
      </mesh>
      <ModelDetails parts={trim} metalness={0.19} />
      <mesh position={[0, -0.578, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.9, 6.3]} />
        <meshBasicMaterial
          map={glow}
          color="#100d21"
          depthWrite={false}
          transparent
          opacity={0.92}
        />
      </mesh>
      {sides.map((side, index) => (
        <group key={side}>
          <mesh position={[side * 0.589, 0.027, -1.583]}>
            <boxGeometry args={[0.371, 0.139, 0.026]} />
            <meshBasicMaterial color="#ffe3a8" toneMapped={false} />
          </mesh>
          <mesh position={[side * 0.641, -0.256, 1.55]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.063, 0.063, 0.125, 12, 1, true]} />
            <meshStandardMaterial color={chrome} side={DoubleSide} metalness={0.53} />
          </mesh>
          {[0, 1, 2].map((slot) => (
            <mesh key={slot} position={[side * (0.371 + slot * 0.15), 0.181, 1.587]}>
              <boxGeometry args={[0.128, 0.092, 0.024]} />
              <meshBasicMaterial color="#ff3431" toneMapped={false} />
            </mesh>
          ))}
          <mesh position={[side * 0.56, 0.174, 1.611]}>
            <planeGeometry args={[1.27, 0.614]} />
            <meshBasicMaterial
              ref={(node) => {
                rearLights.current[index] = node
              }}
              map={glow}
              blending={AdditiveBlending}
              color="#ff3021"
              depthWrite={false}
              transparent
            />
          </mesh>
          <mesh position={[side * 0.56, -0.575, 1.77]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.54, 2.43]} />
            <meshBasicMaterial
              map={glow}
              blending={AdditiveBlending}
              color="#ff1837"
              opacity={0.24}
              depthWrite={false}
              transparent
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
