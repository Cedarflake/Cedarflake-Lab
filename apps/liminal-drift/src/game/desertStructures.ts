import type { EnvironmentPart } from "./environment"

export type BuildPart = (
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  color: string,
  solid?: boolean,
  shape?: EnvironmentPart["shape"],
  tilt?: number,
  roll?: number,
) => void

const sides = [-1, 1]
const chalk = "#f1d6b6"
const stucco = "#be8e80"
const shadow = "#443348"
const glass = "#28243c"
const lamp = "#ffde96"
const enamel = "#67969e"

function aerial(box: BuildPart, x: number, y: number, z: number) {
  box(x, y + 2.1, z, 0.075, 4.2, 0.075, shadow)
  for (let i = 0; i < 3; i++) {
    box(x, y + 3.9 - i * 0.47, z, 2.6 - i * 0.64, 0.065, 0.073, shadow)
  }
}

export function motel(box: BuildPart, random: () => number) {
  const floors = random() < 0.42 ? 1 : 2
  const height = floors * 3.4
  box(0, height / 2 - 0.14, 0, 21, height, 7, stucco, true)
  box(0, 0.025, 0, 22, 0.33, 10.4, chalk, true)
  box(0, height + 0.25, 0, 22.1, 0.45, 10.36, enamel)
  box(0, height + 0.538, 0, 21.64, 0.13, 10.2, chalk)
  box(6, height + 1.38, -1, 2.26, 1.64, 3.6, stucco)
  aerial(box, 6, height + 2.2, -1)
  for (const side of sides) {
    const z = side * 4.84
    for (let bay = -2; bay <= 2; bay++) {
      const x = bay * 4.07
      box(x - 1.97, height / 2, z, 0.14, height, 0.14, chalk, true)
      for (let floor = 0; floor < floors; floor++) {
        const y = floor * 3.4
        const lit = random() < 0.19
        box(x - 1.08, y + 1.32, side * 3.526, 1.02, 2.31, 0.091, enamel)
        box(x - 1.38, y + 1.21, side * 3.6, 0.096, 0.095, 0.077, lamp)
        box(
          x + 0.722,
          y + 1.64,
          side * 3.548,
          2.09,
          1.65,
          0.108,
          lit ? lamp : glass,
          false,
          lit ? "light" : "box",
        )
        box(x + 0.34, y + 1.64, side * 3.632, 0.065, 1.67, 0.08, chalk)
        box(x + 0.722, y + 0.79, side * 3.657, 2.32, 0.12, 0.32, chalk)
        box(x - 1.08, y + 2.88, side * 3.624, 0.56, 0.128, 0.228, "#ffc28e", false, "light")
      }
    }
    box(10.1, height / 2, z, 0.14, height, 0.14, chalk, true)
    if (floors > 1) {
      box(0, 3.41, side * 4.32, 21.6, 0.22, 1.83, chalk)
      for (const y of [3.88, 4.41]) box(0, y, z, 20.59, 0.057, 0.08, shadow)
    }
  }
  // The beacon is made of separate enamel and luminous tube sections.
  box(-9, height + 1.96, 0, 0.29, 3.11, 0.29, shadow)
  box(-9, height + 4.1, 0, 3.14, 3.14, 0.57, "#ab4354")
  for (const side of sides) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      box(
        -9 + 0.73 * Math.cos(a),
        height + 4.12 + 0.73 * Math.sin(a),
        side * 0.328,
        1.17,
        0.098,
        0.064,
        lamp,
        false,
        "light",
        0,
        a,
      )
    }
  }
}

export function apartments(box: BuildPart, random: () => number) {
  const floors = 4 + Math.floor(random() * 6)
  const height = floors * 3.21
  box(0, height / 2 - 0.14, 0, 13, height, 7, stucco, true)
  box(0, 0.03, 0, 14, 0.34, 8.4, chalk, true)
  box(0, height, 0, 14, 0.42, 8.4, chalk)
  box(-4, height + 1.07, -1, 3, 2.11, 3.5, stucco)
  box(2, height + 1.52, 1, 2.48, 3.05, 2.48, shadow, false, "column")
  box(2, height + 3.09, 1, 2.61, 0.18, 2.61, enamel, false, "column")
  aerial(box, -4, height + 2.13, -1)
  for (const side of sides) {
    box(6.52 * side, height / 2, -1, 0.25, height, 1.44, shadow, true)
    box(6.7 * side, height / 2, -1, 0.1, height, 0.13, enamel)
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * 3.21
      box(0, y + 0.52, side * 3.78, 13.63, 0.215, 0.97, chalk)
      box(0, y + 1.29, side * 4.1, 13.3, 0.083, 0.071, shadow)
      for (let i = -2; i <= 2; i++) {
        const x = i * 2.58
        const lit = random() < 0.095
        box(
          x,
          y + 1.68,
          side * 3.533,
          1.95,
          2.06,
          0.093,
          lit ? lamp : glass,
          false,
          lit ? "light" : "box",
        )
        box(x - 0.384, y + 1.68, side * 3.62, 0.09, 2.06, 0.093, stucco)
        box(x + 1.16, y + 1.68, side * 3.845, 0.146, 3.18, 0.64, stucco)
      }
      box(6.52 * side, y + 1.72, 1.64, 0.16, 1.2, 1.93, glass)
    }
  }
}

