import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"

const [tools, cover, ...flags] = process.argv.slice(2)
if (!tools || !cover || flags.some((flag) => flag !== "--phone" && flag !== "--check")) {
  throw new Error(
    "Usage: node extend.mjs <tools-directory> <MRX-173-cover.jpg> [--phone] [--check]",
  )
}
const phone = flags.includes("--phone")
const sharp = createRequire(resolve(tools, "package.json"))("sharp")
sharp.concurrency(1)
const target = new URL(
  phone ? "../fugene-05-phone.png" : "../fugene-05-desktop.png",
  import.meta.url,
)
const ref = readFileSync(cover)
const info = await sharp(ref).metadata()
if (info.width !== 4000 || info.height !== 4000 || info.channels !== 3) {
  throw new Error("Use the original 4000 × 4000 RGB artwork for MEGAREX MRX-173.")
}

const { exp, min, max, abs, floor, cos, sin, PI, round } = Math
const clamp = (x, cap = 1) => min(cap, max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a, b, t) => a + (b - a) * t
const raw = (width, height) => ({ width, height, channels: 3 })
const unit = 1300
const stripes = 95
const size = 2160
const scale = size / unit
const width = phone ? size : 3840
const height = phone ? 4800 : size
// The title spans rows 204–613 of the resized cover, centered on row 409.
const inset = phone ? height / 2 - 409 : (width - size) / 2
// The last three rows of the resized cover contain a thin white print edge.
const coverRows = phone ? size - 3 : size
const full = await sharp(ref).resize(size).removeAlpha().raw().toBuffer()
const stock = await sharp(ref)
  .resize(2 * unit)
  .removeAlpha()
  .raw()
  .toBuffer()

const marginWidth = phone ? size : width - size
const marginHeight = phone ? height - coverRows : size
const margins = new Float32Array(marginWidth * marginHeight * 3)
const at = (x, y) => (y * marginWidth + x) * 3

// Paint the extensions separately so no seam treatment covers the original artwork.
function artX(x) {
  return phone ? (x + 0.5) / scale : (x - inset + 0.5) / scale + (x >= inset ? unit : 0)
}
function artY(y) {
  return phone ? (y - inset + 0.5 + (y >= inset ? coverRows : 0)) / scale : (y + 0.5) / scale
}

function region(x, y) {
  if (phone) {
    const bottom = y > 0
    return {
      x0: 0,
      x1: marginWidth,
      y0: bottom ? inset : 0,
      y1: bottom ? marginHeight : inset,
      cx: x * scale,
      cy: inset + y * scale - (bottom ? coverRows : 0),
    }
  }
  const right = x >= 0
  return {
    x0: right ? inset : 0,
    x1: right ? marginWidth : inset,
    y0: 0,
    y1: marginHeight,
    cx: inset + (x - (right ? unit : 0)) * scale,
    cy: y * scale,
  }
}

// Layout uses a 1300-unit square. Paths use local coordinates on 2× crops.
const molds = {
  lime: [
    590,
    620,
    "M105 495Q129 453 145 434C137 392 150 348 177 305C198 260 224 236 263 237C267 192 259 131 297 82C322 46 343 21 377 31C446 47 423 109 466 131C504 157 539 115 576 144C611 170 646 261 627 302C606 343 565 373 501 413C498 485 511 536 446 580C408 607 400 600 363 670L314 748Q286 788 220 767L78 688C34 658 9 617 28 581C43 544 57 512 105 495Z",
  ],
  cherry: [
    925,
    595,
    "M123 399Q175 389 193 399Q168 335 219 237Q245 191 291 191C320 107 379 22 403 24C447 19 450 65 492 92Q521 107 567 112C630 120 637 186 608 265Q565 342 512 414C506 488 497 541 438 578L395 605C357 670 402 743 308 758Q270 766 209 726L81 645C40 624 6 551 32 506Q78 421 123 399Z",
  ],
  raspberry: [
    220,
    640,
    "M175 430C193 325 211 254 277 242Q314 240 339 242C379 235 334 171 400 81C436 7 504 32 517 83Q527 177 591 151C669 119 705 197 702 268C700 372 573 402 528 476C536 553 469 596 435 635L389 717C369 775 290 794 234 758L95 671Q36 644 47 600Q60 564 109 532Q145 489 175 430Z",
  ],
  citrus: [
    110,
    335,
    "M137 463Q169 422 188 402Q193 332 269 236Q308 200 361 229C338 118 403 -18 477 55C504 105 508 146 566 138C651 99 680 167 688 244C705 350 586 386 538 449Q548 539 461 589L314 751Q268 784 208 743L78 647Q21 609 48 553Q88 464 137 463Z",
  ],
  lemon: [
    460,
    320,
    "M113 423Q136 395 191 397Q197 271 257 207Q290 176 332 203Q379 140 414 56C430 19 472 18 495 56C520 98 560 119 611 114C667 119 666 166 662 209C674 279 643 305 618 331C585 362 550 383 531 422Q549 517 505 538Q435 568 405 596L404 667Q395 759 313 739Q256 728 213 683Q195 660 114 642C18 611 15 574 69 488Z",
  ],
}

