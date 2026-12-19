// Case-study header scenes, one per project slug. Each scene builds into
// `world` and returns {update(dt, t)}. The CaseHeader hook owns the renderer,
// the loop and disposal (everything under `world` is freed on unmount).
// Layout budget: roughly x ±3.3, y ±1.5 so scenes fit wide and narrow headers.
import {
  BufferGeometry,
  Color,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Vector3,
} from "three"
import {COLOR, glowSprite, particles, textSprite} from "./common"

const PALETTE = [COLOR.accent, COLOR.teal, COLOR.amber, COLOR.pink, COLOR.soft]
const ease = p => 1 - Math.pow(1 - p, 3)
const rand = (a, b) => a + Math.random() * (b - a)

function line(points, color, opacity = 0.8) {
  const geometry = new BufferGeometry().setFromPoints(points)
  return new Line(geometry, new LineBasicMaterial({color, transparent: true, opacity}))
}

function wireIco(radius, detail, color, opacity = 0.9) {
  const solid = new IcosahedronGeometry(radius, detail)
  const mesh = new LineSegments(new EdgesGeometry(solid), new LineBasicMaterial({color, transparent: true, opacity}))
  solid.dispose()
  return mesh
}

function setColor(colors, i, hex) {
  const c = new Color(hex)
  colors[i * 3] = c.r
  colors[i * 3 + 1] = c.g
  colors[i * 3 + 2] = c.b
}

// LiveRoute: drivers moving along intercity routes across El Salvador.
function liveRoute({world, glow}) {
  const project = ([lon, lat]) => new Vector3((lon + 88.9) * 2.3, (lat - 13.72) * 2.3, 0)
  const outline = [
    [-90.12, 13.73], [-89.9, 13.95], [-89.62, 14.2], [-89.35, 14.42], [-89.1, 14.35], [-88.75, 14.2],
    [-88.45, 14.02], [-88.15, 13.98], [-87.8, 13.9], [-87.7, 13.8], [-87.78, 13.45], [-87.9, 13.18],
    [-88.48, 13.17], [-88.85, 13.26], [-89.26, 13.48], [-89.81, 13.53], [-90.12, 13.73],
  ].map(project)
  const map = new Group()
  map.add(line(outline, COLOR.accent, 0.85))

  const city = {
    sanSalvador: project([-89.19, 13.69]), santaAna: project([-89.56, 13.99]), sanMiguel: project([-88.18, 13.48]),
    laLibertad: project([-89.32, 13.49]), sonsonate: project([-89.72, 13.72]), usulutan: project([-88.44, 13.35]),
    chalatenango: project([-88.94, 14.03]),
  }
  const routes = [
    ["sanSalvador", "santaAna"], ["sanSalvador", "sanMiguel"], ["sanSalvador", "laLibertad"], ["santaAna", "sonsonate"],
    ["sanMiguel", "usulutan"], ["sanSalvador", "chalatenango"], ["laLibertad", "sonsonate"], ["usulutan", "laLibertad"],
  ].map(([a, b]) => [city[a], city[b]])
  routes.forEach(([a, b], i) => map.add(line([a, b], PALETTE[i % PALETTE.length], 0.35)))

  for (const position of Object.values(city)) {
    const dot = glowSprite(glow, COLOR.soft, 0.6)
    dot.scale.setScalar(0.28)
    dot.position.copy(position)
    map.add(dot)
  }

  const count = 20
  const drivers = Array.from({length: count}, (_, i) => ({
    route: i % routes.length, t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, speed: rand(0.08, 0.16),
  }))
  const cloud = particles(glow, count, 0.32, {vertexColors: true})
  drivers.forEach((d, i) => setColor(cloud.colors, i, PALETTE[d.route % PALETTE.length]))
  map.add(cloud.points)

  map.rotation.x = -0.55
  world.add(map)
  const p = new Vector3()

  return {
    update(dt, t) {
      map.rotation.z = Math.sin(t * 0.15) * 0.06
      drivers.forEach((d, i) => {
        d.t += d.dir * d.speed * dt
        if (d.t > 1 || d.t < 0) {
          d.dir *= -1
          d.t = Math.min(1, Math.max(0, d.t))
        }
        const [a, b] = routes[d.route]
        p.lerpVectors(a, b, d.t)
        cloud.positions.set([p.x, p.y, 0.02], i * 3)
      })
      cloud.geometry.attributes.position.needsUpdate = true
    },
  }
}

