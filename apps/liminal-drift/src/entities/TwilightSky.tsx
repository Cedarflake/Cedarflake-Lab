import { useEffect, useMemo } from "react"

import { useFrame } from "@react-three/fiber"
import { BackSide, DataTexture, LinearFilter, RedFormat, RepeatWrapping } from "three"

import { useRoadWorld } from "@/game/roadWorld"

// One periodic noise field for the high cirrus, low cloud bank and distant ridges.
function createNoise() {
  let seed = 113
  const bytes = Uint8Array.from({ length: 256 * 256 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 24
  })
  const texture = new DataTexture(bytes, 256, 256, RedFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const vertexShader = `
  varying vec3 direction;
  void main() {
    direction = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
    gl_Position = clip.xyww;
  }
`

const fragmentShader = `
  varying vec3 direction;
  uniform sampler2D field;
  uniform float elapsed;

  float grain(vec2 uv) {
    return texture2D(field, (uv + .5) / 256.).r;
  }

  float wisps(vec2 uv) {
    mat2 turn = mat2(1.68, 1.24, -1.24, 1.68);
    float v = 0.;
    float a = .48;
    for(int i=0;i<6;i++) {
      v += a * grain(uv);
      uv = turn * uv + 37.;
      a *= .52;
    }
    return v;
  }

  void main() {
    vec3 ray = normalize(direction);
    vec3 sun = normalize(vec3(-.365, .167, -1.));
    float y = max(0., ray.y);
    float r = distance(sun, ray);
    float warmth = exp(-2.35 * r);
    vec3 sky = mix(vec3(1.,.655,.56),vec3(.66,.47,.68),smoothstep(.012,.19,y));
    sky = mix(sky,vec3(.115,.16,.365),smoothstep(.126,.425,y));
    sky += vec3(1.,.52,.23) * (.28 * warmth + .55 * exp(-14. * r));

    if (r < .1075) {
      vec2 disc = (ray.xy - sun.xy) * 9.3;
      float maria = smoothstep(.37,.68,wisps(disc * 3.1 + 44.));
      vec3 moon = vec3(1.2,1.04,.808) - vec3(.09,.19,.18) * maria;
      sky = mix(sky,moon,1.-smoothstep(.106,.1075,r));
    }

    vec2 plane = ray.xz / (y + .045);
    vec2 drift = vec2(elapsed * .024, 0.);
    float veil = wisps(plane * vec2(2.4,4.) + drift + 112.);
    sky += vec3(.32,.21,.16) * smoothstep(.45,.84,veil) * smoothstep(.05,.24,y);
    vec2 uv = plane * 1.35 + drift;
    float cloud = wisps(uv + .85 * veil);
    float cover = smoothstep(.494,.617,cloud) * smoothstep(.015,.082,y);
    vec3 edge = vec3(1.,.655,.54) + vec3(.3,.29,.13)*warmth;
    vec3 shade = mix(vec3(.69,.365,.54),vec3(.135,.14,.34),smoothstep(.04,.36,y));
    vec3 bank = mix(edge,shade,smoothstep(.485,.655,cloud + .033 * veil));
    sky = mix(sky,bank,cover * (.96 - .48 * warmth));
    sky += vec3(.28,.105,.045) * exp(-24. * abs(r - .106));

    if (y < .125) {
      vec2 azimuth = normalize(ray.xz);
      float farRidge = .012 + .11 * pow(wisps(azimuth * 9. + 17.), 1.65);
      float nearRidge = .005 + .071 * pow(wisps(azimuth * 13. + 93.), 1.45);
      sky = mix(sky,vec3(.61,.37,.53) + .27 * warmth,1. - smoothstep(farRidge,farRidge+.0015,y));
      sky = mix(sky,vec3(.42,.29,.49) + .19 * warmth,1. - smoothstep(nearRidge,nearRidge+.0015,y));
    }
    sky = mix(vec3(.949,.667,.627),sky,smoothstep(.0,.047,y));
    gl_FragColor = vec4(sky,1.);
  }
`

export function TwilightSky() {
  const world = useRoadWorld()
  const uniforms = useMemo(() => ({ field: { value: createNoise() }, elapsed: { value: 0 } }), [])
  useEffect(() => () => uniforms.field.value.dispose(), [uniforms])
  useFrame(() => {
    uniforms.elapsed.value = world.elapsed
  })

  return (
    <mesh frustumCulled={false} renderOrder={10} name="twilight-sky">
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  )
}