const tones = {
  red: [232, 2, 42],
  orange: [237, 67, 2],
  green: [121, 84, 29],
  white: [204, 115, 96],
  yellow: [244, 128, 12],
}

const desktopPieces = [
  // Donor, color, top-left of the local mold, stretch, rotation, softness, transmittance.
  ["lemon", "yellow", -477, -280, 0.99, 0.98, 4, 6.5, 0.99],
  ["lime", "green", -699, 62, 0.957, 0.975, -2, 7, 0.94],
  ["raspberry", "red", -370, 41, 0.938, 0.962, 3.2, 6.05, 0.979],
  ["lime", "green", -65, -290, 0.925, 0.954, -1, 7, 0.89],
  ["lemon", "yellow", -646, 397, 1, 1.08, 1, 4, 0.98],
  ["lime", "white", -232, 349, 1.03, 1.01, 2.7, 4.1, 0.91],
  ["cherry", "red", -499, 719, 1.048, 1.022, -1.5, 3.6, 0.99],
  ["lime", "green", -118, 690, 1.03, 1.003, -2.6, 1.21, 1, "left-shoulder"],
  ["citrus", "orange", -415, 1043, 1.04, 1.028, 3, 2.6, 1],
  ["cherry", "red", -36, 1014, 1.035, 1.055, -2, 2.03, 1],
  ["cherry", "red", 1015, -46, 0.963, 0.941, -2, 6.5, 1],
  ["lemon", "yellow", 1347, -67, 0.952, 0.943, 3.8, 5, 0.98],
  ["raspberry", "red", 1680, -98, 1.03, 0.937, -2, 5.4, 1],
  ["lime", "white", 1152, 224, 1.019, 0.96, -1, 4.4, 0.93, "right-clear"],
  ["citrus", "orange", 1437, 222, 0.98, 0.967, 4, 4.45, 0.97],
  ["lime", "green", 1278, 558, 1.011, 0.995, 1.35, 2.4, 1, "right-foot"],
  ["raspberry", "red", 1597, 526, 1, 0.99, 3, 3, 1],
  ["citrus", "orange", 1040, 942, 1.02, 1.042, -0.6, 1.56, 1, "right-ear"],
  ["lemon", "yellow", 1388, 925, 1, 1.064, 2, 2.6, 0.99],
]

