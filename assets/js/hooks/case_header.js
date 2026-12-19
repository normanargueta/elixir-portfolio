// Case-study header: a small Three.js scene themed to the project
// (assets/js/three/scenes.js), picked by the element's data-scene slug.
//
// Same rules as the hero: the mount has phx-update="ignore", the scene
// pauses off screen, reduced motion gets one settled still frame, and
// destroyed() frees GPU memory so page changes never leak a WebGL context.
import {Group, PerspectiveCamera, Scene, Timer, WebGLRenderer} from "three"
import {disposeTree, glowTexture, webgl2Available} from "../three/common"
import {buildScene} from "../three/scenes"

export const CaseHeader = {
  mounted() {
    if (!webgl2Available()) return // No WebGL: the page starts with its title.

    let renderer
    try {
      renderer = new WebGLRenderer({antialias: true, alpha: true, powerPreference: "low-power"})
    } catch (_error) {
      return
    }
    this.renderer = renderer
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)

    this.stage = document.createElement("div")
    this.stage.className =
      "mt-6 h-56 w-full overflow-hidden rounded-box border border-line bg-base-200/40 sm:h-64 md:h-72"
    Object.assign(renderer.domElement.style, {display: "block", width: "100%", height: "100%"})
    this.stage.append(renderer.domElement)
    this.el.append(this.stage)

    this.scene = new Scene()
    this.camera = new PerspectiveCamera(35, 2.5, 0.1, 100)
    this.camera.position.set(0, 0, 7)
    this.world = new Group()
    this.scene.add(this.world)
    this.glow = glowTexture()
    this.content = buildScene(this.el.dataset.scene, {world: this.world, glow: this.glow, camera: this.camera})
    this.timer = new Timer()
    this.elapsed = 0

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.stage)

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
    disposeTree(this.scene)
    this.glow.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss() // release the context now, not at GC time
    this.el.replaceChildren()
    this.renderer = null
  },

  // Fit the scene's ~6.8 x 3.2 layout into the header at any aspect ratio.
  resize() {
    const {clientWidth: width, clientHeight: height} = this.stage
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    const aspect = width / height
    this.camera.aspect = aspect
    const halfFov = (this.camera.fov * Math.PI) / 360
    const fitHeight = 3.4 / (2 * Math.tan(halfFov))
    const fitWidth = 7.2 / (2 * Math.tan(halfFov) * aspect)
    this.camera.position.z = Math.max(fitHeight, fitWidth)
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
  },

  step(dt) {
    this.elapsed += dt
    this.content.update(dt, this.elapsed)
  },

  updateLoop() {
    if (this.onScreen && !this.motionQuery.matches) {
      this.renderer.setAnimationLoop(() => {
        this.timer.update() // own clock; mixing in the loop timestamp gives a negative first delta
        this.step(Math.min(Math.max(this.timer.getDelta(), 0), 0.05))
        this.renderer.render(this.scene, this.camera)
      })
    } else {
      this.renderer.setAnimationLoop(null)
      // Reduced motion: run the scene forward to a settled state, then hold one frame.
      if (this.elapsed === 0) for (let i = 0; i < 150; i++) this.step(1 / 60)
      this.renderer.render(this.scene, this.camera)
    }
  },
}
