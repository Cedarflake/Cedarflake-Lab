import { useEffect, useMemo, useRef, useState } from "react"

import { PerspectiveCamera as DreiPerspectiveCamera } from "@react-three/drei"
import { Canvas, useFrame } from "@react-three/fiber"
import { PerspectiveCamera as ThreePerspectiveCamera } from "three"
import type { DirectionalLight, Group } from "three"

import { BoostGates } from "@/entities/BoostGates"
import { CarMotionTrail } from "@/entities/CarMotionTrail"
import { Checkpoints } from "@/entities/Checkpoints"
import { DreadAtmosphere } from "@/entities/DreadAtmosphere"
import { DreamObjects } from "@/entities/DreamObjects"
import { MemoryShards } from "@/entities/MemoryShards"
import { PlayerCar } from "@/entities/PlayerCar"
import { SkyEyes } from "@/entities/SkyEyes"
import { createAsphalt, createSand } from "@/entities/surfaces"
import { Track } from "@/entities/Track"
import { TwilightSky } from "@/entities/TwilightSky"
import { WorldEnvironment } from "@/entities/WorldEnvironment"
import type { DebugMode } from "@/game/debugMode"
import { resolveDesertGroundHeight } from "@/game/desertTerrain"
import { DrivingSimulation } from "@/game/drivingSimulation"
import type { DrivingEvent } from "@/game/drivingSimulation"
import { environmentFogEnd } from "@/game/environment"
import {
  createVisibleBoostGates,
  createVisibleCheckpoints,
  createVisibleMemoryShards,
  createVisibleObstacles,
} from "@/game/generation"
import { chaseCamera, dreamPalette, trackConfig } from "@/game/gameConfig"
import { clamp, lerp } from "@/game/number"
import { createRoadWorld, RoadWorldContext } from "@/game/roadWorld"
import { createRoadSeed, roadChunkLength } from "@/game/trackPath"
import { useGameStore } from "@/game/useGameStore"
import { useInputStore } from "@/game/useInputStore"

interface LiminalRacerSceneProps {
  debugMode: DebugMode
  onReady?: () => void
}

function SceneReadyNotifier({ onReady }: { onReady: () => void }) {
  const hasNotified = useRef(false)
  useFrame(() => {
    if (hasNotified.current) return
    hasNotified.current = true
    onReady()
  })
  return null
}

function handleDrivingEvent(event: DrivingEvent) {
  const store = useGameStore.getState()
  switch (event.kind) {
    case "score":
      store.addScore(event.points, event.event)
      break
    case "damage":
      store.damage(event.amount)
      break
    case "repair":
      store.repair(event.amount)
      break
    case "charge":
      store.addDriftCharge(event.amount)
      break
    case "cash-out":
      store.cashOutDrift()
      break
    case "road-end":
      store.endAtRoadBoundary()
      break
    case "impact":
      store.registerScreenImpact()
      break
  }
  return useGameStore.getState().status === "running"
}

function createSurfaces() {
  return { asphalt: createAsphalt(), sand: createSand() }
}

interface RacerWorldProps {
  debugMode: DebugMode
  runId: number
  surfaces: ReturnType<typeof createSurfaces>
}