const phonePieces = [
  // The rows above the title recede into the pink light behind the clock.
  ["lime", "green", -133, -1226, 0.904, 0.882, 3.2, 14.7, 0.91],
  ["raspberry", "red", 190, -1246, 0.87, 0.86, 2.2, 15, 0.98],
  ["lemon", "yellow", 501, -1283, 0.9, 0.882, -4, 15.5, 1],
  ["lime", "green", 810, -1312, 0.91, 0.875, 2, 16, 0.93],
  ["citrus", "orange", 1108, -1335, 0.869, 0.83, 3.4, 15.4, 0.92],
  ["citrus", "orange", -11, -897, 0.85, 0.883, -1, 12.1, 0.88],
  ["lime", "white", 352, -940, 0.928, 0.902, 2, 13.4, 0.9],
  ["lemon", "yellow", 682, -964, 0.882, 0.915, 6, 10.5, 0.85],
  ["raspberry", "red", 1000, -997, 0.929, 0.882, 2, 11.5, 0.94],
  ["lime", "white", -202, -575, 0.92, 0.898, 2, 11.5, 0.9],
  ["lemon", "yellow", 112, -584, 0.938, 0.89, 0, 10.4, 0.95],
  ["raspberry", "red", 499, -631, 0.88, 0.86, 5, 9.8, 0.88],
  ["lime", "green", 801, -649, 0.874, 0.89, 1, 10.6, 0.93],
  ["cherry", "red", 1113, -660, 0.936, 0.908, -3, 10.3, 0.94],
  ["lime", "green", -66, -289, 0.94, 0.922, 1, 7.8, 0.94],
  ["raspberry", "red", 243, -349, 0.906, 0.976, 2, 9.7, 0.99],
  ["lime", "white", 578, -325, 0.977, 0.939, -3, 7.2, 0.99],
  ["citrus", "orange", 900, -348, 0.927, 0.948, 1, 8.6, 1],
  ["lime", "green", 1283, -410, 0.951, 0.927, 5, 8, 0.92],
  ["cherry", "red", 1018, -40, 1.114, 0.933, 2.1, 4.05, 1],
  // Cross the lower edge at the four cropped feet.
  ["cherry", "red", -20, 1018, 1.053, 1.069, -2, 2.4, 1],
  ["lemon", "yellow", 309, 993, 1.086, 1.05, -2, 2.1, 1],
  ["lime", "white", 696, 962, 1.14, 1.045, 1.7, 1.88, 0.99],
  ["citrus", "orange", 999, 944, 1.074, 1.056, 1, 2.45, 0.97],
  ["raspberry", "red", -300, 1423, 1.079, 1.086, 3, 2.8, 1],
  ["lime", "green", 92, 1375, 1.087, 1.075, -3.1, 1.85, 1],
  ["raspberry", "red", 468, 1403, 1.037, 1.052, 1, 1.87, 0.988],
  ["lime", "green", 871, 1329, 1.031, 1.061, 2, 2.23, 1],
  ["raspberry", "red", 1189, 1296, 1.072, 1.081, -3.4, 2.3, 1],
]

// Blend out fragments of the tagline on the duplicate orange and yellow
// gummies only. The lettering on the central cover is retained.
function repairSamples(rgb, kind) {
  const spans =
    kind === "citrus"
      ? [
          [561, 601, 120, 175],
          [630, 661, 121, 175],
        ]
      : kind === "lemon"
        ? [
            [342, 369, 150, 202],
            [397, 423, 150, 202],
            [449, 478, 150, 202],
            [597, 619, 150, 202],
            [648, 668, 150, 202],
          ]
        : []
  for (const [l, r, u, b] of spans) {
    for (let y = u; y <= b; y++) {
      for (let x = l; x <= r; x++) {
        const i = (y * 720 + x) * 3
        if (rgb[i + 2] < 105) continue
        for (let c = 0; c < 3; c++) {
          const left = rgb[(y * 720 + l - 1) * 3 + c],
            right = rgb[(y * 720 + r + 1) * 3 + c]
          rgb[i + c] = mix(left, right, (x - l + 1) / (r - l + 2))
        }
      }
    }
  }
}

async function prepare(name, blur) {
  const [x, y, outline] = molds[name]
  const pixels = await sharp(stock, { raw: raw(2 * unit, 2 * unit) })
    .extract({ left: x * 2, top: y * 2, width: 720, height: 800 })
    .raw()
    .toBuffer()
  repairSamples(pixels, name)
  const clip = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="800"><path d="' +
      outline +
      '"/></svg>',
  )
  const opacity = (s) => sharp(clip).extractChannel("alpha").blur(s).raw().toBuffer()
  const data = await sharp(pixels, { raw: raw(720, 800) })
    .blur(blur)
    .raw()
    .toBuffer()
  const alpha = await opacity(blur * 1.28)
  const shadow = await opacity(46)
  return { data, alpha, shadow }
}

function background() {
  for (let y = 0; y < marginHeight; y++) {
    for (let x = 0; x < marginWidth; x++) {
      const u = artX(x),
        v = phone ? artY(y) : y / scale
      const t =
        sin(0.009 * u + 0.004 * v) * 7 +
        cos(u * 0.006 - v * 0.014) * 6 +
        sin(u * 0.027 + v * 0.009) * 3
      const i = at(x, y)
      margins[i] = 254
      margins[i + 1] = 202 + t - 10 * (v / unit) + 7 * sin(0.018 * u + 0.021 * v)
      margins[i + 2] = 209 + t + 7 * sin(0.009 * u + 0.012 * v) + (6 * v) / unit
    }
  }
}

