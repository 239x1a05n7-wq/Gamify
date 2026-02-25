import './style.css'
import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass'


// Configuration
const WORLDS = [
  {
    title: "THE CORE",
    description: "Experience the primal energy of a dying star, where gravity bends light and time stands still.",
    color: "#ff3e00",
    emissive: "#ff3e00",
    position: { x: 0, y: 0, z: 0 }
  },
  {
    title: "ZENITH",
    description: "A crystalline sanctuary floating in the upper atmosphere of a gas giant. Pure, silent, and eternal.",
    color: "#00f2ff",
    emissive: "#00f2ff",
    position: { x: 15, y: 0, z: -5 }
  },
  {
    title: "ABYSS",
    description: "The deepest reaches of space where shadows hold substance and the silence is deafening.",
    color: "#7000ff",
    emissive: "#7000ff",
    position: { x: 30, y: 0, z: 0 }
  }
]

const CAREER_PATHS = [
  { name: "Frontend", color: "#61dafb", pos: { x: -8, y: 4, z: -5 }, type: 'torus' },
  { name: "Backend", color: "#3c873a", pos: { x: 8, y: -4, z: -5 }, type: 'box' },
  { name: "AI", color: "#ff00ff", pos: { x: -10, y: -5, z: -8 }, type: 'sphere' },
  { name: "Cybersecurity", color: "#ffcc00", pos: { x: 12, y: 6, z: -10 }, type: 'shield' }
]

class WorldSelector {
  constructor() {
    this.canvas = document.querySelector('#world-canvas')
    this.currentIndex = 0
    this.isTransitioning = false
    this.hoveredPath = null

    // Loading Manager
    this.loadingManager = new THREE.LoadingManager(() => {
      setTimeout(() => {
        document.querySelector('#loader').classList.add('hidden')
        this.startEntryAnimation()
      }, 500)
    })

    this.init()
    this.createLights()
    this.createWorlds()
    this.createCareerPaths()
    this.createParticles()
    this.addEventListeners()
    this.initXPSystem()
    this.animate()
  }