// Dungeon Telemetry: game clients -> Kafka partitions (keyed by session) -> Broadway.
function dungeonTelemetry({world, glow}) {
  const clients = [-1.2, -0.4, 0.4, 1.2].map(y => new Vector3(-3, y, 0))
  const lanes = [-0.7, 0, 0.7].map(y => [new Vector3(-1.2, y, 0), new Vector3(1.4, y, 0)])
  const consumer = new Vector3(2.9, 0, 0)

  clients.forEach((c, i) => {
    const box = wireIco(0.16, 0, PALETTE[i], 0.9)
    box.position.copy(c)
    world.add(box)
  })
  for (const [a, b] of lanes) world.add(line([a, b], COLOR.link, 0.9))
  const label = textSprite("events", {color: "#5C6478", height: 0.22})
  label.position.set(0.1, 1.15, 0)
  world.add(label)
  const broadway = wireIco(0.34, 1, COLOR.accent)
  broadway.position.copy(consumer)
  world.add(broadway)
  const halo = glowSprite(glow, COLOR.accent, 0.35)
  halo.scale.setScalar(1.6)
  halo.position.copy(consumer)
  world.add(halo)

  const count = 140
  const events = Array.from({length: count}, () => ({alive: false, s: 0, client: 0, speed: 1}))
  const cloud = particles(glow, count, 0.2, {vertexColors: true})
  world.add(cloud.points)
  let spawnIn = 0
  let pulse = 0
  const p = new Vector3()

  return {
    update(dt) {
      spawnIn -= dt
      if (spawnIn <= 0) {
        const e = events.find(ev => !ev.alive)
        if (e) Object.assign(e, {alive: true, s: 0, client: Math.floor(Math.random() * clients.length), speed: rand(0.9, 1.3)})
        spawnIn = 0.05
      }
      events.forEach((e, i) => {
        if (!e.alive) {
          cloud.positions.set([0, 0, -50], i * 3)
          return
        }
        e.s += dt * e.speed
        const [a, b] = lanes[e.client % lanes.length] // same session -> same partition
        if (e.s < 1) p.lerpVectors(clients[e.client], a, ease(e.s))
        else if (e.s < 2.4) p.lerpVectors(a, b, (e.s - 1) / 1.4)
        else if (e.s < 3) p.lerpVectors(b, consumer, ease((e.s - 2.4) / 0.6))
        else {
          e.alive = false
          pulse = 1
        }
        cloud.positions.set([p.x, p.y, p.z], i * 3)
        setColor(cloud.colors, i, PALETTE[e.client])
      })
      cloud.geometry.attributes.position.needsUpdate = true
      cloud.geometry.attributes.color.needsUpdate = true
      pulse = Math.max(0, pulse - dt * 3)
      broadway.rotation.y += dt * 0.6
      broadway.scale.setScalar(1 + pulse * 0.15)
      halo.material.opacity = 0.3 + pulse * 0.25
    },
  }
}