async function placeGummy([name, tone, x0, y0, sx, sy, turn, blur, strength, join]) {
  const { data, alpha, shadow } = await prepare(name, blur)
  const frame = region(x0, y0)
  const xMin = max(frame.x0, floor(frame.cx - 50 * scale))
  const xMax = min(frame.x1, floor(frame.cx + 422 * scale))
  const yMin = max(frame.y0, floor(frame.cy - 43 * scale))
  const yMax = min(frame.y1, frame.cy + 526 * scale)
  const angle = (turn * PI) / 180
  const co = cos(angle),
    si = sin(angle)
  for (let y = yMin; y < yMax; y++) {
    const v = artY(y) - y0 - 200
    for (let x = xMin; x < xMax; x++) {
      const i = at(x, y),
        u = artX(x) - x0 - 180
      let a = ((u * co + v * si) * 2) / sx + 360
      let b = ((v * co - u * si) * 2) / sy + 400
      // Fit the cropped contours at the edges of the original photograph.
      if (join === "left-shoulder")
        b +=
          10 * exp(-(((v + 83) / 45) ** 2)) -
          13 * exp(-(((u + 84) / 32) ** 2)) * smooth((v - 136) / 29)
      if (join === "right-ear") {
        a -= 31 * smooth((v - 4) / 80)
        b -= 9 * smooth((v - 6) / 72)
      }
      if (join === "right-clear") b += 48 * smooth((v - 67) / 76)
      if (join === "right-foot") b -= 25 * exp(-(((u + 165) / 42) ** 2)) * smooth((v - 101) / 34)
      const row = clamp(round(b - 111), 799),
        col = clamp(round(a - 12), 719)
      const fade = smooth((900 - b) / 124) * smooth((a + 35) / 70) * smooth((809 - a) / 127)
      const shade = (shadow[row * 720 + col] / 255) * fade * (phone ? smooth((b + 34) / 120) : 1)
      if (shade > 0) {
        const depth = shade * (0.51 + 0.143 * clamp(b / 664))
        for (let c = 0; c < 3; c++) margins[i + c] = mix(margins[i + c], tones[tone][c], depth)
      }
      if (a < 0 || a > 719 || b < 0 || b > 799) continue
      const pixel = round(b) * 720 + round(a)
      const amount = (alpha[pixel] * strength) / 255
      if (!amount) continue
      const j = pixel * 3
      const r = data[j],
        g = data[j + 1],
        blue = data[j + 2]
      if (tone === "white") {
        margins[i] = mix(margins[i], clamp(208 + 0.214 * r, 255), amount)
        margins[i + 1] = mix(margins[i + 1], clamp(29 + 0.517 * g + 0.546 * blue, 255), amount)
        margins[i + 2] = mix(margins[i + 2], clamp(16 + 0.24 * r + 0.928 * blue, 255), amount)
      } else {
        const hot = tone === "orange" ? 1.267 : tone === "red" ? 1.144 : 1.09
        for (let c = 0; c < 3; c++)
          margins[i + c] = mix(
            margins[i + c],
            clamp(data[j + c] * hot - 230 * (hot - 1), 255),
            amount,
          )
      }
    }
  }
}

function bloom(cx, cy, size, strength, color, star = false) {
  const frame = region(cx, cy)
  const r = size * scale
  for (let y = max(frame.y0, floor(frame.cy - 3 * r)); y < min(frame.y1, frame.cy + 3 * r); y++) {
    for (let x = max(frame.x0, floor(frame.cx - 3 * r)); x < min(frame.x1, frame.cx + 3 * r); x++) {
      const dx = (x - frame.cx) / r,
        dy = (y - frame.cy) / r,
        i = at(x, y)
      const d = dx * dx + dy * dy
      let f = exp(-d * 1.36)
      if (star) {
        const u = dx * 0.835 + dy * 0.55,
          v = dy * 0.835 - dx * 0.55
        f =
          0.19 * exp(-d * 0.65) +
          0.46 * exp(-d * 5.4) +
          0.99 * exp(-d * 31) +
          0.34 * exp(-d * 1.42) * (exp(-abs(u) * 14) + exp(-abs(v) * 14))
      }
      for (let c = 0; c < 3; c++) margins[i + c] += color[c] * f * strength
    }
  }
}

