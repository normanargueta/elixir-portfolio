// Helpers shared by the hero and the case-study headers.
import {AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Points, PointsMaterial, Sprite, SpriteMaterial} from "three"

export const COLOR = {
  accent: 0xa78bfa, // --color-primary
  soft: 0xc4b5fd,
  link: 0x5c6478, // --color-line-strong
  crash: 0xf87171,
  teal: 0x5eead4,
  amber: 0xfbbf24,
  pink: 0xf472b6,
  white: 0xffffff,
}

// three.js needs WebGL2. Probe first: letting WebGLRenderer fail would log
// console errors. Release the probe so it doesn't count toward the
// browser's context limit.
export function webgl2Available() {
  const probe = document.createElement("canvas").getContext("webgl2")
  if (!probe) return false
  probe.getExtension("WEBGL_lose_context")?.loseContext()
  return true
}

// Soft round sprite texture for glows and particles.
export function glowTexture() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const g = canvas.getContext("2d")
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(255,255,255,1)")
  r.addColorStop(0.22, "rgba(255,255,255,.6)")
  r.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(canvas)
}

export function glowSprite(texture, color, opacity = 1) {
  return new Sprite(
    new SpriteMaterial({map: texture, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false}),
  )
}

// A cloud of glowing particles drawn in one call. Write positions/colors,
// then set needsUpdate on the attribute.
export function particles(texture, count, size, {color = 0xffffff, vertexColors = false, opacity = 1} = {}) {
  const geometry = new BufferGeometry()
  const positions = new Float32Array(count * 3)
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  let colors = null
  if (vertexColors) {
    colors = new Float32Array(count * 3)
    geometry.setAttribute("color", new BufferAttribute(colors, 3))
  }
  const material = new PointsMaterial({
    map: texture,
    size,
    color,
    vertexColors,
    transparent: true,
    opacity,
    blending: AdditiveBlending,
    depthWrite: false,
  })
  return {points: new Points(geometry, material), positions, colors, geometry}
}

// Monospace text label as a sprite; `height` is in world units.
export function textSprite(text, {color = "#C4B5FD", height = 0.28} = {}) {
  const canvas = document.createElement("canvas")
  const g = canvas.getContext("2d")
  const font = "600 48px 'JetBrains Mono', ui-monospace, monospace"
  g.font = font
  canvas.width = Math.ceil(g.measureText(text).width) + 24
  canvas.height = 72
  g.font = font
  g.fillStyle = color
  g.textBaseline = "middle"
  g.fillText(text, 12, 38)
  const sprite = new Sprite(new SpriteMaterial({map: new CanvasTexture(canvas), transparent: true, depthWrite: false}))
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1)
  return sprite
}

// Free every geometry, material and texture under `root`.
export function disposeTree(root) {
  root.traverse(object => {
    object.geometry?.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      if (!material) continue
      material.map?.dispose()
      material.dispose()
    }
  })
}
