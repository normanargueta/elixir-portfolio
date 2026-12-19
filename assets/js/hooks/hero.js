// Hero: a live OTP supervision tree that crashes and heals itself.
//
// Portfolio.Application supervises three supervisors, each with a different
// restart strategy (one_for_one, one_for_all, rest_for_one). Workers crash
// every few seconds, or when clicked, and their supervisor restarts them
// according to its strategy. A small log prints what happened, Logger-style.
//
// The browser owns this element and its render loop; the server never sends
// frames. The mount point has phx-update="ignore" so LiveView patches never
// touch what we append. destroyed() frees GPU memory, otherwise every visit
// to a case study and back would leak a WebGL context.
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"

const COLOR = {
  accent: 0xa78bfa, // --color-primary
  soft: 0xc4b5fd,
  link: 0x5c6478, // --color-line-strong
  crash: 0xf87171,
  white: 0xffffff,
}

const TREE = {
  name: "Portfolio.Application",
  children: [
    {
      name: "Projects.Supervisor",
      strategy: "one_for_one",
      workers: ["Projects.Cache", "Projects.Indexer", "Projects.Feed", "Projects.Search"],
    },
    {
      name: "Live.Supervisor",
      strategy: "one_for_all",
      workers: ["Live.PubSub", "Live.Presence", "Live.Tracker"],
    },
    {
      name: "Telemetry.Supervisor",
      strategy: "rest_for_one",
      workers: ["Telemetry.Poller", "Telemetry.Pipeline", "Telemetry.Sink"],
    },
  ],
}

const REASONS = [
  "(RuntimeError) boom",
  "(ArithmeticError) bad argument in arithmetic expression",
  "(KeyError) key :id not found",
  "(exit) :timeout",
  "(MatchError) no match of right hand side value",
]

const ease = p => 1 - Math.pow(1 - p, 3)
const pick = list => list[Math.floor(Math.random() * list.length)]

// three.js needs WebGL2. Probe first: letting WebGLRenderer fail would log
// console errors. Release the probe so it doesn't count toward the
// browser's context limit.
function webgl2Available() {
  const probe = document.createElement("canvas").getContext("webgl2")
  if (!probe) return false
  probe.getExtension("WEBGL_lose_context")?.loseContext()
  return true
}