function desktopLight() {
  const pearl = [255, 245, 254]
  bloom(-33, 23, 77, 0.54, [50, 45, 6])
  bloom(1292, 122, 40, 0.85, pearl, true)
  bloom(-263, 167, 47, 0.81, [28, 12, 10])
  bloom(-204, 328, 38, 0.74, [42, 12, 14])
  bloom(-76, 231, 38, 0.6, pearl, true)
  bloom(-445, 715, 47, 0.7, [24, 22, 18])
  bloom(-283, 789, 36, 0.55, pearl, true)
  bloom(-353, 980, 33, 0.68, pearl, true)
  bloom(-307, 1016, 69, 0.84, [25, 22, 38])
  bloom(-120, 1126, 22, 0.79, pearl, true)
  bloom(-348, 456, 23, 0.66, pearl, true)
  bloom(-9, 591, 68, 0.92, [41, 36, 44])
  bloom(-29, 624, 25, 0.3, pearl, true)
  bloom(-133, 488, 27, 0.74, pearl, true)
  bloom(1317, 506, 63, 0.53, [59, 38, 31])
  bloom(1418, 395, 36, 0.39, pearl, true)
  bloom(1539, 754, 42, 0.72, pearl, true)
  bloom(1617, 144, 32, 0.86, pearl, true)
  bloom(1772, 314, 58, 0.85, [18, 27, 28])
  bloom(1760, 313, 25, 0.61, pearl, true)
  bloom(1638, 528, 24, 0.66, pearl, true)
  bloom(1773, 670, 21, 0.49, pearl, true)
  bloom(1451, 853, 24, 0.56, pearl, true)
  bloom(1665, 1019, 16, 0.5, pearl, true)
  bloom(1655, 1165, 27, 0.48, pearl, true)
  bloom(1306, 1127, 48, 0.71, [12, 18, 11])
  bloom(-27, 750, 75, 0.96, [0, -10, -19])
  bloom(-18, 999, 74, 0.98, [6, -5, 6])
  bloom(1339, 695, 135, 0.75, [1, -5, -24])
  bloom(1306, 1248, 74, 0.84, [0, 8, -22])
  bloom(1440, 904, 150, 0.74, [31, 7, 4])
}

function phoneLight() {
  const pearl = [255, 245, 254]
  const haze = [255, 200, 213]
  for (let y = 0; y < inset; y++) {
    const depth = 0.227 * smooth((inset - y) / 1205) + 0.475 * exp(-(((y - 490) / 510) ** 2))
    for (let x = 0; x < marginWidth; x++) {
      const amount = depth * (0.502 + 0.498 * exp(-(((x - size * 0.5) / 810) ** 2)))
      const i = at(x, y)
      for (let c = 0; c < 3; c++) margins[i + c] = mix(margins[i + c], haze[c], amount)
    }
  }
  bloom(4, -5, 172, 0.96, [24, 19, 25])
  bloom(731, -13, 81, 0.78, [33, 37, 55])
  bloom(157, -8, 57, 0.87, [24, 19, 17])
  bloom(444, -14, 38, 0.79, [1, 31, 28])
  bloom(620, -12, 35, 0.9, [2, 18, 31])
  bloom(783, -5, 33, 0.87, [14, 33, 32])
  bloom(945, -11, 32, 0.88, [4, -17, -26])
  bloom(577, -5, 70, 0.6, [25, 40, 51])
  bloom(380, -9, 47, 0.68, [0, -28, -27])
  bloom(442, -35, 26, 0.57, pearl, true)
  bloom(233, -415, 37, 0.57, pearl, true)
  bloom(437, -205, 26, 0.58, pearl, true)
  bloom(1097, -282, 37, 0.62, pearl, true)
  bloom(17, -157, 25, 0.77, pearl, true)
  bloom(245, 1305, 68, 0.86, [-6, -37, -36])
  bloom(459, 1311, 76, 0.86, [6, -20, -27])
  bloom(370, 1311, 48, 0.89, [6, -11, -30])
  bloom(535, 1300, 42, 0.94, [7, 29, -3])
  bloom(1189, 1304, 35, 0.83, [15, 29, -2])
  bloom(590, 1308, 82, 0.84, [0, -12, -39])
  bloom(1098, 1301, 78, 0.92, [0, -24, -13])
  bloom(1213, 1306, 103, 0.76, [0, -23, -48])
  bloom(873, 1301, 42, 0.94, [20, 27, 29])
  bloom(79, 1361, 21, 0.8, pearl, true)
  bloom(257, 1397, 33, 0.76, pearl, true)
  bloom(777, 1566, 27, 0.83, pearl, true)
  bloom(951, 1582, 22, 0.65, pearl, true)
  bloom(1099, 1389, 35, 0.65, pearl, true)
  bloom(398, -1105, 29, 0.3, pearl, true)
  bloom(1116, -745, 27, 0.42, pearl, true)
  bloom(950, -510, 42, 0.41, pearl, true)
  bloom(526, -650, 135, 0.77, [8, 16, 20])
  bloom(504, 1472, 163, 0.93, [-22, -70, -50])
  bloom(792, 1491, 191, 0.87, [-24, -64, -48])
}

