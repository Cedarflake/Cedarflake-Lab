import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"

const [tools, mode, ...extra] = process.argv.slice(2)
if (!tools || tools.startsWith("-") || (mode && mode !== "--check") || extra.length) {
  throw new Error("Usage: node assets/wallpapers/render.mjs <tools-directory> [--check]")
}

const require = createRequire(resolve(tools, "package.json"))
const { Resvg } = require("@resvg/resvg-js")
const sizes = {
  desktop: [3840, 2160],
  phone: [2160, 4800],
}

for (const title of ["after-hours", "sea-mail", "in-bloom"]) {
  const folder = join(import.meta.dirname, title)
  for (const [format, [width, height]] of Object.entries(sizes)) {
    const name = `${title}-${format}`
    const source = readFileSync(join(folder, "source", `${name}.svg`))
    const image = new Resvg(source, { font: { loadSystemFonts: false } }).render()
    if (image.width !== width || image.height !== height) {
      throw new Error(`${name}.svg must render at ${width} × ${height}`)
    }

    const target = join(folder, `${name}.png`)
    const png = image.asPng()
    if (mode === "--check") {
      if (!png.equals(readFileSync(target))) {
        throw new Error(`${name}.png needs to be rendered again`)
      }
    } else {
      writeFileSync(target, png)
    }
    console.log(`${mode === "--check" ? "Verified" : "Rendered"} ${name}.png (${width} × ${height})`)
  }
}