// Elixir Claude Agents: the think -> act -> observe loop calling tools.
function claudeAgents({world, glow}) {
  const center = new Vector3(-1, 0, 0)
  const ring = []
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2
    ring.push(new Vector3(center.x + Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0))
  }
  world.add(line(ring, COLOR.link, 0.8))

  const stepAngles = [Math.PI / 2, -Math.PI / 6, (7 * Math.PI) / 6] // think, act, observe
  const steps = ["think", "act", "observe"].map((name, i) => {
    const pos = new Vector3(center.x + Math.cos(stepAngles[i]) * 1.25, Math.sin(stepAngles[i]) * 1.25, 0)
    const node = wireIco(0.17, 0, COLOR.accent)
    node.position.copy(pos)
    const label = textSprite(name, {height: 0.24})
    label.position.copy(pos).add(new Vector3(0, i === 0 ? 0.38 : -0.38, 0))
    world.add(node, label)
    return {pos, node}
  })

  const tools = ["knowledge_base", "web_search", "run_elixir"].map((name, i) => {
    const pos = new Vector3(2.1, 0.9 - i * 0.9, 0)
    const node = wireIco(0.12, 0, COLOR.link)
    node.position.copy(pos)
    const label = textSprite(name, {color: "#A9B0BE", height: 0.2})
    label.position.set(pos.x + 0.25 + label.scale.x / 2, pos.y, 0)
    world.add(node, label, line([steps[1].pos, pos], COLOR.link, 0.45))
    return {pos, node, glow: 0}
  })

  const spark = glowSprite(glow, COLOR.white, 1)
  spark.scale.setScalar(0.45)
  const call = glowSprite(glow, COLOR.teal, 0)
  call.scale.setScalar(0.35)
  world.add(spark, call)

  let angle = stepAngles[0]
  let callState = null // {tool, t}

  return {
    update(dt) {
      if (!callState) {
        const before = angle
        angle -= dt * 1.4 // clockwise: think -> act -> observe
        const act = stepAngles[1]
        const crossed = (a, b, x) => {
          const norm = v => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
          const [na, nb, nx] = [norm(a), norm(b), norm(x)]
          return na >= nb ? nx <= na && nx > nb : nx <= na || nx > nb
        }
        if (crossed(before, angle, act)) callState = {tool: tools[Math.floor(Math.random() * tools.length)], t: 0}
      } else {
        callState.t += dt * 1.6
        const out = callState.t < 1
        const k = out ? ease(callState.t) : 1 - ease(callState.t - 1)
        call.position.lerpVectors(steps[1].pos, callState.tool.pos, k)
        call.material.opacity = 0.9
        if (callState.t >= 1) callState.tool.glow = 1
        if (callState.t >= 2) {
          callState = null
          call.material.opacity = 0
        }
      }
      spark.position.set(center.x + Math.cos(angle) * 1.25, Math.sin(angle) * 1.25, 0)

      steps.forEach(s => {
        const near = s.pos.distanceTo(spark.position) < 0.45
        s.node.material.color.set(near ? COLOR.white : COLOR.accent)
        s.node.rotation.y += dt * 0.8
      })
      tools.forEach(tl => {
        tl.glow = Math.max(0, tl.glow - dt * 1.2)
        tl.node.material.color.set(tl.glow > 0 ? COLOR.teal : COLOR.link)
        tl.node.scale.setScalar(1 + tl.glow * 0.6)
      })
    },
  }
}