// There are 95 vertical stripe cycles across the original square. Match their
// phase using the pink background, with fine grain sampled from the orange bear.
async function addTexture() {
  const cell = size / stripes
  const soft = await sharp(full, { raw: raw(size, size) })
    .blur(2.51)
    .raw()
    .toBuffer()
  const base = await sharp(full, { raw: raw(size, size) })
    .blur(5.2)
    .raw()
    .toBuffer()
  const tri = (p, w) => abs((p % (2 * w)) - w)
  for (let y = 0; y < marginHeight; y++) {
    const row = 275 + tri(y + 78, 133)
    for (let x = 0; x < marginWidth; x++) {
      const i = at(x, y),
        px = phone ? x : x - inset + (x >= inset ? size : 0)
      const col = round(((px % (cell * 3)) + cell * 3) % (cell * 3))
      const k = (row * size + col) * 3
      const tx = round(83 * cell + (((px % (cell * 8)) + cell * 8) % (cell * 8)))
      const ty = 1810 + ((y + round((px - tx) / cell / 8) * 97 + 2870) % 270)
      const m = 3 * (ty * size + tx)
      const pale = clamp((margins[i + 1] + margins[i + 2] - 140) / 250)
      const coord = phone ? y : x
      const dist = coord >= inset ? coord - inset : inset - 1 - coord
      const edge = smooth(1 - abs(coord - inset) / 306)
      const focus = phone ? (y < inset ? 0 : size - 0.35 * dist) : y
      const contrastScale =
        0.32 + 0.49 * smooth((focus - 1240) / 803) + 0.092 * cos(x * 0.007 + y * 0.011)
      const power =
        contrastScale +
        0.056 +
        (0.35 - contrastScale) * edge * smooth((1290 - focus) / 312) +
        0.23 * smooth((focus - 1890) / 201)
      const grain =
        clamp(0.73 * (full[m + 1] - soft[m + 1]) + 0.27 * (full[m + 2] - soft[m + 2]) + 31, 62) - 31
      const tube =
        (0.68 + 0.29 * pale) *
        (0.76 +
          0.158 * edge +
          0.35 * smooth((focus - 1570) / 460) +
          0.135 * sin(x * 0.011 + y * 0.009))
      const pink = full[k + 1] - 206,
        blue = full[k + 2] - 211
      const gain = power * (1.19 - 0.51 * pale)
      const donor = round(floor(1 + (dist + 0.5) / (cell * 2)) * cell * 2 - dist - 1)
      const hx = phone ? x : x >= inset ? size - 1 - donor : donor
      const hy = phone
        ? y < inset
          ? donor
          : coverRows - 1 - donor
        : clamp(y + round((cell / 2) * sin(floor(dist / (2 * cell)) * 5.2)), size - 1)
      const r = (hy * size + hx) * 3
      const up = 3 * (clamp(hy - 7, size - 1) * size + hx),
        down = 3 * (clamp(hy + 7, size - 1) * size + hx)
      const left = 3 * (hy * size + max(0, hx - 7)),
        right = 3 * (hy * size + min(size - 1, hx + 7))
      // Avoid transferring silhouettes along with the print texture.
      let contrast = 0
      for (let c = 0; c < 3; c++)
        contrast = max(
          contrast,
          abs(base[down + c] - base[up + c]),
          abs(base[left + c] - base[right + c]),
        )
      const amount = smooth(1 - dist / 166) * (0.99 - 0.99 * smooth((contrast - 6) / 17))
      const ink = [
        tube *
          ((full[k] - 255) * 0.55 + pink * 0.43) *
          (0.5 + 0.93 * clamp((245 - margins[i]) / 62)) +
          grain * gain * 0.64,
        tube * pink + grain * gain * 1.13,
        tube * blue + grain * gain * 0.99,
      ]
      for (let c = 0; c < 3; c++) {
        const detail = clamp(full[r + c] - base[r + c] + 24, 48) - 24
        margins[i + c] += mix(ink[c], detail, amount) * (1 + 0.85 * amount * (1 - amount))
      }
    }
  }
}

