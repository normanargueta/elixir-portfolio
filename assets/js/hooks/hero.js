// Hero: a slowly rotating wireframe icosahedron (visual identity "Terminal Night").
//
// The browser owns this canvas and its render loop; the server never sends
// frames. The mount point has phx-update="ignore" so LiveView patches never
// touch the canvas we append. destroyed() frees GPU memory, otherwise every
// visit to a case study and back would leak a WebGL context.
import {
  EdgesGeometry,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three"

const ACCENT = 0xa78bfa // --color-primary
const DIM = 0x5c6478 // --color-line-strong

// Wireframe of an icosahedron: edges only, no faces.
function wireframe(radius, detail, color, opacity) {
  const solid = new IcosahedronGeometry(radius, detail)
  const edges = new EdgesGeometry(solid)
  solid.dispose() // EdgesGeometry copied what it needs
  const material = new LineBasicMaterial({color, transparent: true, opacity})
  return new LineSegments(edges, material)
}

// three.js needs WebGL2. Probe first: letting WebGLRenderer fail would log
// console errors. Release the probe so it doesn't count toward the
// browser's context limit.
function webgl2Available() {
  const probe = document.createElement("canvas").getContext("webgl2")
  if (!probe) return false
  probe.getExtension("WEBGL_lose_context")?.loseContext()
  return true
}

export const Hero = {
  mounted() {
    if (!webgl2Available()) return // No WebGL: the headline stands on its own.

    let renderer
    try {
      renderer = new WebGLRenderer({antialias: true, alpha: true, powerPreference: "low-power"})
    } catch (_error) {
      return // No WebGL: leave the slot empty; the headline stands on its own.
    }

    this.renderer = renderer
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    Object.assign(renderer.domElement.style, {display: "block", width: "100%", height: "100%"})
    this.el.appendChild(renderer.domElement)

    this.scene = new Scene()
    this.camera = new PerspectiveCamera(40, 1, 0.1, 100)
    this.camera.position.z = 4.5

    this.outer = wireframe(1.35, 1, ACCENT, 0.9)
    this.inner = wireframe(0.7, 0, DIM, 0.8)
    this.scene.add(this.outer, this.inner)
    this.pose(0)

    // Size the drawing buffer to the container, at device resolution.
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.el)

    // Only animate when visible on screen and motion is allowed.
    this.onScreen = true
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting
      this.updateLoop()
    })
    this.intersectionObserver.observe(this.el)

    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    this.onMotionChange = () => this.updateLoop()
    this.motionQuery.addEventListener("change", this.onMotionChange)

    this.resize()
    this.updateLoop()
  },

  destroyed() {
    if (!this.renderer) return

    this.renderer.setAnimationLoop(null)
    this.resizeObserver.disconnect()
    this.intersectionObserver.disconnect()
    this.motionQuery.removeEventListener("change", this.onMotionChange)

    for (const mesh of [this.outer, this.inner]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.renderer.dispose()
    this.renderer.forceContextLoss() // release the context now, not at GC time
    this.renderer.domElement.remove()
    this.renderer = null
  },

  // Rotation as a function of time, so the static frame and the loop agree.
  pose(ms) {
    const t = ms * 0.001
    this.outer.rotation.set(0.35 + t * 0.06, 0.5 + t * 0.12, 0)
    this.inner.rotation.set(-0.2 - t * 0.09, 0.3 - t * 0.15, 0)
  },

  resize() {
    const {clientWidth: width, clientHeight: height} = this.el
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
  },

  updateLoop() {
    const animate = this.onScreen && !this.motionQuery.matches
    if (animate) {
      this.renderer.setAnimationLoop(ms => {
        this.pose(ms)
        this.renderer.render(this.scene, this.camera)
      })
    } else {
      this.renderer.setAnimationLoop(null)
      this.renderer.render(this.scene, this.camera) // one still frame
    }
  },
}