// Global Elixir Meetup · El Salvador: a globe with arcs from San Salvador.
function meetup({world, glow}) {
  const R = 1.45
  const globe = new Group()
  const toVec = (lat, lon, r = R) => {
    const phi = (lat * Math.PI) / 180
    const theta = (lon * Math.PI) / 180
    return new Vector3(r * Math.cos(phi) * Math.sin(theta), r * Math.sin(phi), r * Math.cos(phi) * Math.cos(theta))
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = []
    for (let lon = 0; lon <= 360; lon += 10) pts.push(toVec(lat, lon))
    globe.add(line(pts, COLOR.link, 0.35))
  }
  for (let lon = 0; lon < 360; lon += 30) {
    const pts = []
    for (let lat = -90; lat <= 90; lat += 10) pts.push(toVec(lat, lon))
    globe.add(line(pts, COLOR.link, 0.25))
  }

  const home = toVec(13.69, -89.19)
  const cities = [
    [19.43, -99.13], [4.71, -74.07], [-23.55, -46.63], [-34.6, -58.38], [40.42, -3.7], [51.51, -0.13], [52.52, 13.4],
    [50.06, 19.94], [-1.29, 36.82], [12.97, 77.59], [35.68, 139.69], [-33.87, 151.21], [37.77, -122.42], [40.71, -74.0],
    [43.65, -79.38],
  ]
  const arcs = cities.map(([lat, lon]) => {
    const end = toVec(lat, lon)
    const mid = home.clone().add(end).multiplyScalar(0.5)
    mid.setLength(R + 0.12 + home.distanceTo(end) * 0.18)
    const pts = []
    for (let i = 0; i <= 32; i++) {
      const s = i / 32
      const a = home.clone().multiplyScalar((1 - s) ** 2)
      a.add(mid.clone().multiplyScalar(2 * (1 - s) * s))
      a.add(end.clone().multiplyScalar(s * s))
      pts.push(a)
    }
    globe.add(line(pts, COLOR.accent, 0.4))
    const dot = glowSprite(glow, COLOR.soft, 0.7)
    dot.scale.setScalar(0.18)
    dot.position.copy(end)
    globe.add(dot)
    return pts
  })
  const homeGlow = glowSprite(glow, COLOR.amber, 1)
  homeGlow.scale.setScalar(0.45)
  homeGlow.position.copy(home)
  globe.add(homeGlow)

  const pulses = arcs.map((pts, i) => ({pts, t: i / arcs.length}))
  const cloud = particles(glow, pulses.length, 0.22, {color: COLOR.white})
  globe.add(cloud.points)

  globe.rotation.set(0.25, (89.19 * Math.PI) / 180 - 0.5, 0)
  world.add(globe)
  const base = globe.rotation.y

  return {
    update(dt, t) {
      globe.rotation.y = base + Math.sin(t * 0.12) * 0.6
      homeGlow.scale.setScalar(0.4 + Math.sin(t * 3) * 0.06)
      pulses.forEach((pl, i) => {
        pl.t = (pl.t + dt * 0.35) % 1
        const f = pl.t * (pl.pts.length - 1)
        const a = pl.pts[Math.floor(f)]
        const b = pl.pts[Math.min(pl.pts.length - 1, Math.floor(f) + 1)]
        const x = f - Math.floor(f)
        cloud.positions.set([a.x + (b.x - a.x) * x, a.y + (b.y - a.y) * x, a.z + (b.z - a.z) * x], i * 3)
      })
      cloud.geometry.attributes.position.needsUpdate = true
    },
  }
}

// Nerves Weather Station: live sensor readings scrolling, pushed to two synced dashboards.
function weather({world, glow}) {
  const N = 90
  const x0 = -3.1
  const x1 = 1.2
  const sensors = [
    {color: COLOR.amber, y: 0.9, amp: 0.28, freq: 0.9},
    {color: COLOR.teal, y: 0, amp: 0.18, freq: 0.5},
    {color: COLOR.accent, y: -0.9, amp: 0.32, freq: 1.4},
  ].map(s => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(N * 3), 3))
    const strip = new Line(geometry, new LineBasicMaterial({color: s.color, transparent: true, opacity: 0.9}))
    const head = glowSprite(glow, s.color, 1)
    head.scale.setScalar(0.3)
    world.add(strip, head)
    return {...s, geometry, head, phase: Math.random() * 10}
  })

  const screens = [0.55, -0.55].map(y => {
    const pts = [new Vector3(2.2, y - 0.38, 0), new Vector3(3.2, y - 0.38, 0), new Vector3(3.2, y + 0.38, 0), new Vector3(2.2, y + 0.38, 0)]
    const frame = new LineLoop(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({color: COLOR.link, transparent: true, opacity: 0.9}))
    world.add(frame)
    return frame
  })
  const tabLabel = textSprite("2 tabs · in sync", {color: "#5C6478", height: 0.18})
  tabLabel.position.set(2.7, -1.2, 0)
  world.add(tabLabel)

  const packets = particles(glow, 6, 0.22, {color: COLOR.white})
  world.add(packets.points)
  let flash = 0
  let readingIn = 0
  let packetT = 1

  const value = (s, t) => Math.sin(t * s.freq + s.phase) * s.amp * 0.7 + Math.sin(t * s.freq * 2.7 + s.phase) * s.amp * 0.3

  return {
    update(dt, t) {
      for (const s of sensors) {
        const pos = s.geometry.attributes.position
        for (let i = 0; i < N; i++) {
          const age = (N - 1 - i) * 0.08
          pos.setXYZ(i, x0 + ((x1 - x0) * i) / (N - 1), s.y + value(s, t - age), 0)
        }
        pos.needsUpdate = true
        s.head.position.set(x1, s.y + value(s, t), 0)
      }

      readingIn -= dt
      if (readingIn <= 0) {
        readingIn = 1.4
        packetT = 0
      }
      if (packetT < 1) {
        packetT = Math.min(1, packetT + dt * 1.8)
        sensors.forEach((s, i) => {
          screens.forEach((_, j) => {
            const to = new Vector3(2.2, j === 0 ? 0.55 : -0.55, 0)
            const p = s.head.position.clone().lerp(to, ease(packetT))
            packets.positions.set([p.x, p.y, p.z], (i * 2 + j) * 3)
          })
        })
        if (packetT >= 1) flash = 1
      } else {
        packets.positions.fill(-50)
      }
      packets.geometry.attributes.position.needsUpdate = true
      flash = Math.max(0, flash - dt * 2)
      for (const frame of screens) frame.material.color.set(flash > 0.05 ? COLOR.soft : COLOR.link)
    },
  }
}