// The broadest tonal differences fade over a longer distance than the grain.
function feather() {
  const step = phone ? 3 * size : 3
  for (const sign of [-1, 1]) {
    const x0 = sign === 1 ? inset : inset - 1
    const extent = phone ? marginHeight : marginWidth
    const available = sign === 1 ? extent - inset : inset
    const edge = sign === 1 ? (phone ? coverRows : size) - 1 : 0
    const error = new Float32Array(size * 3)
    for (let y = 0; y < size; y++) {
      for (let c = 0; c < 3; c++) {
        const i = (phone ? edge * size + y : y * size + edge) * 3 + c,
          j = (phone ? at(y, x0) : at(x0, y)) + c
        error[y * 3 + c] =
          full[i] * 0.5 +
          full[i - sign * step] * 0.32 +
          full[i - sign * step * 2] * 0.18 -
          margins[j] * 0.5 -
          margins[j + sign * step] * 0.32 -
          margins[j + sign * step * 2] * 0.18
      }
    }
    let band = error
    for (const [radius, reach] of [
      [2, 2.7],
      [8, 6.8],
      [30, 13.5],
      [93, 23],
      [0, 62],
    ]) {
      const low = new Float32Array(size * 3)
      if (radius)
        for (let y = 0; y < size; y++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0
            for (let d = -radius; d <= radius; d++)
              sum += band[clamp(y + d, size - 1) * 3 + c] * (radius + 1 - abs(d))
            low[y * 3 + c] = sum / (radius + 1) ** 2
          }
        }
      for (let d = 0; d < min(reach * 2, available); d++) {
        const gain = exp(-((d / reach) ** 1.38)) * smooth(2 - d / reach)
        for (let y = 0; y < size; y++)
          for (let c = 0; c < 3; c++)
            margins[(phone ? at(y, x0 + sign * d) : at(x0 + sign * d, y)) + c] +=
              (band[y * 3 + c] - low[y * 3 + c]) * gain
      }
      band = low
    }
  }
}

// Extract the original letterforms at print resolution. Rebuild the exposed
// candy using the same stripe and adjacent periods of the lenticular print.
async function separateCredits() {
  const crop = { left: 1450, top: 3650, width: 1100, height: 300 }
  const { width: w, height: h } = crop
  const rgb = await sharp(ref).extract(crop).raw().toBuffer()
  const repaired = Buffer.from(rgb)
  const alpha = Buffer.alloc(w * h)
  const mask = Buffer.alloc(w * h)
  const lightness = (buf, i) => buf[i * 3] * 0.299 + buf[i * 3 + 1] * 0.587 + buf[i * 3 + 2] * 0.114
  for (let i = 0; i < mask.length; i++) {
    const x = i % w,
      y = floor(i / w)
    const line = x >= 118 && x <= 986 && y >= 68 && y <= 138
    const imprint = x >= 277 && x <= 822 && y >= 165 && y <= 204
    if (!(line || imprint) || lightness(rgb, i) < 242) continue
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const j = i + dy * w + dx
        mask[j] = max(mask[j], 4 - max(abs(dy), abs(dx)))
      }
  }
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue
    const total = [0, 0, 0]
    let weight = 0
    for (const k of [0, -1, 1, -2, 2]) {
      const dx = round((k * info.width) / stripes)
      for (const dir of [-1, 1]) {
        let dy = 0
        while (mask[i + dx + dy * w]) dy += dir
        const sample = i + dx + dy * w
        const strength = 1 / (12 + dy * dy + 440 * k * k)
        for (let c = 0; c < 3; c++) total[c] += rgb[sample * 3 + c] * strength
        weight += strength
      }
    }
    if (mask[i] >= 3) {
      const base = lightness(total, 0) / weight
      alpha[i] = round(255 * clamp((lightness(rgb, i) - base - 5) / (248 - base)))
    }
    // Sample unprinted rows in the same column for the fine grain.
    const donor = i + (i < 112 * w ? -55 : i < 150 * w ? 123 : 71) * w
    for (let c = 0; c < 3; c++) {
      let low = 0
      for (let dy = -7; dy <= 7; dy++) low += rgb[(donor + dy * w) * 3 + c]
      const speck = clamp(rgb[donor * 3 + c] - low / 15 + 19, 38) - 19
      repaired[i * 3 + c] = clamp(round(total[c] / weight + 0.94 * speck), 255)
    }
  }
  const ratio = size / info.width
  const patchWidth = round(w * ratio),
    patchHeight = round(h * ratio)
  const left = round(crop.left * ratio),
    top = round(crop.top * ratio)
  const clean = await sharp(repaired, { raw: raw(w, h) })
    .resize(patchWidth)
    .raw()
    .toBuffer()
  const bleed = 8
  for (let y = bleed; y < patchHeight - bleed; y++) {
    const start = (patchWidth * y + bleed) * 3
    clean.copy(
      full,
      ((top + y) * size + left + bleed) * 3,
      start,
      start + (patchWidth - 2 * bleed) * 3,
    )
  }
  removeCreditShadow()
  return sharp(alpha, { raw: { width: w, height: h, channels: 1 } })
    .resize(900)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
}

