import path from "node:path"

export function workspaceDirectory(root) {
  return path.resolve(process.env.STUDIO_DATA_DIR || path.join(root, "workspace"))
}