// Phoenix Load Test: k6 virtual users ramping up against a Phoenix server.
function loadTest({world, glow}) {
  const server = new Vector3(2.4, 0, 0)
  const core = wireIco(0.42, 1, COLOR.accent)
  core.position.copy(server)
  const halo = glowSprite(glow, COLOR.accent, 0.3)
  halo.scale.setScalar(2)
  halo.position.copy(server)
  world.add(core, halo)
  const ringPts = []
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2
    ringPts.push(new Vector3(Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0))
  }
  const ring = line(ringPts, COLOR.soft, 0.6)
  ring.position.copy(server)
  world.add(ring)

  const label = textSprite("k6 · 260 VUs", {color: "#A9B0BE", height: 0.22}) // widest text sets the canvas width
  label.position.set(-2.2, 1.35, 0)
  world.add(label)
  const labelCanvas = label.material.map.image
  let shownVus = -1
  const redraw = vus => {
    const g = labelCanvas.getContext("2d")
    g.clearRect(0, 0, labelCanvas.width, labelCanvas.height)
    g.font = "600 48px 'JetBrains Mono', ui-monospace, monospace"
    g.fillStyle = "#A9B0BE"
    g.textBaseline = "middle"
    g.fillText(`k6 · ${vus} VUs`, 12, 38)
    label.material.map.needsUpdate = true
  }

  const max = 260
  const users = Array.from({length: max}, () => ({alive: false, s: 0, from: new Vector3(), speed: 1}))
  const cloud = particles(glow, max, 0.13, {color: COLOR.teal})
  world.add(cloud.points)
  const p = new Vector3()
  let hits = 0

  // k6-style stages over a 14s cycle: ramp up, hold, ramp down, rest.
  const target = t => {
    const c = t % 14
    if (c < 5) return c / 5
    if (c < 9) return 1
    if (c < 12) return 1 - (c - 9) / 3
    return 0
  }

  return {
    update(dt, t) {
      const want = Math.round(target(t) * max)
      const alive = users.filter(u => u.alive).length
      let spawn = Math.min(6, want - alive)
      for (const u of users) {
        if (spawn <= 0) break
        if (u.alive) continue
        u.alive = true
        u.s = 0
        u.speed = rand(0.35, 0.6)
        u.from.set(-3.3, rand(-1.4, 1.4), rand(-0.6, 0.6))
        spawn--
      }
      hits *= Math.pow(0.1, dt)
      users.forEach((u, i) => {
        if (!u.alive) {
          cloud.positions.set([0, 0, -50], i * 3)
          return
        }
        u.s += dt * u.speed
        if (u.s >= 1) {
          hits += 1
          const busy = users.filter(v => v.alive).length > want
          u.s = 0 // iterate again, unless the ramp-down retires this VU
          if (busy) u.alive = false
        }
        p.lerpVectors(u.from, server, ease(u.s))
        cloud.positions.set([p.x, p.y, p.z], i * 3)
      })
      cloud.geometry.attributes.position.needsUpdate = true

      const load = Math.min(1, hits / 40)
      core.rotation.y += dt * (0.3 + load * 2)
      ring.rotation.z -= dt * (0.2 + load * 3)
      halo.material.opacity = 0.2 + load * 0.45
      const vus = Math.round(alive / 10) * 10
      if (vus !== shownVus) {
        shownVus = vus
        redraw(vus)
      }
    },
  }
}