  initXPSystem() {
    this.xp = 12450
    this.level = 42
    this.xpPerLevel = 1000
    this.currentLevelXp = 650 // Starting at 65%

    // Set initial UI
    document.querySelector('#xp-counter').textContent = this.xp.toLocaleString()
    document.querySelector('#lvl-display').textContent = `LVL ${this.level}`
    document.querySelector('#progress-fill').style.width = `${(this.currentLevelXp / this.xpPerLevel) * 100}%`

    // Mission completion listeners
    document.querySelectorAll('.complete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const card = e.target.closest('.mission-card')
        const xpGain = parseInt(card.dataset.xp)
        this.addXP(xpGain)

        // Disable button and update status
        btn.disabled = true
        btn.textContent = 'COMPLETED'
        card.querySelector('.mission-status').textContent = 'COMPLETED'
        card.querySelector('.mission-status').classList.remove('available')
      })
    })
  }

  addXP(amount) {
    const targetXP = this.xp + amount
    const xpObj = { value: this.xp }

    // Animate XP number
    gsap.to(xpObj, {
      value: targetXP,
      duration: 1.5,
      ease: "power2.out",
      onUpdate: () => {
        document.querySelector('#xp-counter').textContent = Math.floor(xpObj.value).toLocaleString()
      }
    })

    this.xp = targetXP
    this.currentLevelXp += amount

    // Check for level up
    if (this.currentLevelXp >= this.xpPerLevel) {
      this.levelUp()
    } else {
      this.updateProgressBar()
    }
  }

  levelUp() {
    this.level++
    this.currentLevelXp -= this.xpPerLevel

    // Level up visual feedback
    const lvlDisplay = document.querySelector('#lvl-display')
    lvlDisplay.textContent = `LVL ${this.level}`
    lvlDisplay.classList.add('level-up-anim')
    setTimeout(() => lvlDisplay.classList.remove('level-up-anim'), 1000)

    // Reset progress bar then animate to new value
    gsap.to('#progress-fill', {
      width: '100%',
      duration: 0.5,
      ease: "power2.in",
      onComplete: () => {
        document.querySelector('#progress-fill').style.width = '0%'
        this.updateProgressBar()
      }
    })
  }

  updateProgressBar() {
    const percentage = (this.currentLevelXp / this.xpPerLevel) * 100
    gsap.to('#progress-fill', {
      width: `${percentage}%`,
      duration: 1.5,
      ease: "power4.out"
    })
  }

  init() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#050505')
    this.scene.fog = new THREE.FogExp2('#050505', 0.02)

    this.sizes = {
      width: window.innerWidth,
      height: window.innerHeight
    }

    this.camera = new THREE.PerspectiveCamera(75, this.sizes.width / this.sizes.height, 0.1, 1000)
    this.camera.position.set(0, 0, 50) // Start far for intro
    this.scene.add(this.camera)

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true
    })
    this.renderer.setSize(this.sizes.width, this.sizes.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.toneMapping = THREE.ReinhardToneMapping
    this.renderer.toneMappingExposure = 1.2

    // Post Processing
    const renderScene = new RenderPass(this.scene, this.camera)
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.sizes.width, this.sizes.height),
      1.5, // strength
      0.4, // radius
      0.85 // threshold
    )

    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(renderScene)
    this.composer.addPass(bloomPass)

    this.raycaster = new THREE.Raycaster()
    this.mouse = new THREE.Vector2()
  }

  createLights() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    this.scene.add(ambientLight)

    this.pointLight = new THREE.PointLight(0xffffff, 2, 100)
    this.pointLight.position.set(10, 10, 10)
    this.scene.add(this.pointLight)

    // Add a light that follows the current world
    this.worldLight = new THREE.PointLight('#fff', 5, 30)
    this.scene.add(this.worldLight)
  }

  createWorlds() {
    this.worldGroup = new THREE.Group()
    this.worlds = []

    WORLDS.forEach((data, index) => {
      const group = new THREE.Group()
      group.position.set(data.position.x, data.position.y, data.position.z)

      let geometry = new THREE.SphereGeometry(4, 64, 64)
      let material

      if (index === 1) { // Zenith (Glass)
        material = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(data.color),
          metalness: 0,
          roughness: 0.05,
          transmission: 0.95,
          thickness: 1.5,
          transparent: true,
          opacity: 1,
          emissive: new THREE.Color(data.emissive),
          emissiveIntensity: 0.1,
        })
      } else {
        material = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#0a0a0a'),
          roughness: 0.3,
          metalness: 0.7,
          emissive: new THREE.Color(data.emissive),
          emissiveIntensity: 0.3,
        })
      }

      const mesh = new THREE.Mesh(geometry, material)
      mesh.userData = { index, title: data.title }
      group.add(mesh)

      const glowGeo = new THREE.SphereGeometry(4.2, 64, 64)
      const glowMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(data.color),
        transparent: true,
        opacity: 0.08,
        side: THREE.BackSide
      })
      const glow = new THREE.Mesh(glowGeo, glowMat)
      group.add(glow)

      this.addWorldDecorations(group, index)

      this.worldGroup.add(group)
      this.worlds.push({ group, mesh, material, data })
    })

    this.scene.add(this.worldGroup)
    this.worldLight.position.copy(WORLDS[0].position)
  }

  createCareerPaths() {
    this.pathGroup = new THREE.Group()
    this.paths = []

    CAREER_PATHS.forEach((data) => {
      const group = new THREE.Group()
      group.position.set(data.pos.x, data.pos.y, data.pos.z)

      let geometry
      if (data.type === 'torus') geometry = new THREE.TorusKnotGeometry(0.8, 0.3, 100, 16)
      else if (data.type === 'box') geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2)
      else if (data.type === 'sphere') geometry = new THREE.IcosahedronGeometry(1.2, 1)
      else geometry = new THREE.CylinderGeometry(1, 1, 0.4, 6)

      const material = new THREE.MeshStandardMaterial({
        color: '#111',
        emissive: data.color,
        emissiveIntensity: 0.5,
        metalness: 0.9,
        roughness: 0.1
      })

      const mesh = new THREE.Mesh(geometry, material)
      mesh.userData = { type: 'path', name: data.name, color: data.color }
      group.add(mesh)

      // Float animation
      gsap.to(group.position, {
        y: group.position.y + 1,
        duration: 2 + Math.random() * 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
      })

      this.pathGroup.add(group)
      this.paths.push({ group, mesh, material })
    })

    this.scene.add(this.pathGroup)
  }

  startEntryAnimation() {
    gsap.to(this.camera.position, {
      z: 10,
      duration: 3,
      ease: "power4.out"
    })

    gsap.from('.header', { y: -50, opacity: 0, duration: 1.5, delay: 0.5, ease: "power4.out" })
    gsap.from('.world-info', { x: -50, opacity: 0, duration: 1.5, delay: 0.8, ease: "power4.out" })
    gsap.from('.footer', { y: 50, opacity: 0, duration: 1.5, delay: 1, ease: "power4.out" })

    // UI Floating animation
    gsap.to('.world-info', {
      y: 15,
      duration: 3,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut"
    })
  }

  addWorldDecorations(group, index) {
    if (index === 0) {
      const ringGeo = new THREE.TorusGeometry(6, 0.02, 16, 100)
      const ringMat = new THREE.MeshBasicMaterial({ color: '#ff3e00', transparent: true, opacity: 0.2 })
      const ring = new THREE.Mesh(ringGeo, ringMat)
      ring.rotation.x = Math.PI / 2
      group.add(ring)
    } else if (index === 1) {
      const crystalGeo = new THREE.OctahedronGeometry(0.3, 0)
      const crystalMat = new THREE.MeshStandardMaterial({ color: '#00ccff', emissive: '#00ccff', emissiveIntensity: 1 })
      for (let i = 0; i < 15; i++) {
        const c = new THREE.Mesh(crystalGeo, crystalMat)
        const a = Math.random() * Math.PI * 2
        const r = 5 + Math.random() * 2
        c.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 4, Math.sin(a) * r)
        c.rotation.set(Math.random(), Math.random(), Math.random())
        group.add(c)
      }
    } else if (index === 2) {
      const sphereGeo = new THREE.SphereGeometry(5.5, 32, 32)
      const sphereMat = new THREE.MeshBasicMaterial({ color: '#7000ff', transparent: true, opacity: 0.03, wireframe: true })
      group.add(new THREE.Mesh(sphereGeo, sphereMat))
    }
  }

  createParticles() {
    const geo = new THREE.BufferGeometry()
    const count = 3000
    const pos = new Float32Array(count * 3)

    for (let i = 0; i < count * 3; i++) {
      pos[i] = (Math.random() - 0.5) * 150
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({
      size: 0.05,
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      sizeAttenuation: true
    })

    this.particles = new THREE.Points(geo, mat)
    this.scene.add(this.particles)
  }

  addEventListeners() {
    window.addEventListener('resize', () => {
      this.sizes.width = window.innerWidth
      this.sizes.height = window.innerHeight
      this.camera.aspect = this.sizes.width / this.sizes.height
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(this.sizes.width, this.sizes.height)
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      this.composer.setSize(this.sizes.width, this.sizes.height)
    })

    document.querySelectorAll('.dot').forEach((dot, index) => {
      dot.addEventListener('click', () => this.goToWorld(index))
    })

    document.querySelector('#enter-btn').addEventListener('click', () => {
      this.showDashboard()
    })

    document.querySelector('#exit-dash').addEventListener('click', () => {
      this.hideDashboard()
    })


    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / this.sizes.width) * 2 - 1
      this.mouse.y = -(e.clientY / this.sizes.height) * 2 + 1

      // Move Custom Cursor
      gsap.to('.custom-cursor', {
        x: e.clientX,
        y: e.clientY,
        duration: 0,
      })
      gsap.to('.custom-cursor-follower', {
        x: e.clientX - 15,
        y: e.clientY - 15,
        duration: 0.2,
      })

      this.checkIntersections()
    })

    // Hover effects for cursor
    const interactiveElements = document.querySelectorAll('button, a, .dot')
    interactiveElements.forEach(el => {
      el.addEventListener('mouseenter', () => {
        gsap.to('.custom-cursor-follower', { scale: 1.5, borderColor: 'var(--accent-color)', duration: 0.3 })
        gsap.to('.custom-cursor', { scale: 0.5, duration: 0.3 })
      })
      el.addEventListener('mouseleave', () => {
        gsap.to('.custom-cursor-follower', { scale: 1, borderColor: 'rgba(255, 255, 255, 0.3)', duration: 0.3 })
        gsap.to('.custom-cursor', { scale: 1, duration: 0.3 })
      })
    })

    let isDragging = false
    let startX = 0
    window.addEventListener('mousedown', (e) => { isDragging = true; startX = e.clientX })
    window.addEventListener('mouseup', () => { isDragging = false })
    window.addEventListener('mousemove', (e) => {
      if (!isDragging || this.isTransitioning) return
      const deltaX = e.clientX - startX
      if (Math.abs(deltaX) > 80) {
        if (deltaX > 0 && this.currentIndex > 0) { this.goToWorld(this.currentIndex - 1); isDragging = false }
        else if (deltaX < 0 && this.currentIndex < WORLDS.length - 1) { this.goToWorld(this.currentIndex + 1); isDragging = false }
      }
    })

    // Click on World Meshes
    window.addEventListener('click', () => {
      if (this.isTransitioning) return
      this.raycaster.setFromCamera(this.mouse, this.camera)
      const worldIntersects = this.raycaster.intersectObjects(this.worlds.map(w => w.mesh))

      if (worldIntersects.length > 0) {
        const index = worldIntersects[0].object.userData.index
        if (index === this.currentIndex) {
          this.toggleZoom(true)
        } else {
          this.goToWorld(index)
        }
      }
    })
  }

  toggleZoom(isZooming) {
    this.isTransitioning = isZooming
    const world = WORLDS[this.currentIndex]

    if (isZooming) {
      gsap.to(this.camera.position, { x: world.position.x, y: world.position.y, z: 4.5, duration: 2, ease: "power4.inOut" })
      gsap.to('.ui-layer, .header, .footer', { opacity: 0, pointerEvents: 'none', duration: 1 })

      const back = document.createElement('div')
      back.id = 'temp-back'
      back.innerHTML = '← BACK'
      back.style.cssText = 'position:fixed;top:40px;left:40px;color:white;cursor:pointer;font-family:var(--font-display);letter-spacing:2px;z-index:200;opacity:0;'
      document.body.appendChild(back)
      gsap.to(back, { opacity: 0.6, duration: 1, delay: 1 })

      back.onclick = () => this.toggleZoom(false)
    } else {
      const back = document.getElementById('temp-back')
      if (back) gsap.to(back, { opacity: 0, duration: 0.5, onComplete: () => back.remove() })
      gsap.to(this.camera.position, { x: world.position.x, y: 0, z: 12, duration: 2, ease: "power3.inOut", onComplete: () => this.isTransitioning = false })
      gsap.to('.ui-layer, .header, .footer', { opacity: 1, pointerEvents: 'auto', duration: 1 })
    }
  }

  showDashboard() {
    this.isTransitioning = true
    const dashboard = document.querySelector('#dashboard')
    dashboard.classList.remove('hidden')

    // Ensure UI is synced with state
    document.querySelector('#xp-counter').textContent = this.xp.toLocaleString()
    document.querySelector('#lvl-display').textContent = `LVL ${this.level}`
    document.querySelector('#progress-fill').style.width = `${(this.currentLevelXp / this.xpPerLevel) * 100}%`

    // Cinematic Camera Zoom
    gsap.to(this.camera.position, {
      z: 5,
      duration: 2,
      ease: "power3.inOut"
    })
  }

  hideDashboard() {
    const dashboard = document.querySelector('#dashboard')
    dashboard.classList.add('hidden')

    gsap.to(this.camera.position, {
      z: 12,
      duration: 1.5,
      ease: "power3.inOut",
      onComplete: () => {
        this.isTransitioning = false
      }
    })
  }


  checkIntersections() {
    this.raycaster.setFromCamera(this.mouse, this.camera)
    const intersects = this.raycaster.intersectObjects(this.paths.map(p => p.mesh))

    if (intersects.length > 0) {
      if (this.hoveredPath !== intersects[0].object) {
        if (this.hoveredPath) this.resetPathHover(this.hoveredPath)
        this.hoveredPath = intersects[0].object
        this.animatePathHover(this.hoveredPath)
      }
    } else {
      if (this.hoveredPath) {
        this.resetPathHover(this.hoveredPath)
        this.hoveredPath = null
      }
    }
  }

  animatePathHover(obj) {
    gsap.to(obj.material, { emissiveIntensity: 5, duration: 0.3 })
    gsap.to(obj.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.3 })
    gsap.to('.custom-cursor-follower', { scale: 2, borderColor: obj.userData.color, duration: 0.3 })
  }

  resetPathHover(obj) {
    gsap.to(obj.material, { emissiveIntensity: 0.5, duration: 0.3 })
    gsap.to(obj.scale, { x: 1, y: 1, z: 1, duration: 0.3 })
    gsap.to('.custom-cursor-follower', { scale: 1, borderColor: 'rgba(255, 255, 255, 0.3)', duration: 0.3 })
  }


  goToWorld(index) {
    if (this.currentIndex === index || this.isTransitioning) return
    this.isTransitioning = true
    this.currentIndex = index

    const targetWorld = WORLDS[index]

    gsap.to(this.camera.position, {
      x: targetWorld.position.x,
      duration: 1.8,
      ease: "power3.inOut",
      onComplete: () => { this.isTransitioning = false }
    })

    gsap.to(this.worldLight.position, {
      x: targetWorld.position.x,
      duration: 1.8,
      ease: "power3.inOut"
    })

    gsap.to(this.worldLight.color, {
      r: new THREE.Color(targetWorld.color).r,
      g: new THREE.Color(targetWorld.color).g,
      b: new THREE.Color(targetWorld.color).b,
      duration: 1
    })

    this.updateUI(targetWorld, index)
  }

  updateUI(world, index) {
    gsap.to('.world-info', {
      opacity: 0,
      y: 20,
      duration: 0.4,
      onComplete: () => {
        document.querySelector('#world-title').textContent = world.title
        document.querySelector('#world-description').textContent = world.description
        document.querySelectorAll('.dot').forEach((dot, i) => dot.classList.toggle('active', i === index))
        gsap.to('.world-info', { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" })
      }
    })
  }

  animate() {
    const clock = new THREE.Clock()
    const tick = () => {
      const elapsedTime = clock.getElapsedTime()

      // World instances animation
      this.worlds.forEach((world, index) => {
        world.group.rotation.y = elapsedTime * (0.1 + index * 0.05)

        // Floating motion
        world.group.position.y = Math.sin(elapsedTime * 0.5 + index) * 0.15

        // Dynamic Glow
        if (world.mesh.material.emissiveIntensity) {
          world.mesh.material.emissiveIntensity = 0.2 + Math.sin(elapsedTime * 2) * 0.1
        }
      })

      // Career Paths animation
      this.paths.forEach((p, i) => {
        p.group.rotation.set(elapsedTime * 0.5, elapsedTime * 0.3, 0)
        p.group.position.x += Math.sin(elapsedTime + i) * 0.005
      })

      // Subtle camera parallax
      if (!this.isTransitioning) {
        const targetX = this.mouse.x * 0.5 + (WORLDS[this.currentIndex].position.x)
        const targetY = this.mouse.y * 0.5
        this.camera.position.x += (targetX - this.camera.position.x) * 0.05
        this.camera.position.y += (targetY - this.camera.position.y) * 0.05
        this.camera.lookAt(new THREE.Vector3(this.camera.position.x, 0, 0))
      }

      this.particles.rotation.y = elapsedTime * 0.05

      this.composer.render()
      window.requestAnimationFrame(tick)
    }
    tick()
  }
}

new WorldSelector()

