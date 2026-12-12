import { useEffect, useMemo } from "react"
import type { RefObject } from "react"

import { CanvasTexture, SRGBColorSpace } from "three"
import type { Group } from "three"

import { resolveDesertGroundHeight } from "@/game/desertTerrain"
import { sceneryConfig, trackConfig } from "@/game/gameConfig"

import { ModelDetails } from "../ModelDetails"

import { createSideSceneryItems } from "./shared"
import { useWorldScenery } from "./useWorldScenery"

interface RoadSignsProps {
  distanceRef: RefObject<number>
}

interface SignNodeProps {
  index: number
  nodeRef: (node: Group | null) => void
}

const { roadSigns } = sceneryConfig

const legends = ["EXIT 00", "HOME", "MOTEL", "LAST EXIT", "NO END"]
const arrows = [1, -1]
const border = "#f6efce"

function createPlate(index: number) {
  const warning = index % 2 === 1
  const canvas = document.createElement("canvas")
  canvas.width = warning ? 192 : 512
  canvas.height = 192
  const ctx = canvas.getContext("2d")
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  if (!ctx) return texture
  ctx.fillStyle = warning ? "#ffb843" : "#225855"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = warning ? "#2e2231" : border
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(8, 8, canvas.width - 16, 176, 12)
  ctx.stroke()
  ctx.lineJoin = "round"
  if (warning) {
    ctx.translate(96, 96)
    ctx.rotate(-Math.PI / 4)
    ctx.scale(index % 4 === 1 ? 1 : -1, 1)
    ctx.beginPath()
    ctx.moveTo(-34, 64)
    ctx.lineTo(-34, -21)
    ctx.bezierCurveTo(-34, -76, 37, -76, 37, -21)
    ctx.lineTo(37, 14)
    ctx.lineWidth = 17
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(8, 6)
    ctx.lineTo(37, 52)
    ctx.lineTo(66, 6)
    ctx.fillStyle = "#2e2231"
    ctx.fill()
    ctx.resetTransform()
  } else {
    ctx.fillStyle = border
    ctx.beginPath()
    ctx.moveTo(390, 139)
    ctx.lineTo(466, 56)
    ctx.lineTo(401, 56)
    ctx.moveTo(466, 56)
    ctx.lineTo(466, 121)
    ctx.lineWidth = 17
    ctx.stroke()
  }
  for (const side of arrows) {
    for (const y of [18, 174]) {
      ctx.fillStyle = "#938984"
      ctx.fillRect(((canvas.width - 36) * (side + 1)) / 2 + 16, y - 2, 5, 5)
    }
  }
  for (let i = 0; i < 1450; i++) {
    ctx.fillStyle = i % 3 ? "#37223835" : "#ecd5a54a"
    ctx.fillRect((i * 411.37) % canvas.width, (i * i * 137.17) % 192, i % 19 === 0 ? 12 : 2, 2)
  }
  return texture
}

function SignNode({ index, nodeRef }: SignNodeProps) {
  const warning = index % 2 === 1
  const plate = useMemo(() => createPlate(index), [index])
  useEffect(() => {
    let active = true
    if (!warning) {
      const font = "700 76px Liminal-Drift-UI"
      void document.fonts.load(font).then((faces) => {
        const ctx = plate.image.getContext("2d")
        if (!active || !faces.length || !ctx) return
        ctx.font = font
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillStyle = border
        ctx.fillText(legends[(index / 2) % legends.length] ?? "EXIT", 196, 96, 312)
        plate.needsUpdate = true
      })
    }
    return () => {
      active = false
      plate.dispose()
    }
  }, [index, plate, warning])

  const width = warning ? 1.58 : 3.93
  const height = warning ? 1.58 : 1.47
  const posts = warning ? [0] : [-1.36, 1.36]
  return (
    <group ref={nodeRef} name={`road-sign-${index}`}>
      {posts.map((x) => (
        <group key={x} position={[x, 0, -0.132]}>
          <mesh castShadow receiveShadow position={[0, -1.07, 0]}>
            <boxGeometry args={[0.124, 2.81, 0.138]} />
            <meshStandardMaterial color="#777382" roughness={0.7} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, -2.396, 0]}>
            <boxGeometry args={[0.468, 0.17, 0.432]} />
            <meshStandardMaterial color="#b29688" />
          </mesh>
        </group>
      ))}
      <ModelDetails
        parts={[
          ...posts.flatMap((x): Parameters<typeof ModelDetails>[0]["parts"] => [
            { position: [x, -1.94, -0.132], size: [0.176, 0.722, 0.183], color: "#382c3a" },
            { position: [x, -1.77, -0.132], size: [0.181, 0.16, 0.192], color: "#ffc557" },
          ]),
          ...arrows.map((side): Parameters<typeof ModelDetails>[0]["parts"][number] => ({
            position: [0, side * 0.36, -0.216],
            size: [width * 0.79, 0.073, 0.086],
            color: "#584444",
          })),
        ]}
      />
      <group rotation={[0, 0, (warning ? Math.PI / 4 : 0) + 0.035 * Math.sin(index * 19)]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width, height, 0.13]} />
          <meshStandardMaterial color="#928484" metalness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.069]} userData={{ isDecoration: true }}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial
            map={plate}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-2}
          />
        </mesh>
      </group>
    </group>
  )
}

export function RoadSigns({ distanceRef }: RoadSignsProps) {
  const signs = useMemo(() => createSideSceneryItems(roadSigns.count), [])
  const setSignRef = useWorldScenery({
    isSolid: true,
    cycleDistance: roadSigns.cycleDistance,
    distanceRef,
    items: signs,
    originDistance: ({ index }) => roadSigns.originStart + index * roadSigns.spacing,
    update: ({ item, node, z }) => {
      const { index, side } = item
      const x =
        side *
        (trackConfig.roadHalfWidth +
          roadSigns.baseSideOffset +
          (index % roadSigns.sideBandCount) * roadSigns.sideBandOffset)
      const groundY = resolveDesertGroundHeight(x, -z)

      node.position.set(x, groundY + 2.48, z)
      node.rotation.set(0, side > 0 ? -roadSigns.yaw : roadSigns.yaw, 0)
    },
  })

  return (
    <>
      {signs.map(({ index }) => (
        <SignNode
          key={index}
          index={index}
          nodeRef={(node) => {
            setSignRef(index, node)
          }}
        />
      ))}
    </>
  )
}
