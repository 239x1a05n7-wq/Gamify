import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass'


// Configuration
const WORLDS = [
    {
        title: "FRONTEND",
        description: "Design immersive user experiences. Master React, animations, UI systems, and performance optimization.",
        color: "#61dafb",
        emissive: "#61dafb",
        position: { x: 0, y: 0, z: 0 }
    },
    {
        title: "BACKEND",
        description: "Design scalable APIs, manage databases, and power modern applications.",
        color: "#3c873a",
        emissive: "#3c873a",
        position: { x: 15, y: 0, z: -5 }
    },
    {
        title: "AI / ML",
        description: "Build intelligent systems that learn, adapt, and solve real-world problems.",
        color: "#ff00ff",
        emissive: "#ff00ff",
        position: { x: 30, y: 0, z: 0 }
    },
    {
        title: "SECURITY",
        description: "Protect digital infrastructure. Understand threats. Defend systems.",
        color: "#ffcc00",
        emissive: "#ffcc00",
        position: { x: 45, y: 0, z: -5 }
    }
]

const CAREER_PATHS = [] // Domains are now primary worlds

const SKILL_MAP_DATA = [
    { id: 'foundations', name: 'Foundations', x: 500, y: 80, xp_req: 0 },
    { id: 'interface', name: 'Interface Eng.', x: 300, y: 200, xp_req: 2000, depends: ['foundations'] },
    { id: 'systems', name: 'Systems Arch.', x: 700, y: 200, xp_req: 5000, depends: ['foundations'] },
    { id: 'fullstack', name: 'Engineering Lead', x: 500, y: 350, xp_req: 10000, depends: ['interface', 'systems'] },
    { id: 'security', name: 'Sec-Ops', x: 200, y: 450, xp_req: 15000, depends: ['interface'] },
    { id: 'devops', name: 'Cloud Architect', x: 800, y: 450, xp_req: 18000, depends: ['systems'] },
    { id: 'ai', name: 'Artificial Intelligence', x: 500, y: 550, xp_req: 25000, depends: ['fullstack'] }
]

class WorldSelector {
    constructor() {
        this.canvas = document.querySelector('#world-canvas')
        this.currentIndex = 0
        this.isTransitioning = false
        this.hoveredPath = null
        this.hoveredWorldIndex = null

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
        this.initQuizSystem()
        this.initSkillMap()
        this.initFeatures()
        this.initCareerGuidance()
        this.initChatbot()
        this.checkBrowserSupport()

        // Manual hide if no assets are being tracked by manager
        // This prevents being stuck on loader if all geometries are procedural
        setTimeout(() => {
            if (document.querySelector('#loader') && !document.querySelector('#loader').classList.contains('hidden')) {
                document.querySelector('#loader').classList.add('hidden')
                this.startEntryAnimation()
            }
        }, 1000)

        this.animate()
    }

    async initXPSystem() {
        try {
            const response = await fetch('/api/profile')
            const state = await response.json()
            this.xp = state.xp
            this.level = state.level
            this.xpPerLevel = 1000
            this.currentLevelXp = (this.xp - 12450) % this.xpPerLevel
            if (this.currentLevelXp < 0) this.currentLevelXp += this.xpPerLevel // Handle base level
            this.skillsCount = state.completed_missions ? state.completed_missions.length : 0
        } catch (error) {
            console.error("Failed to sync state:", error)
        }

        // Set initial UI
        const currentTitle = this.getLevelTitle(this.level)
        const nextTitle = this.getLevelTitle(this.level + 1)

        document.querySelector('#xp-counter').textContent = this.xp.toLocaleString()
        document.querySelector('#skills-count').textContent = this.skillsCount
        document.querySelector('#lvl-display').textContent = currentTitle
        document.querySelector('#current-rank').textContent = currentTitle.toUpperCase()
        document.querySelector('#next-rank').textContent = nextTitle.toUpperCase()
        document.querySelector('#progress-fill').style.width = `${(this.currentLevelXp / this.xpPerLevel) * 100}%`
    }