// Soft round sprite texture shared by glows, messages and crash fragments.
function glowTexture() {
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

export const Hero = {
  mounted() {
    if (!webgl2Available()) return // No WebGL: the headline stands on its own.

    let renderer
    try {
      renderer = new WebGLRenderer({antialias: true, alpha: true, powerPreference: "low-power"})
    } catch (_error) {
      return
    }
    this.renderer = renderer
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)

    this.motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    this.buildDom()
    this.buildScene()

    this.timeouts = new Set()
    this.timer = new Timer()
    this.tilt = {x: 0, y: 0}
    this.hovered = null
    this.spin = 0.4
    this.nextCrash = 2.5
    this.nextMessage = 0
    this.activeUntil = 0 // reduced motion: animate briefly after a click
    this.log(`[info] ${TREE.name} started 3 supervisors, ${this.workers.length} workers`)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.stage)

    // Only animate when visible on screen.
    this.onScreen = true
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting
      this.updateLoop()
    })
    this.intersectionObserver.observe(this.el)

    this.onMotionChange = () => this.updateLoop()
    this.motionQuery.addEventListener("change", this.onMotionChange)

    this.bindPointer()
    this.resize()
    this.updateLoop()
  },

  destroyed() {
    if (!this.renderer) return

    this.renderer.setAnimationLoop(null)
    this.resizeObserver.disconnect()
    this.intersectionObserver.disconnect()
    this.motionQuery.removeEventListener("change", this.onMotionChange)
    for (const id of this.timeouts) clearTimeout(id)

    this.scene.traverse(object => {
      object.geometry?.dispose()
      object.material?.dispose()
    })
    this.glow.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss() // release the context now, not at GC time
    this.el.replaceChildren()
    this.renderer = null
  },

  // ---------- DOM: stage (canvas + tooltip) and log ----------

  buildDom() {
    this.stage = document.createElement("div")
    this.stage.className = "relative aspect-square w-full"
    const canvas = this.renderer.domElement
    Object.assign(canvas.style, {display: "block", width: "100%", height: "100%"})

    this.tip = document.createElement("div")
    this.tip.className =
      "pointer-events-none absolute z-10 translate-x-3 translate-y-3 whitespace-nowrap rounded-md " +
      "border border-line bg-base-200 px-2 py-1 font-mono text-xs text-base-content opacity-0 transition-opacity"
    this.stage.append(canvas, this.tip)

    this.logEl = document.createElement("div")
    this.logEl.className = "h-[4.8em] overflow-hidden font-mono text-[11px] leading-[1.6] text-muted sm:text-xs"
    this.el.append(this.stage, this.logEl)
  },

  log(text, kind = "info") {
    const line = document.createElement("div")
    line.className = [
      "truncate",
      kind === "error" ? "text-[#F87171]" : kind === "ok" ? "text-[#C4B5FD]" : "text-line-strong",
    ].join(" ")
    line.textContent = text
    this.logEl.append(line)
    while (this.logEl.children.length > 3) this.logEl.firstChild.remove()
  },

  // ---------- scene ----------

  buildScene() {
    this.scene = new Scene()
    this.camera = new PerspectiveCamera(38, 1, 0.1, 100)
    this.camera.position.set(0, 0.85, 7.6)
    this.camera.lookAt(0, 0.15, 0)
    this.world = new Group()
    this.scene.add(this.world)
    this.glow = glowTexture()

    this.pickables = []
    this.links = []
    this.workers = []
    this.supervisors = []
    this.messages = []
    this.fragments = []

    this.root = this.makeNode("root", TREE.name)
    this.root.position.set(0, 1.5, 0)

    TREE.children.forEach((spec, i) => {
      const angle = (i / TREE.children.length) * Math.PI * 2 + Math.PI / 6
      const sup = this.makeNode("sup", spec.name)
      sup.position.set(Math.cos(angle) * 1.1, 0.2, Math.sin(angle) * 1.1)
      Object.assign(sup.userData, {strategy: spec.strategy, workers: []})
      this.supervisors.push(sup)
      this.makeLink(this.root, sup)

      spec.workers.forEach((name, j) => {
        const n = spec.workers.length
        const wa = angle + (j - (n - 1) / 2) * 0.36
        const home = new Vector3(Math.cos(wa) * 1.85, -1.15 + (j % 2) * 0.14, Math.sin(wa) * 1.85)
        const w = this.makeNode("worker", name)
        w.position.copy(home)
        Object.assign(w.userData, {sup, home, index: j, state: "alive", t: 0, crashed: false, shattered: false})
        w.userData.link = this.makeLink(sup, w)
        sup.userData.workers.push(w)
        this.workers.push(w)
      })
    })
  },

  glowMaterial(color, opacity = 1) {
    return new SpriteMaterial({
      map: this.glow,
      color,
      transparent: true,
      opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    })
  },

  makeNode(kind, name) {
    const size = kind === "root" ? 0.27 : kind === "sup" ? 0.2 : 0.085
    const group = new Group()
    let core
    if (kind === "worker") {
      core = new Mesh(new IcosahedronGeometry(size, 1), new MeshBasicMaterial({color: COLOR.accent}))
    } else {
      const solid = new IcosahedronGeometry(size, kind === "root" ? 1 : 0)
      core = new LineSegments(new EdgesGeometry(solid), new LineBasicMaterial({color: COLOR.accent}))
      solid.dispose()
    }
    const glow = new Sprite(this.glowMaterial(COLOR.accent, kind === "worker" ? 0.55 : 0.32))
    glow.scale.setScalar(size * (kind === "worker" ? 7 : 6))
    // Invisible, larger hit target for hover and click.
    const hit = new Mesh(
      new SphereGeometry(size * 2.2, 8, 8),
      new MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}),
    )
    group.add(core, glow, hit)
    group.userData = {kind, name, core, glow, pulse: 0, baseGlow: glow.material.opacity}
    hit.userData.node = group
    this.pickables.push(hit)
    this.world.add(group)
    return group
  },

  makeLink(a, b) {
    const geometry = new BufferGeometry().setFromPoints([new Vector3(), new Vector3()])
    const line = new Line(geometry, new LineBasicMaterial({color: COLOR.link, transparent: true, opacity: 0.75}))
    this.world.add(line)
    const link = {a, b, line}
    this.links.push(link)
    return link
  },

  // ---------- crash and restart, by strategy ----------

  crash(worker, reason) {
    const u = worker.userData
    if (u.state !== "alive") return
    const sup = u.sup.userData
    const alive = w => w.userData.state === "alive"
    let victims = [worker]
    if (sup.strategy === "one_for_all") victims = sup.workers.filter(alive)
    if (sup.strategy === "rest_for_one") victims = sup.workers.filter(w => w.userData.index >= u.index && alive(w))

    this.log(`[error] ${u.name} terminating ** ${reason}`, "error")
    for (const w of victims) Object.assign(w.userData, {state: "dying", t: 0, crashed: w === worker, shattered: false})

    const id = setTimeout(() => {
      this.timeouts.delete(id)
      if (!this.renderer) return
      u.sup.userData.pulse = 1
      const names = victims.map(v => v.userData.name.split(".")[1]).join(", ")
      this.log(`[info] ${sup.name} restarted ${names} (${sup.strategy})`, "ok")
      victims.forEach((w, k) => Object.assign(w.userData, {state: "restarting", t: -k * 0.14}))
    }, 1000)
    this.timeouts.add(id)
  },

  sendMessage() {
    const live = this.links.filter(l => l.b.userData.kind !== "worker" || l.b.userData.state === "alive")
    if (!live.length) return
    const sprite = new Sprite(this.glowMaterial(COLOR.soft, 0.95))
    sprite.scale.setScalar(0.13)
    this.world.add(sprite)
    this.messages.push({sprite, link: pick(live), t: 0, down: Math.random() < 0.6, duration: 0.8 + Math.random() * 0.5})
  },

  shatter(node) {
    for (let i = 0; i < 16; i++) {
      const sprite = new Sprite(this.glowMaterial(COLOR.crash, 1))
      sprite.scale.setScalar(0.07 + Math.random() * 0.06)
      sprite.position.copy(node.position)
      this.world.add(sprite)
      const velocity = new Vector3().randomDirection().multiplyScalar(0.7 + Math.random())
      this.fragments.push({sprite, velocity, life: 0})
    }
  },

  dropSprite(sprite) {
    this.world.remove(sprite)
    sprite.material.dispose()
  },

  // ---------- pointer: tilt, tooltip, click to crash ----------

  bindPointer() {
    const canvas = this.renderer.domElement
    const raycaster = new Raycaster()
    const pointer = new Vector2()

    const nodeAt = event => {
      const rect = canvas.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, this.camera)
      const hit = raycaster.intersectObjects(this.pickables, false)[0]
      return hit ? hit.object.userData.node : null
    }

    canvas.addEventListener("pointermove", event => {
      const rect = canvas.getBoundingClientRect()
      if (!this.motionQuery.matches) {
        this.tilt = {x: (event.clientX - rect.left) / rect.width - 0.5, y: (event.clientY - rect.top) / rect.height - 0.5}
      }
      this.hovered = nodeAt(event)
      canvas.style.cursor = this.hovered?.userData.kind === "worker" ? "pointer" : "default"
      if (this.hovered) {
        const u = this.hovered.userData
        const detail =
          u.kind === "worker" ? `supervised by ${u.sup.userData.name}` : u.kind === "sup" ? `strategy: ${u.strategy}` : "application"
        const small = document.createElement("div")
        small.className = "text-line-strong"
        small.textContent = detail
        this.tip.replaceChildren(u.name, small)
        this.tip.style.left = `${event.clientX - rect.left}px`
        this.tip.style.top = `${event.clientY - rect.top}px`
        this.tip.style.opacity = "1"
      } else {
        this.tip.style.opacity = "0"
      }
    })

    canvas.addEventListener("pointerleave", () => {
      this.tilt = {x: 0, y: 0}
      this.hovered = null
      this.tip.style.opacity = "0"
    })

    canvas.addEventListener("click", event => {
      const node = nodeAt(event)
      if (node?.userData.kind !== "worker") return
      this.crash(node, "(exit) :killed")
      this.activeUntil = performance.now() + 2500 // let the restart play out
      this.updateLoop()
    })
  },

  // ---------- sizing and loop ----------

  resize() {
    const {clientWidth: width, clientHeight: height} = this.stage
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.render(this.scene, this.camera)
  },

  // Reduced motion: no autonomous motion; animate only briefly after a click.
  wantsLoop() {
    if (!this.onScreen) return false
    return !this.motionQuery.matches || performance.now() < this.activeUntil
  },

  updateLoop() {
    if (this.wantsLoop()) {
      this.renderer.setAnimationLoop(ms => this.tick(ms))
    } else {
      this.renderer.setAnimationLoop(null)
      this.renderer.render(this.scene, this.camera) // one still frame
    }
  },

  setNodeColor(node, hex, mix = 1) {
    const color = new Color(hex)
    if (mix < 1) color.lerp(new Color(COLOR.accent), 1 - mix)
    node.userData.core.material.color.copy(color)
    node.userData.glow.material.color.copy(color)
  },

  tick(ms) {
    this.timer.update(ms)
    const dt = Math.min(this.timer.getDelta(), 0.05)
    const time = this.timer.getElapsed()
    const calm = this.motionQuery.matches

    if (!calm) this.spin += dt * 0.12
    this.world.rotation.y += (this.spin + this.tilt.x * 0.6 - this.world.rotation.y) * 0.06
    this.world.rotation.x += (this.tilt.y * 0.25 - this.world.rotation.x) * 0.06

    // Background chaos: a random worker crashes every few seconds.
    if (!calm && time > this.nextCrash) {
      const alive = this.workers.filter(w => w.userData.state === "alive")
      if (alive.length) this.crash(pick(alive), pick(REASONS))
      this.nextCrash = time + 3.2 + Math.random() * 2.2
    }
    if (!calm && time > this.nextMessage) {
      this.sendMessage()
      this.nextMessage = time + 0.12 + Math.random() * 0.18
    }

    // Root and supervisors: restart pulse.
    for (const node of [this.root, ...this.supervisors]) {
      const u = node.userData
      u.pulse = Math.max(0, u.pulse - dt * 1.6)
      node.scale.setScalar(1 + u.pulse * 0.55 + (node === this.hovered ? 0.15 : 0))
      u.glow.material.opacity = u.baseGlow + u.pulse * 0.6
      this.setNodeColor(node, COLOR.white, u.pulse)
    }

    // Workers: alive -> dying -> restarting -> alive.
    for (const w of this.workers) {
      const u = w.userData
      const linkMat = u.link.line.material
      if (u.state === "alive") {
        w.position.copy(u.home)
        const breathe = calm ? 1 : 1 + Math.sin(time * 2 + u.index) * 0.06
        w.scale.setScalar(breathe * (w === this.hovered ? 1.5 : 1))
        this.setNodeColor(w, COLOR.accent)
        linkMat.color.set(COLOR.link)
        linkMat.opacity = 0.75
      } else if (u.state === "dying") {
        u.t += dt
        if (u.crashed) {
          this.setNodeColor(w, COLOR.crash)
          linkMat.color.set(COLOR.crash)
          linkMat.opacity = Math.max(0.12, 0.9 - u.t)
          if (u.t < 0.22) {
            w.scale.setScalar(1 + u.t * 4)
          } else {
            if (!u.shattered) {
              this.shatter(w)
              u.shattered = true
            }
            w.scale.setScalar(0.0001)
          }
        } else {
          // Terminated by its supervisor (one_for_all / rest_for_one): shut down quietly.
          this.setNodeColor(w, COLOR.link)
          w.scale.setScalar(Math.max(0.0001, 1 - u.t * 2.2))
          linkMat.opacity = Math.max(0.1, 0.75 - u.t)
        }
      } else if (u.state === "restarting") {
        u.t += dt
        if (u.t < 0) {
          w.scale.setScalar(0.0001)
          continue
        }
        const p = Math.min(u.t / 0.65, 1)
        w.position.lerpVectors(u.sup.position, u.home, ease(p))
        w.scale.setScalar(ease(p))
        this.setNodeColor(w, COLOR.white, 1 - p)
        linkMat.color.set(COLOR.link)
        linkMat.opacity = 0.75 * p
        if (p >= 1) u.state = "alive"
      }
    }

    // Links follow their nodes.
    for (const {a, b, line} of this.links) {
      const pos = line.geometry.attributes.position
      pos.setXYZ(0, a.position.x, a.position.y, a.position.z)
      pos.setXYZ(1, b.position.x, b.position.y, b.position.z)
      pos.needsUpdate = true
    }

    // Messages travel along links.
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i]
      m.t += dt / m.duration
      const from = m.down ? m.link.a : m.link.b
      const to = m.down ? m.link.b : m.link.a
      m.sprite.position.lerpVectors(from.position, to.position, m.t)
      m.sprite.material.opacity = Math.sin(Math.PI * Math.min(m.t, 1)) * 0.95
      const dead = m.link.b.userData.kind === "worker" && m.link.b.userData.state !== "alive"
      if (m.t >= 1 || dead) {
        this.dropSprite(m.sprite)
        this.messages.splice(i, 1)
      }
    }

    // Crash fragments fly apart and fade.
    for (let i = this.fragments.length - 1; i >= 0; i--) {
      const f = this.fragments[i]
      f.life += dt
      f.sprite.position.addScaledVector(f.velocity, dt)
      f.velocity.multiplyScalar(0.95)
      f.sprite.material.opacity = Math.max(0, 1 - f.life / 0.9)
      if (f.life > 0.9) {
        this.dropSprite(f.sprite)
        this.fragments.splice(i, 1)
      }
    }

    this.renderer.render(this.scene, this.camera)
    if (!this.wantsLoop()) this.updateLoop() // reduced motion: stop once the click has played out
  },
}
