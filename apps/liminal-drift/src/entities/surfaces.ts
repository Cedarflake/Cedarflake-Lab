import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three"

import { trackConfig } from "@/game/gameConfig"
import { roadChunkLength } from "@/game/trackPath"

function createSurface(
  width: number,
  height: number,
  sample: (u: number, v: number, noise: number) => number,
) {
  const pixels = new Uint8ClampedArray(width * height * 4)
  let seed = 407
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const intensity = sample((col + 0.5) / width, (row + 0.5) / height, seed / 4294967296 - 0.5)
      const offset = (col + row * width) * 4
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = intensity
      pixels[offset + 3] = 255
    }
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), width, height)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const tau = Math.PI * 2

export function createAsphalt() {
  return createSurface(768, 1024, (u, v, noise) => {
    const row = v * tau
    const x = (u - 0.5) * trackConfig.roadHalfWidth * 2
    const wobble = 0.09 * Math.sin(row) + 0.03 * Math.sin(row * 5)
    const rut = Math.sin(((x + wobble) * tau) / trackConfig.laneWidth)
    const wear = Math.pow(rut, 10) * (23 + 9 * Math.sin(row * 2 + x * 4))
    const aggregate = noise * 72 + 6 * Math.sin(x * 65) + 3 * Math.cos(x * 178 + Math.sin(row))
    const seam = Math.abs(
      Math.sin(((v * roadChunkLength + 0.03 * Math.sin(x * 7) + noise * 0.04) * Math.PI) / 12),
    )
    const split = Math.abs(
      x -
        4.25 -
        0.2 * Math.cos(row * 2) -
        0.08 * Math.sin(row * 13) -
        0.04 * Math.sin(row * 47) -
        noise * 0.09,
    )
    return (
      218 +
      aggregate -
      wear +
      7 * Math.sin(x * 2 + Math.sin(row * 2)) -
      (seam < 0.008 || split < 0.027 ? 56 : 0)
    )
  })
}

export function createSand() {
  return createSurface(512, 512, (u, v, noise) => {
    const drift = Math.sin(tau * (u * 2 + v)) + 0.55 * Math.cos(tau * (u - v * 3))
    const ripple = Math.sin(tau * (u * 12 + v * 38 + 0.63 * drift))
    return 235 + 9 * drift + 5 * ripple + 38 * noise - (noise < -0.483 ? 93 : 0)
  })
}
