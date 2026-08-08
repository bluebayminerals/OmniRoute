import type { Vec2 } from '../app/Drone'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
import type { Swarm } from '../app/Swarm'
import type { NoFlyZone } from '../app/NoFlyZones'

export class Preview3D {
  private container: HTMLDivElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls
  private droneMeshes: THREE.Mesh[] = []
  private zoneMeshes: THREE.Mesh[] = []
  private swarmRef: Swarm | null = null
  private width: number
  private height: number

  constructor(opts: { width?: number; height?: number } = {}){
    this.width = opts.width || 480
    this.height = opts.height || 320

    this.container = document.createElement('div')
    this.container.style.position = 'fixed'
    this.container.style.left = '18px'
    this.container.style.bottom = '18px'
    this.container.style.width = `${this.width}px`
    this.container.style.height = `${this.height}px`
    this.container.style.borderRadius = '8px'
    this.container.style.overflow = 'hidden'
    this.container.style.boxShadow = '0 8px 30px rgba(0,0,0,0.6)'
    this.container.style.background = 'rgba(2,4,8,0.9)'
    this.container.style.zIndex = '9999'
    document.body.appendChild(this.container)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setSize(this.width, this.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x04050a)

    this.camera = new THREE.PerspectiveCamera(50, this.width / this.height, 0.1, 2000)
    this.camera.position.set(0, 60, 120)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true

    const light = new THREE.DirectionalLight(0xffffff, 0.9)
    light.position.set(0.5, 1, 0.7)
    this.scene.add(light)
    this.scene.add(new THREE.AmbientLight(0x404050, 0.6))

    // ground grid
    const grid = new THREE.GridHelper(200, 20, 0x444444, 0x111111)
    grid.rotation.x = Math.PI/2
    this.scene.add(grid)

    // axis
    const axes = new THREE.AxesHelper(30)
    this.scene.add(axes)

    this.animate()
  }

  setSwarm(s: Swarm){
    this.swarmRef = s
    // initialize meshes to match current count
    this.ensureDroneMeshes(s.drones.length)
    this.ensureZoneMeshes(s.noFlyZones)
  }

  ensureDroneMeshes(n: number){
    while(this.droneMeshes.length < n){
      const geom = new THREE.ConeGeometry(0.8, 2.8, 6)
      geom.rotateX(Math.PI)
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x222222 })
      const mesh = new THREE.Mesh(geom, mat)
      mesh.castShadow = false
      this.scene.add(mesh)
      this.droneMeshes.push(mesh)
    }
    // hide extras
    for(let i=n;i<this.droneMeshes.length;i++) this.droneMeshes[i].visible = false
  }

  ensureZoneMeshes(zones: NoFlyZone[]){
    // clear current
    for(const m of this.zoneMeshes) this.scene.remove(m)
    this.zoneMeshes = []
    if (!zones) return
    for(const z of zones){
      if (z.type === 'circle' && z.radius_m){
        const geo = new THREE.CylinderGeometry(z.radius_m, z.radius_m, (z.maxAlt? z.maxAlt - (z.minAlt||0) : 30), 64)
        const mat = new THREE.MeshBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
        const m = new THREE.Mesh(geo, mat)
        m.position.set(0, (z.minAlt||0) + ((z.maxAlt||30)-(z.minAlt||0))/2, 0)
        m.rotation.x = Math.PI/2
        this.scene.add(m)
        this.zoneMeshes.push(m)
      }
    }
  }

  updateFromSwarm(s: Swarm){
    if (!this.swarmRef) this.setSwarm(s)
    this.ensureDroneMeshes(s.drones.length)
    // map 2D positions to 3D: x -> x, y -> z (inverted), altitude -> y axis
    // assume 1 canvas unit = 1 meter for preview; you can scale as needed
    for(let i=0;i<s.drones.length;i++){
      const d = s.drones[i]
      const m = this.droneMeshes[i]
      m.visible = true
      m.position.set((d.pos.x - (s.width/2)) * 0.6, d.altitude || 20, (d.pos.y - (s.height/2)) * 0.6)
      // color
      const col = new THREE.Color()
      try { col.setStyle((d as any).color) } catch(e){ col.setHex(0x99ccff) }
      ;(m.material as THREE.MeshStandardMaterial).color = col
      ;(m.material as THREE.MeshStandardMaterial).emissive = col.clone().multiplyScalar(0.2)
      // orient to velocity
      const vel = new THREE.Vector3(d.vel.x, 0, d.vel.y)
      if (vel.length() > 0.001){
        const up = new THREE.Vector3(0,1,0)
        const dir = vel.clone().normalize()
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,-1), dir)
        m.setRotationFromQuaternion(quat)
      }
    }

    // update zones if changed
    this.ensureZoneMeshes(s.noFlyZones)
  }

  toggle(show: boolean){
    this.container.style.display = show ? 'block' : 'none'
  }

  animate = () => {
    requestAnimationFrame(this.animate)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}