export function staircase(box: BuildPart) {
  const count = 38
  const rise = 0.38
  const run = 0.49
  const top = count * rise - 0.14
  const end = (-count * run) / 2
  for (let i = 0; i < count; i++) {
    const y = rise * i - 0.14
    const z = -end - run * (i + 0.5)
    box(0, y - 0.18, z, 3.42, 1.12, run, chalk, y < 2.1)
    if (i % 4 === 0) {
      for (const side of sides) box(side * 1.645, y + 1, z, 0.067, 1.38, 0.067, shadow, y < 1.4)
    }
  }
  for (const side of sides) {
    box(
      side * 1.645,
      top * 0.5 + 1.38,
      0,
      0.091,
      0.088,
      count * Math.hypot(rise, run),
      shadow,
      false,
      "box",
      Math.atan2(rise, run),
    )
  }
  box(0, top - 0.331, end - 1.5, 3.42, 0.662, 3, chalk)
  box(0, top + 2.74, end - 1.78, 2.91, 5.48, 0.34, shadow)
  for (const side of sides) {
    box(0, top + 2.612, end - 1.78 + side * 0.201, 2.55, 5.224, 0.077, "#fff9d8", false, "light")
    box(0.963, top + 2.24, end - 1.78 + side * 0.31, 0.18, 0.19, 0.19, shadow)
  }
}

export function arcade(box: BuildPart) {
  for (const side of sides) {
    box(side * 6, 0.029, 0, 1.5, 0.338, 17, chalk, true)
    for (let i = -2; i <= 2; i++) {
      const z = i * 4
      box(side * 6, 2.67, z, 0.78, 5.34, 0.78, stucco, true, "column")
      box(side * 6, 0.37, z, 1.14, 0.62, 1.14, chalk, true)
      box(side * 6, 5.22, z, 1.06, 0.26, 1.06, chalk)
      if (i < 2) box(side * 6, 6.49, z + 2, 0.78, 2.32, 4, stucco, false, "arch")
    }
    box(side * 6, 7.81, 0, 1.16, 0.32, 16.88, chalk)
  }
  box(0, -0.019, 0, 11, 0.242, 16.98, "#9b757e")
  box(0, 1.73, -7.82, 2.14, 3.47, 0.27, shadow, true)
  box(0, 1.63, -7.65, 1.94, 3.12, 0.09, "#ffcd98", false, "light")
}

export function pool(box: BuildPart) {
  box(0, 0.085, 0, 18, 0.45, 12, "#8ca5af", true)
  for (const side of sides) {
    box(side * 8.64, 0.62, 0, 0.72, 1.46, 12, enamel, true)
    box(0, 0.62, side * 5.64, 16.56, 1.46, 0.72, enamel, true)
    box(side * 8.64, 1.447, 0, 0.96, 0.194, 12.23, chalk)
    box(0, 1.447, side * 5.64, 16.32, 0.194, 0.96, chalk)
    box(side * 0.4, 4.01, -8.362, 0.062, 8.29, 0.082, shadow, true)
    box(side * 0.64, 7.23, -7.16, 0.064, 0.832, 0.064, shadow)
    box(side * 0.64, 7.63, -7.76, 0.064, 0.075, 1.52, shadow)
  }
  for (let stripe = -3; stripe <= 3; stripe++) box(stripe * 2, 0.328, 0, 0.12, 0.034, 10, shadow)
  box(0, 3.31, -8, 0.59, 6.9, 0.59, stucco, true)
  box(0, 6.727, -6.72, 1.56, 0.2, 3.84, chalk)
  for (let rung = 1; rung < 18; rung++) box(0, rung * 0.403, -8.362, 0.796, 0.064, 0.072, shadow)
}