function RacerWorld({ debugMode, runId, surfaces }: RacerWorldProps) {
  const world = useMemo(() => createRoadWorld(createRoadSeed()), [])
  const simulation = useMemo(
    () =>
      new DrivingSimulation(world.road, () => [
        ...world.environment.solids,
        ...[...world.scenerySolids.values()].flat(),
      ]),
    [world],
  )
  const carRef = useRef<Group>(null)
  const lightRef = useRef<DirectionalLight>(null)
  const distanceRef = useRef(0)
  const travelledRef = useRef(0)
  const elapsedTimeRef = useRef(0)
  const steeringRef = useRef(0)
  const skidIntensityRef = useRef(0)
  const shardEffectsRef = useRef(simulation.collectedShards)
  const shardIdsRef = useRef(new Set<string>())
  const cameraHeadingRef = useRef(0)
  const lastTelemetryRef = useRef(-1)
  const worldWindowRef = useRef(0)
  const [worldDistance, setWorldDistance] = useState(0)
  const visible = useMemo(
    () => ({
      obstacles: debugMode.noObstacles ? [] : createVisibleObstacles(worldDistance, 120),
      boosts: createVisibleBoostGates(worldDistance, 120),
      checkpoints: createVisibleCheckpoints(worldDistance, 120),
      shards: createVisibleMemoryShards(worldDistance, 120),
    }),
    [debugMode.noObstacles, worldDistance],
  )

  useFrame(({ camera }, delta) => {
    const state = useGameStore.getState()
    // Canvas can commit its new world after the DOM has already restarted the run.
    if (state.runId !== runId || state.status === "paused") return
    const status = state.status
    const dt = Math.min(delta, 0.1)
    const vehicle = simulation.vehicle
    if (status === "running") {
      const { keyboardInput, gamepadInput } = useInputStore.getState()
      simulation.advance(
        dt,
        {
          steer: clamp(keyboardInput.steer + gamepadInput.steer, -1, 1),
          throttle: Math.max(keyboardInput.throttle, gamepadInput.throttle),
          brake: Math.max(keyboardInput.brake, gamepadInput.brake),
          isDrifting: keyboardInput.isDrifting || gamepadInput.isDrifting,
        },
        debugMode.noObstacles,
        handleDrivingEvent,
      )
    }
    world.elapsed = simulation.elapsed
    world.isOffRoad = simulation.isOffRoad
    world.distance = simulation.progress
    world.vehicleX = vehicle.x
    world.vehicleZ = vehicle.z
    world.road.ensure(simulation.progress + 1100)
    world.environment.update(vehicle.x, vehicle.z, world.road)
    distanceRef.current = simulation.progress
    travelledRef.current = vehicle.travelled
    elapsedTimeRef.current = simulation.elapsed
    steeringRef.current = vehicle.steering
    skidIntensityRef.current = clamp(Math.abs(vehicle.slipAngle) * 2.4, 0, 1)
    shardIdsRef.current = new Set(simulation.collectedShards.keys())

    const nextOriginX = Math.floor(vehicle.x / 128) * 128
    const nextOriginZ = Math.floor(vehicle.z / 128) * 128
    camera.position.x -= nextOriginX - world.origin.x
    camera.position.z -= nextOriginZ - world.origin.z
    world.origin.x = nextOriginX
    world.origin.z = nextOriginZ
    const x = vehicle.x - world.origin.x
    const z = vehicle.z - world.origin.z
    const groundY = simulation.isOffRoad
      ? resolveDesertGroundHeight(simulation.projection.offset, simulation.projection.distance)
      : 0
    const car = carRef.current
    if (car) {
      car.position.set(x, groundY + 0.59, z)
      car.rotation.set(0, vehicle.heading, 0)
      car.userData = {
        heading: vehicle.heading,
        offset: simulation.projection.offset,
        worldX: vehicle.x,
        worldZ: vehicle.z,
        slipAngle: vehicle.slipAngle,
      }
    }

    const forwardSpeed =
      -vehicle.velocityX * Math.sin(vehicle.heading) - vehicle.velocityZ * Math.cos(vehicle.heading)
    const movementHeading =
      forwardSpeed > 3 ? Math.atan2(-vehicle.velocityX, -vehicle.velocityZ) : vehicle.heading
    const headingDelta = Math.atan2(
      Math.sin(movementHeading - cameraHeadingRef.current),
      Math.cos(movementHeading - cameraHeadingRef.current),
    )
    cameraHeadingRef.current += headingDelta * (1 - Math.exp(-dt * 3.5))
    const heading = cameraHeadingRef.current
    const back = chaseCamera.distance + vehicle.speed * 0.035
    const blend = status === "ready" ? 1 : 1 - Math.exp(-dt * 7)
    camera.position.x = lerp(camera.position.x, x + Math.sin(heading) * back, blend)
    camera.position.y = lerp(camera.position.y, chaseCamera.height + vehicle.speed * 0.012, blend)
    camera.position.z = lerp(camera.position.z, z + Math.cos(heading) * back, blend)
    camera.lookAt(
      x - Math.sin(heading) * chaseCamera.focus,
      1,
      z - Math.cos(heading) * chaseCamera.focus,
    )
    if (camera instanceof ThreePerspectiveCamera) {
      camera.fov = lerp(
        camera.fov,
        chaseCamera.fov + Math.min(vehicle.speed / trackConfig.maxSpeed, 1.2) * 5,
        blend,
      )
      camera.updateProjectionMatrix()
    }
    const light = lightRef.current
    if (light) {
      light.position.set(x - 46, 43, z - 73)
      light.target.position.set(x, 0, z)
      light.target.updateMatrixWorld()
    }
    const windowDistance = Math.floor(simulation.progress / roadChunkLength) * roadChunkLength
    if (windowDistance !== worldWindowRef.current) {
      worldWindowRef.current = windowDistance
      setWorldDistance(windowDistance)
    }
    if (simulation.elapsed - lastTelemetryRef.current >= 0.1) {
      lastTelemetryRef.current = simulation.elapsed
      const bend = world.road.sample(simulation.projection.distance + 45).curvature
      const currentBend = simulation.projection.curvature
      const activeBend = Math.abs(currentBend) > Math.abs(bend) ? currentBend : bend
      useGameStore.getState().setTelemetry({
        speed: vehicle.speed,
        distance: simulation.progress,
        roadOffset: simulation.projection.offset,
        reverseDarkness: simulation.reverseDarkness,
        roadHint: simulation.isOffRoad
          ? "Off road · steer back"
          : activeBend < -0.002
            ? "Right bend · ease off"
            : activeBend > 0.002
              ? "Left bend · ease off"
              : "Open road",
      })
    }
  }, -1)

  return (
    <RoadWorldContext.Provider value={world}>
      <DreiPerspectiveCamera
        makeDefault
        position={[0, chaseCamera.height, chaseCamera.distance]}
        fov={chaseCamera.fov}
        near={0.5}
        far={420}
      />
      <color attach="background" args={[dreamPalette.fog]} />
      <fog attach="fog" args={[dreamPalette.fog, 16, environmentFogEnd]} />
      <hemisphereLight color="#b9bcff" groundColor="#dc89a5" intensity={1.65} />
      <directionalLight
        ref={lightRef}
        castShadow
        color="#ffbf8d"
        position={[-46, 43, -73]}
        intensity={4.2}
        shadow-camera-bottom={-64}
        shadow-camera-top={64}
        shadow-camera-left={-64}
        shadow-camera-right={64}
        shadow-camera-far={240}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-normalBias={0.05}
        shadow-bias={-0.00016}
      />
      <TwilightSky />
      <SkyEyes />
      <DreadAtmosphere />
      <Track distance={worldDistance} asphalt={surfaces.asphalt} />
      <WorldEnvironment sand={surfaces.sand} />
      <BoostGates boostGates={visible.boosts} />
      <MemoryShards
        collectedMemoryShardEffectsRef={shardEffectsRef}
        collectedMemoryShardIdsRef={shardIdsRef}
        elapsedTimeRef={elapsedTimeRef}
        memoryShards={visible.shards}
      />
      <DreamObjects distanceRef={distanceRef} obstacles={visible.obstacles} />
      <Checkpoints checkpoints={visible.checkpoints} />
      <CarMotionTrail vehicle={simulation.vehicle} />
      <PlayerCar
        carRef={carRef}
        distanceRef={travelledRef}
        skidIntensityRef={skidIntensityRef}
        steeringRef={steeringRef}
      />
    </RoadWorldContext.Provider>
  )
}

export function LiminalRacerScene({ debugMode, onReady }: LiminalRacerSceneProps) {
  const runId = useGameStore((state) => state.runId)
  const surfaces = useMemo(createSurfaces, [])
  useEffect(
    () => () => {
      surfaces.asphalt.dispose()
      surfaces.sand.dispose()
    },
    [surfaces],
  )
  return (
    <Canvas
      aria-label="Liminal Drift 3D racing scene"
      dpr={1}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      shadows="percentage"
    >
      <RacerWorld key={runId} debugMode={debugMode} runId={runId} surfaces={surfaces} />
      {onReady ? <SceneReadyNotifier onReady={onReady} /> : null}
    </Canvas>
  )
}
