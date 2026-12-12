import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

import { useFrame } from "@react-three/fiber"
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Shape,
} from "three"
import type { Group, InstancedMesh, Material, Texture } from "three"

import type { EnvironmentPart } from "@/game/environment"
import { environmentTileSize } from "@/game/environment"
import { dreamPalette } from "@/game/gameConfig"
import { useRoadWorld } from "@/game/roadWorld"

function createDuneGeometry() {
  const geometry = new BufferGeometry()
  const positions = [-0.14, 1, 0]
  const indices: number[] = []
  const uvs = [0.36, 0.5]
  const segments = 16
  const rings = 6
  for (let ring = 1; ring <= rings; ring += 1) {
    const r = ring / rings
    for (let segment = 0; segment < segments; segment += 1) {
      const angle = (segment * Math.PI * 2) / segments
      const edge = 1 + 0.1 * Math.sin(angle * 3) + 0.06 * Math.cos(angle * 5)
      const height = Math.cos((r * Math.PI) / 2) ** 2 * (1 + 0.12 * Math.sin(angle * 2) * r)
      const x = Math.cos(angle) * r * edge * 0.5 - 0.14 * (1 - r * r)
      const z = Math.sin(angle) * r * edge * 0.5
      positions.push(x, height, z)
      uvs.push(x + 0.5, z + 0.5)
      const current = 1 + (ring - 1) * segments + segment
      const next = 1 + (ring - 1) * segments + ((segment + 1) % segments)
      if (ring === 1) indices.push(0, next, current)
      else
        indices.push(current - segments, next, current, current - segments, next - segments, next)
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function createArch() {
  const shape = new Shape()
  shape.moveTo(-0.5, -0.5)
  shape.lineTo(-0.42, -0.5)
  shape.bezierCurveTo(-0.42, 0.57, 0.42, 0.57, 0.42, -0.5)
  shape.lineTo(0.5, -0.5)
  shape.lineTo(0.5, 0.5)
  shape.lineTo(-0.5, 0.5)
  shape.closePath()
  return shape
}

function createArchGeometry() {
  return new ExtrudeGeometry(createArch(), { depth: 1, bevelEnabled: false, curveSegments: 12 })
    .translate(0, 0, -0.5)
    .rotateY(Math.PI / 2)
}

// Fade distant rooflines into the directional sky before solid fog can mask the ridges.
function dissolveIntoSky(shader: Parameters<Material["onBeforeCompile"]>[0]) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <fog_fragment>",
    `
    #ifdef USE_FOG
      float screenNoise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
      if (screenNoise < smoothstep(fogFar*.53, fogFar*.97, vFogDepth)) discard;
    #endif
    #include <fog_fragment>
  `,
  )
}

function createLandscapeAssets(sand: Texture) {
  const box = new BoxGeometry()
  const solid = new MeshStandardMaterial({ roughness: 0.94, flatShading: true })
  const dune = new MeshStandardMaterial({ roughness: 0.94, map: sand })
  const light = new MeshBasicMaterial({ toneMapped: false })
  for (const material of [solid, dune, light]) material.onBeforeCompile = dissolveIntoSky
  return {
    box: { geometry: box, material: solid },
    column: { geometry: new CylinderGeometry(0.5, 0.5, 1, 8), material: solid },
    stone: { geometry: new DodecahedronGeometry(0.55, 0), material: solid },
    dune: { geometry: createDuneGeometry(), material: dune },
    arch: { geometry: createArchGeometry(), material: solid },
    light: { geometry: box, material: light },
  }
}

interface LandscapeBatch {
  shape: EnvironmentPart["shape"]
  parts: EnvironmentPart[]
}

function PartBatch({
  assets,
  shape,
  parts,
  anchorX,
  anchorZ,
}: LandscapeBatch & {
  assets: ReturnType<typeof createLandscapeAssets>
  anchorX: number
  anchorZ: number
}) {
  const meshRef = useRef<InstancedMesh>(null)
  const { geometry, material } = assets[shape]
  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const transform = new Object3D()
    const color = new Color()
    parts.forEach((part, index) => {
      transform.position.set(part.x - anchorX, part.y, part.z - anchorZ)
      const tilt = part.tilt ?? 0
      transform.rotation.set(tilt, part.heading, part.roll ?? 0, "YXZ")
      transform.scale.set(part.width, part.height, part.depth)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
      mesh.setColorAt(index, color.set(part.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [anchorX, anchorZ, parts])
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, parts.length]}
      receiveShadow
      castShadow={shape !== "dune" && shape !== "light"}
      name={`landscape-${shape}`}
    />
  )
}

export function WorldEnvironment({ sand }: { sand: Texture }) {
  const world = useRoadWorld()
  const groupRef = useRef<Group>(null)
  const [revision, setRevision] = useState(world.environment.revision)
  const assets = useMemo(() => createLandscapeAssets(sand), [sand])
  useEffect(
    () => () => {
      const resources = new Set(
        Object.values(assets).flatMap(({ geometry, material }) => [geometry, material]),
      )
      for (const resource of resources) resource.dispose()
    },
    [assets],
  )
  const snapshot = useMemo(() => {
    // Keep batches small enough for the camera and shadow frusta to skip whole neighbourhoods.
    const batches = new Map<string, LandscapeBatch>()
    for (const tile of world.environment.tiles.values()) {
      for (const part of tile.parts) {
        const key = `${tile.region}:${part.shape}`
        const batch = batches.get(key)
        if (batch) batch.parts.push(part)
        else batches.set(key, { shape: part.shape, parts: [part] })
      }
    }
    return {
      revision,
      anchorX: world.environment.centerX * environmentTileSize,
      anchorZ: world.environment.centerZ * environmentTileSize,
      groups: [...batches],
    }
  }, [world, revision])
  useFrame(() => {
    if (snapshot.revision !== world.environment.revision) setRevision(world.environment.revision)
    groupRef.current?.position.set(
      snapshot.anchorX - world.origin.x,
      0,
      snapshot.anchorZ - world.origin.z,
    )
  })
  return (
    <group name="world-environment">
      <mesh
        position={[0, -0.14, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        name="continuous-ground"
      >
        <planeGeometry
          args={[1600, 1600]}
          onUpdate={(geometry) => {
            // A 32 m repeat divides the 128 m origin shift exactly.
            const uv = geometry.getAttribute("uv")
            for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 2) * 50, i < 2 ? 50 : 0)
          }}
        />
        <meshStandardMaterial color={dreamPalette.sand} map={sand} roughness={1} />
      </mesh>
      <group ref={groupRef}>
        {snapshot.groups.map(([key, { shape, parts }]) => (
          <PartBatch
            key={key}
            assets={assets}
            shape={shape}
            parts={parts}
            anchorX={snapshot.anchorX}
            anchorZ={snapshot.anchorZ}
          />
        ))}
      </group>
    </group>
  )
}