// mnemoji: kanji assembling themselves from particles.
function mnemoji({world, glow}) {
  const KANJI = ["木", "林", "森", "愛", "安"]
  const N = 900
  const targets = KANJI.map(k => sampleGlyph(k, N))
  const cloud = particles(glow, N, 0.15, {color: COLOR.soft})
  world.add(cloud.points)
  const scatter = Float32Array.from({length: N * 3}, (_, i) => (i % 3 === 2 ? rand(-1, 1) : rand(-3.3, 3.3) * (i % 3 === 1 ? 0.45 : 1)))
  cloud.positions.set(scatter)
  const from = Float32Array.from(scatter)
  let index = 0
  let phase = 0 // 0..1 assemble, 1..2.4 hold, 2.4..3.2 scatter
  const spin = new Group()
  world.add(spin)
  spin.add(cloud.points)

  return {
    update(dt, t) {
      phase += dt / 1.4
      const to = targets[index]
      for (let i = 0; i < N * 3; i++) {
        let v
        if (phase < 1) v = from[i] + (to[i] - from[i]) * ease(phase)
        else if (phase < 2.4) v = to[i]
        else v = to[i] + (scatter[i] - to[i]) * ease(Math.min(1, (phase - 2.4) / 0.8)) * 0.6
        cloud.positions[i] = v
      }
      cloud.geometry.attributes.position.needsUpdate = true
      spin.rotation.y = Math.sin(t * 0.4) * 0.25
      if (phase >= 3.2) {
        from.set(cloud.positions)
        index = (index + 1) % KANJI.length
        phase = 0
      }
    },
  }
}

// Points inside a glyph rendered with a Japanese system font, centred, ~2.6 units tall.
function sampleGlyph(char, n) {
  const size = 160
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const g = canvas.getContext("2d")
  g.fillStyle = "#fff"
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.font = `700 ${size * 0.86}px "Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", sans-serif`
  g.fillText(char, size / 2, size / 2 + 4)
  const data = g.getImageData(0, 0, size, size).data
  const inside = []
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) if (data[(y * size + x) * 4 + 3] > 128) inside.push([x, y])
  }
  const out = new Float32Array(n * 3)
  const scale = 2.7 / size
  for (let i = 0; i < n; i++) {
    const [x, y] = inside.length ? inside[Math.floor(Math.random() * inside.length)] : [size / 2, size / 2]
    out[i * 3] = (x - size / 2) * scale + rand(-0.01, 0.01)
    out[i * 3 + 1] = -(y - size / 2) * scale
    out[i * 3 + 2] = rand(-0.08, 0.08)
  }
  return out
}

// Fallback for a project without its own scene: a slow constellation.
function constellation({world, glow}) {
  const N = 70
  const cloud = particles(glow, N, 0.16, {color: COLOR.soft})
  const drift = []
  for (let i = 0; i < N; i++) {
    cloud.positions.set([rand(-3.3, 3.3), rand(-1.4, 1.4), rand(-0.8, 0.8)], i * 3)
    drift.push(new Vector3(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(0.08))
  }
  world.add(cloud.points)
  return {
    update(dt) {
      for (let i = 0; i < N; i++) {
        for (const [k, lim] of [[0, 3.3], [1, 1.4]]) {
          const j = i * 3 + k
          cloud.positions[j] += drift[i].getComponent(k) * dt
          if (Math.abs(cloud.positions[j]) > lim) drift[i].setComponent(k, -drift[i].getComponent(k))
        }
      }
      cloud.geometry.attributes.position.needsUpdate = true
    },
  }
}

export const SCENES = {
  "live-route": liveRoute,
  "dungeon-telemetry": dungeonTelemetry,
  "elixir-claude-agents": claudeAgents,
  "gem-el-salvador": meetup,
  "nerves-weather-station": weather,
  "phoenix-load-test": loadTest,
  mnemoji,
}

export function buildScene(slug, ctx) {
  return (SCENES[slug] || constellation)(ctx)
}