// Undo the soft raspberry-colored backing of each credit line. Work on the
// channels separately so the striped highlights keep their original phase.
function removeCreditShadow() {
  for (let y = 1890; y < coverRows; y++) {
    const headline = 0.18 * exp(-0.5 * ((y - 2023) / 26) ** 2)
    const subline = 0.155 * exp(-0.5 * ((y - 2070) / 29) ** 2)
    for (let x = 790; x < 1370; x++) {
      const d = abs(x - size / 2)
      const main = headline * smooth((290 - d) / 114)
      const sub = subline * smooth((205 - d) / 116)
      const clear = exp(-0.5 * ((x - 1238) / 68) ** 2)
      const amount = (main + sub) * (1 + 0.25 * clear)
      const i = (y * size + x) * 3
      full[i] = clamp(round((full[i] - 246 * amount) / (1 - amount)), 255)
      full[i + 1] = clamp(round(full[i + 1] / (1 - amount)), 255)
      full[i + 2] = clamp(round((full[i + 2] - 79 * amount) / (1 - amount)), 255)
    }
  }
}

function printCredits(pixels, { data, info }) {
  const left = round((width - info.width) / 2)
  const top = round(height - 350 - info.height / 2)
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const level = data[y * info.width + x] / 255
      const i = ((y + top) * width + left + x) * 3
      for (let c = 0; c < 3; c++) pixels[i + c] = round(mix(pixels[i + c], 255, level))
    }
  }
}

function output() {
  const buf = Buffer.alloc(width * height * 3)
  const offset = phone ? width * inset : inset
  for (let y = 0; y < coverRows; y++) {
    full.copy(buf, (width * y + offset) * 3, size * y * 3, size * (y + 1) * 3)
  }
  for (let y = 0; y < marginHeight; y++) {
    for (let x = 0; x < marginWidth; x++) {
      const skip = phone ? (y >= inset ? coverRows * width : 0) : x >= inset ? size : 0
      const dst = (y * width + x + skip) * 3,
        i = at(x, y)
      for (let c = 0; c < 3; c++) buf[dst + c] = clamp(round(margins[i + c]), 255)
    }
  }
  return buf
}

const credits = phone ? await separateCredits() : null
background()
for (const piece of phone ? phonePieces : desktopPieces) await placeGummy(piece)
if (phone) phoneLight()
else desktopLight()
await addTexture()
for (let j = 0; j < margins.length; j++) {
  if (!Number.isFinite(margins[j])) throw Error("Invalid channel at " + j)
  margins[j] = clamp(margins[j], 255)
}
feather()
const pixels = output()
if (credits) printCredits(pixels, credits)
if (flags.includes("--check")) {
  const current = await sharp(readFileSync(target))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  if (
    current.info.width !== width ||
    current.info.height !== height ||
    !current.data.equals(pixels)
  ) {
    throw new Error("The wallpaper does not match the source artwork and layout.")
  }
  console.log(`Verified all pixels in the ${width} × ${height} wallpaper.`)
} else {
  const png = await sharp(pixels, { raw: raw(width, height) })
    .png({ compressionLevel: 9 })
    .toBuffer()
  writeFileSync(target, png)
  console.log(`Exported the ${width} × ${height} wallpaper.`)
}