    getLevelTitle(level) {
        if (level <= 10) return "Explorer"
        if (level <= 25) return "Builder"
        if (level <= 45) return "Architect"
        return "Master"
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
        this.currentLevelXp %= this.xpPerLevel

        const currentTitle = this.getLevelTitle(this.level)
        const nextTitle = this.getLevelTitle(this.level + 1)

        // Level up visual feedback
        const lvlDisplay = document.querySelector('#lvl-display')

        // Smooth transition for text
        gsap.to(lvlDisplay, {
            opacity: 0,
            y: -10,
            duration: 0.3,
            onComplete: () => {
                lvlDisplay.textContent = currentTitle
                document.querySelector('#current-rank').textContent = currentTitle.toUpperCase()
                document.querySelector('#next-rank').textContent = nextTitle.toUpperCase()
                gsap.to(lvlDisplay, { opacity: 1, y: 0, duration: 0.3 })
            }
        })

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

        // No floating paths created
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
            const world = WORLDS[this.currentIndex]
            const pathMapping = { "FRONTEND": "Frontend", "BACKEND": "Backend", "AI / ML": "AI", "SECURITY": "Cybersecurity" }
            const pathName = pathMapping[world.title]
            this.selectedPath = pathName
            this.showDashboard(pathName)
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

        // Click on 3D Objects
        window.addEventListener('click', () => {
            if (this.isTransitioning) return
            this.raycaster.setFromCamera(this.mouse, this.camera)

            // Check Worlds
            const worldIntersects = this.raycaster.intersectObjects(this.worlds.map(w => w.mesh))
            if (worldIntersects.length > 0) {
                const index = worldIntersects[0].object.userData.index
                if (index === this.currentIndex) {
                    this.toggleZoom(true)
                } else {
                    this.goToWorld(index)
                }
                return
            }

            // Path checks removed as Domains are now Worlds
        })

        // Features Overlay Listeners
        document.querySelector('#features-trigger').addEventListener('click', (e) => {
            e.preventDefault()
            document.querySelector('#features-overlay').classList.remove('hidden')
        })

        document.querySelector('#close-features').addEventListener('click', () => {
            document.querySelector('#features-overlay').classList.add('hidden')
        })

        document.querySelector('#f-voice').addEventListener('click', () => {
            document.querySelector('#features-overlay').classList.add('hidden')
            document.querySelector('#chatbot-overlay').classList.remove('hidden')
            this.addBotMessage("Voice interface activated. How can I assist your career journey?")
        })

        document.querySelector('#f-skill-map').addEventListener('click', () => {
            document.querySelector('#features-overlay').classList.add('hidden')
            this.renderSkillMap()
            document.querySelector('#skill-map-overlay').classList.remove('hidden')
        })

        document.querySelector('#f-career').addEventListener('click', () => {
            document.querySelector('#features-overlay').classList.add('hidden')
            this.showCareerRoadmap()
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

    async showDashboard(pathName = "Frontend") {
        this.isTransitioning = true
        const dashboard = document.querySelector('#dashboard')

        // Fetch Missions from Flask API
        try {
            const response = await fetch(`/api/missions/${pathName}`)
            const data = await response.json()
            this.populateMissions(data.missions, data.career)
        } catch (error) {
            console.error("Failed to fetch missions:", error)
        }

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

    populateMissions(missions, career) {
        const grid = document.querySelector('.mission-grid')
        document.querySelector('.dash-title').textContent = `${career.toUpperCase()} MASTERY`
        grid.innerHTML = ''

        missions.forEach((m, i) => {
            const card = document.createElement('div')
            card.className = `mission-card ${i > 0 ? 'fade-in-delayed' : ''}`
            card.dataset.xp = m.xp
            card.style.animationDelay = `${0.7 + i * 0.2}s`

            card.innerHTML = `
                <div class="card-header-row">
                    <div class="mission-status ${m.status === 'AVAILABLE' ? 'available' : ''}">${m.status}</div>
                    <div class="speaker-icon" title="Read Aloud">🔊</div>
                </div>
                <h3 class="mission-name">${m.name}</h3>
                <p class="mission-desc">${m.desc}</p>
                <div class="footer-meta">
                    <div class="mission-xp">+ ${m.xp} XP</div>
                    <button class="complete-btn">COMPLETE</button>
                </div>
            `
            grid.appendChild(card)

            const speaker = card.querySelector('.speaker-icon')
            speaker.addEventListener('click', (e) => {
                e.stopPropagation()
                this.speak(`${m.name}. ${m.desc}`, speaker)
            })
        })

        // Re-attach listeners to new buttons
        grid.querySelectorAll('.complete-btn').forEach((btn, i) => {
            btn.addEventListener('click', async (e) => {
                const mission = missions[i]
                const card = e.target.closest('.mission-card')

                // Update Backend
                try {
                    const response = await fetch('/api/complete_mission', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: mission.id, xp: mission.xp })
                    })
                    const resData = await response.json()
                    if (resData.success) {
                        this.addXP(mission.xp)
                        this.skillsCount++
                        document.querySelector('#skills-count').textContent = this.skillsCount

                        btn.disabled = true
                        btn.textContent = 'COMPLETED'
                        card.querySelector('.mission-status').textContent = 'COMPLETED'
                        card.querySelector('.mission-status').classList.remove('available')

                        // Small success feedback
                        gsap.to(card, { scale: 1.05, duration: 0.1, yoyo: true, repeat: 1 })
                    }
                } catch (err) {
                    console.error("Mission completion failed:", err)
                }
            })
        })
    }

    initQuizSystem() {
        this.quizTrigger = document.querySelector('#quiz-trigger')
        this.quizOverlay = document.querySelector('#quiz-overlay')
        this.submitBtn = document.querySelector('#submit-quiz')
        this.closeBtn = document.querySelector('#close-quiz')
        this.finishBtn = document.querySelector('#finish-quiz')
        this.currentQuiz = []
        this.selectedAnswers = []

        this.quizTrigger.addEventListener('click', () => this.loadQuiz(this.selectedPath || "Frontend"))
        this.closeBtn.addEventListener('click', () => this.quizOverlay.classList.add('hidden'))
        this.submitBtn.addEventListener('click', () => this.submitQuiz())
        this.finishBtn.addEventListener('click', () => {
            this.quizOverlay.classList.add('hidden')
            document.querySelector('#quiz-content').classList.remove('hidden')
            document.querySelector('#quiz-results').classList.add('hidden')
        })
    }

    async loadQuiz(pathName) {
        try {
            const response = await fetch(`/api/quiz/${pathName}`)
            const data = await response.json()
            this.currentQuiz = data.questions
            this.selectedAnswers = new Array(this.currentQuiz.length).fill(-1)
            this.displayQuestions()
            this.quizOverlay.classList.remove('hidden')
        } catch (error) {
            console.error("Failed to load quiz:", error)
        }
    }

    displayQuestions() {
        const container = document.querySelector('#question-container')
        container.innerHTML = ''

        this.currentQuiz.forEach((q, qIdx) => {
            const qDiv = document.createElement('div')
            qDiv.className = 'quiz-question'
            qDiv.innerHTML = `
                <div class="card-header-row">
                    <p class="quiz-q-text">${qIdx + 1}. ${q.q}</p>
                    <div style="display: flex; gap: 0.5rem;">
                        <div class="speaker-icon" title="Read Aloud">🔊</div>
                        <button class="mic-btn" title="Answer by Voice">🎤</button>
                    </div>
                </div>
                <div class="quiz-options">
                    ${q.options.map((opt, oIdx) => `
                        <button class="option-btn" data-q="${qIdx}" data-o="${oIdx}">${opt}</button>
                    `).join('')}
                </div>
            `
            container.appendChild(qDiv)

            const speaker = qDiv.querySelector('.speaker-icon')
            speaker.addEventListener('click', () => {
                this.speak(`${q.q}. Options are: ${q.options.join(', ')}`, speaker)
            })

            const mic = qDiv.querySelector('.mic-btn')
            mic.addEventListener('click', () => {
                this.listen(qIdx, q.options, mic)
            })
        })

        // Option selection listeners
        container.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const qIdx = parseInt(e.target.dataset.q)
                const oIdx = parseInt(e.target.dataset.o)

                // Clear selection in this group
                container.querySelectorAll(`.option-btn[data-q="${qIdx}"]`).forEach(b => b.classList.remove('selected'))
                e.target.classList.add('selected')
                this.selectedAnswers[qIdx] = oIdx
            })
        })
    }

    async submitQuiz() {
        if (this.selectedAnswers.includes(-1)) {
            alert("Please answer all questions before submitting.")
            return
        }

        try {
            const response = await fetch('/api/quiz/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    career: this.selectedPath || "Frontend",
                    answers: this.selectedAnswers
                })
            })
            const data = await response.json()

            this.showQuizResults(data)
        } catch (error) {
            console.error("Failed to submit quiz:", error)
        }
    }

    speak(text, element) {
        if (!window.speechSynthesis) return

        // If the same element is already speaking, stop and return
        if (this.currentUtterance && this.activeSpeaker === element) {
            window.speechSynthesis.cancel()
            this.activeSpeaker.classList.remove('speaking')
            this.activeSpeaker = null
            this.currentUtterance = null
            return
        }

        // Cancel any existing speech
        window.speechSynthesis.cancel()
        if (this.activeSpeaker) {
            this.activeSpeaker.classList.remove('speaking')
        }

        const utterance = new SpeechSynthesisUtterance(text)

        // Find a premium-sounding English voice
        const voices = window.speechSynthesis.getVoices()
        utterance.voice = voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) || voices.find(v => v.lang.startsWith('en'))

        utterance.rate = 1.0
        utterance.pitch = 1.0
        utterance.volume = 1.0

        this.currentUtterance = utterance
        this.activeSpeaker = element

        utterance.onstart = () => {
            element.classList.add('speaking')
        }

        utterance.onend = () => {
            element.classList.remove('speaking')
            this.activeSpeaker = null
            this.currentUtterance = null
        }

        utterance.onerror = (event) => {
            console.error("SpeechSynthesis Error:", event.error)
            element.classList.remove('speaking')
            this.activeSpeaker = null
            this.currentUtterance = null
        }

        window.speechSynthesis.speak(utterance)
    }

    listen(qIdx, options, element) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
            this.showAlert("Voice control is not supported in this browser.")
            return
        }

        // Prevent multiple recognitions
        if (this.isListening) return

        const recognition = new SpeechRecognition()
        recognition.lang = 'en-US'
        recognition.interimResults = false
        recognition.maxAlternatives = 1

        recognition.onstart = () => {
            this.isListening = true
            element.classList.add('listening')
        }

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript.toLowerCase().trim()
            console.log("Voice Recognized:", transcript)

            // Try to match with options
            let matched = false
            options.forEach((opt, oIdx) => {
                if (transcript.includes(opt.toLowerCase().trim())) {
                    const btn = document.querySelector(`.option-btn[data-q="${qIdx}"][data-o="${oIdx}"]`)
                    if (btn) {
                        btn.click()
                        matched = true
                    }
                }
            })

            if (!matched) {
                console.warn("No match found for:", transcript)
            }
        }

        recognition.onend = () => {
            this.isListening = false
            element.classList.remove('listening')
        }

        recognition.onerror = (event) => {
            this.isListening = false
            element.classList.remove('listening')

            const errorMessages = {
                'no-speech': "No speech detected. Please try again.",
                'audio-capture': "Microphone not found.",
                'not-allowed': "Permission to use microphone was denied.",
                'network': "Network error during recognition."
            }
            if (event.error !== 'aborted') {
                this.showAlert(errorMessages[event.error] || `Recognition Error: ${event.error}`)
            }
        }

        recognition.start()
    }

    checkBrowserSupport() {
        const speechSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition) || !!window.speechSynthesis
        if (!speechSupported) {
            setTimeout(() => {
                this.showAlert("For the best experience with AI features, please use a modern browser like Chrome.")
            }, 3000)
        }
    }

    showAlert(message) {
        const alertBox = document.createElement('div')
        alertBox.className = 'custom-alert'
        alertBox.innerHTML = `
            <div class="alert-content">
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()">✕</button>
            </div>
        `
        document.body.appendChild(alertBox)
        setTimeout(() => alertBox.remove(), 5000)
    }

    showQuizResults(data) {
        document.querySelector('#quiz-content').classList.add('hidden')
        const results = document.querySelector('#quiz-results')
        results.classList.remove('hidden')

        document.querySelector('#result-score').textContent = `SCORE: ${data.score} / ${data.total}`
        document.querySelector('#result-xp').textContent = `REWARD: +${data.xp_reward} XP`

        // Update local state and UI
        this.addXP(data.xp_reward)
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
        if (this.isTransitioning) return
        this.raycaster.setFromCamera(this.mouse, this.camera)
        const intersects = this.raycaster.intersectObjects(this.worlds.map(w => w.mesh))

        if (intersects.length > 0) {
            const index = intersects[0].object.userData.index
            if (this.hoveredWorldIndex !== index) {
                this.hoveredWorldIndex = index
                this.updateUI(WORLDS[index], index)

                // Scale effect on hover
                this.worlds.forEach((w, i) => {
                    gsap.to(w.mesh.scale, {
                        x: i === index ? 1.2 : 1,
                        y: i === index ? 1.2 : 1,
                        z: i === index ? 1.2 : 1,
                        duration: 0.4
                    })
                    gsap.to(w.material, { emissiveIntensity: i === index ? 2 : 0.5, duration: 0.4 })
                })

                gsap.to('.custom-cursor-follower', { scale: 2, borderColor: WORLDS[index].color, duration: 0.3 })
            }
        } else if (this.hoveredWorldIndex !== null) {
            this.hoveredWorldIndex = null
            this.updateUI(WORLDS[this.currentIndex], this.currentIndex)

            // Reset effects
            this.worlds.forEach((w, i) => {
                const isActive = i === this.currentIndex
                gsap.to(w.mesh.scale, { x: 1, y: 1, z: 1, duration: 0.4 })
                gsap.to(w.material, { emissiveIntensity: isActive ? 0.8 : 0.5, duration: 0.4 })
            })

            gsap.to('.custom-cursor-follower', { scale: 1, borderColor: 'rgba(255, 255, 255, 0.3)', duration: 0.3 })
        }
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
        // Prevent redundant updates if text is already correct
        if (document.querySelector('#world-title').textContent === world.title) return

        gsap.to('.world-info', {
            opacity: 0,
            x: -20,
            duration: 0.3,
            onComplete: () => {
                document.querySelector('#world-title').textContent = world.title
                document.querySelector('#world-description').textContent = world.description
                document.querySelectorAll('.dot').forEach((dot, i) => dot.classList.toggle('active', i === index))
                gsap.to('.world-info', { opacity: 1, x: 0, duration: 0.4, ease: "power2.out" })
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

    initSkillMap() {
        this.skillOverlay = document.querySelector('#skill-map-overlay')
        this.skillTrigger = document.querySelector('#skill-map-trigger')
        this.skillClose = document.querySelector('#close-skill-map')

        this.skillTrigger.addEventListener('click', () => {
            this.renderSkillMap()
            this.skillOverlay.classList.remove('hidden')
        })

        this.skillClose.addEventListener('click', () => {
            this.skillOverlay.classList.add('hidden')
        })
    }

    renderSkillMap() {
        const nodeContainer = document.querySelector('#skill-map-nodes')
        const lineContainer = document.querySelector('#skill-map-lines')
        nodeContainer.innerHTML = ''
        lineContainer.innerHTML = ''

        // Render Lines First (Behind Nodes)
        SKILL_MAP_DATA.forEach(skill => {
            if (skill.depends) {
                skill.depends.forEach(depId => {
                    const parent = SKILL_MAP_DATA.find(s => s.id === depId)
                    if (parent) {
                        const line = document.createElementNS("http://www.w3.org/2000/svg", "line")
                        line.setAttribute("x1", parent.x)
                        line.setAttribute("y1", parent.y)
                        line.setAttribute("x2", skill.x)
                        line.setAttribute("y2", skill.y)
                        line.setAttribute("class", `skill-link ${this.xp >= skill.xp_req ? 'active' : ''}`)
                        lineContainer.appendChild(line)
                    }
                })
            }
        })

        // Render Nodes
        SKILL_MAP_DATA.forEach(skill => {
            const isUnlocked = this.xp >= skill.xp_req
            const g = document.createElementNS("http://www.w3.org/2000/svg", "g")
            g.setAttribute("class", `skill-node ${isUnlocked ? 'unlocked' : 'locked'}`)

            // Pulse circle
            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle")
            circle.setAttribute("cx", skill.x)
            circle.setAttribute("cy", skill.y)
            circle.setAttribute("r", 15)
            circle.setAttribute("fill", isUnlocked ? '#ff3e00' : '#333')
            circle.setAttribute("stroke", isUnlocked ? '#fff' : '#666')

            // Skill Title
            const text = document.createElementNS("http://www.w3.org/2000/svg", "text")
            text.setAttribute("x", skill.x)
            text.setAttribute("y", skill.y + 40)
            text.setAttribute("text-anchor", "middle")
            text.setAttribute("class", "skill-label")
            text.textContent = skill.name

            // XP Requisition
            const xpReq = document.createElementNS("http://www.w3.org/2000/svg", "text")
            xpReq.setAttribute("x", skill.x)
            xpReq.setAttribute("y", skill.y + 55)
            xpReq.setAttribute("text-anchor", "middle")
            xpReq.setAttribute("class", "skill-xp-req")
            xpReq.textContent = isUnlocked ? 'UNLOCKED' : `${skill.xp_req.toLocaleString()} XP REQ`

            g.appendChild(circle)
            g.appendChild(text)
            g.appendChild(xpReq)
            nodeContainer.appendChild(g)

            // Hover interactions
            if (isUnlocked) {
                g.addEventListener('mouseenter', () => {
                    gsap.to(circle, { r: 18, duration: 0.3 })
                })
                g.addEventListener('mouseleave', () => {
                    gsap.to(circle, { r: 15, duration: 0.3 })
                })
            }
        })
    }

    initFeatures() {
        // Overlay is already handled in addEventListeners
    }

    initCareerGuidance() {
        this.careerOverlay = document.querySelector('#career-overlay')
        this.careerClose = document.querySelector('#close-career')

        this.careerClose.addEventListener('click', () => {
            this.careerOverlay.classList.add('hidden')
        })
    }

    async showCareerRoadmap() {
        const domain = this.selectedPath || "Frontend"
        const container = document.querySelector('#roadmap-content')
        const overlay = document.querySelector('#career-overlay')

        overlay.classList.remove('hidden')
        container.innerHTML = '<div class="loader-bar" style="margin: 2rem auto;"></div>'

        try {
            const response = await fetch('/api/career-guide', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ domain: domain })
            })
            const data = await response.json()

            container.innerHTML = ''
            data.roadmap.forEach((step, i) => {
                const stepDiv = document.createElement('div')
                stepDiv.className = 'roadmap-step'
                stepDiv.style.animationDelay = `${i * 0.1}s`
                stepDiv.innerHTML = `
                    <h4>${step}</h4>
                `
                container.appendChild(stepDiv)
            })
        } catch (error) {
            console.error("Failed to load roadmap:", error)
            container.innerHTML = '<p>Failed to load roadmap. Please try again.</p>'
        }
    }

    initChatbot() {
        this.chatOverlay = document.querySelector('#chatbot-overlay')
        this.chatClose = document.querySelector('#close-chatbot')
        this.chatInput = document.querySelector('#chat-input')
        this.chatSend = document.querySelector('#chat-send-btn')
        this.chatMic = document.querySelector('#chat-mic-btn')
        this.chatWindow = document.querySelector('#chat-window')
        this.chatHistory = [] // Multi-turn history container

        this.chatClose.addEventListener('click', () => {
            this.chatOverlay.classList.add('hidden')
            if (window.speechSynthesis) window.speechSynthesis.cancel()
        })

        this.chatSend.addEventListener('click', () => this.handleUserMessage())

        this.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleUserMessage()
        })

        this.chatMic.addEventListener('click', () => {
            this.startChatStt()
        })
    }

    startChatStt() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!SpeechRecognition) {
            alert("Speech Recognition not supported")
            return
        }

        const recognition = new SpeechRecognition()
        recognition.lang = 'en-US'

        recognition.onstart = () => {
            this.chatMic.classList.add('listening')
        }

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript
            this.chatInput.value = transcript
            this.handleUserMessage()
        }

        recognition.onend = () => {
            this.chatMic.classList.remove('listening')
        }

        recognition.start()
    }

    async handleUserMessage() {
        const text = this.chatInput.value.trim()
        if (!text) return

        this.addUserMessage(text)
        this.chatInput.value = ''

        // Show typing indicator
        const typingDiv = document.createElement('div')
        typingDiv.className = 'chat-message ai typing'
        typingDiv.innerHTML = `<p>Processing...</p>`
        this.chatWindow.appendChild(typingDiv)
        this.chatWindow.scrollTop = this.chatWindow.scrollHeight

        // Disable Input
        this.chatInput.disabled = true
        this.chatSend.disabled = true

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    currentXP: this.xp,
                    currentLevel: this.level,
                    history: this.chatHistory
                })
            })
            const data = await response.json()

            // Remove typing indicator and add response
            typingDiv.remove()

            // Re-enable Input
            this.chatInput.disabled = false
            this.chatSend.disabled = false
            this.chatInput.focus()

            if (data.reply) {
                this.addBotMessage(data.reply)
            } else if (data.error) {
                this.addBotMessage(`Error: ${data.error}`)
            }
        } catch (error) {
            console.error("AI Communication Error:", error)
            typingDiv.remove()
            this.chatInput.disabled = false
            this.chatSend.disabled = false
            this.addBotMessage("My communication array is experiencing interference. Please try again.")
        }
    }

    addUserMessage(text) {
        const div = document.createElement('div')
        div.className = 'chat-message user'
        div.style.opacity = '0'
        div.style.transform = 'translateY(10px)'
        div.innerHTML = `<p>${text}</p>`
        this.chatWindow.appendChild(div)

        // Add to history
        this.chatHistory.push({ role: "user", content: text })
        if (this.chatHistory.length > 10) this.chatHistory.shift()

        gsap.to(div, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" })
        this.chatWindow.scrollTop = this.chatWindow.scrollHeight
    }

    addBotMessage(text) {
        const div = document.createElement('div')
        div.className = 'chat-message ai'
        div.style.opacity = '0'
        div.style.transform = 'translateY(10px)'
        div.innerHTML = `<p>${text}</p>`
        this.chatWindow.appendChild(div)

        // Add to history
        this.chatHistory.push({ role: "assistant", content: text })
        if (this.chatHistory.length > 10) this.chatHistory.shift()

        gsap.to(div, {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power3.out",
            onComplete: () => {
                // Trigger voice after animation starts
                this.speak(text, div)
            }
        })
        this.chatWindow.scrollTop = this.chatWindow.scrollHeight
    }


}


new WorldSelector()
