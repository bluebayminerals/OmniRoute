import { Drone } from './Drone'
import type { Vec2 } from './Drone'
import { NoFlyZone } from './NoFlyZones'

export type Formation = 'swarm'|'circle'|'wave'|'grid'

export class Swarm {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  drones: Drone[] = []
  count = 60
  formation: Formation = 'swarm'
  speed = 1
  glow = 14
  trails = true
  mouse = { x: 0, y: 0, down: false, locked: false }
  scatterMode = false
  noFlyZones: NoFlyZone[] = []
  playingChoreo = false
  choreoTime = 0
  choreo: any = null

  constructor(ctx: CanvasRenderingContext2D, w: number, h: number, count = 60){
    this.ctx = ctx
    this.width = w
    this.height = h
    this.setCount(count)
    window.addEventListener('mousemove', e=>{ const r=(ctx.canvas as HTMLCanvasElement).getBoundingClientRect(); this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top })
    window.addEventListener('mousedown', ()=>{ this.mouse.down = true; this.mouse.locked = !this.mouse.locked })
    window.addEventListener('mouseup', ()=> this.mouse.down = false)
    window.addEventListener('keydown', e=>{ if (e.code === 'Space') this.scatter(1200) })
  }

  setCount(n: number){ this.count = n; this.reset() }
  setFormation(f: Formation){ this.formation = f }
  setSpeed(s: number){ this.speed = s }
  setGlow(g: number){ this.glow = g }
  setTrails(t: boolean){ this.trails = t }
  toggleFollow(){ this.mouse.locked = !this.mouse.locked }
  scatter(ms=1000){ this.scatterMode = true; setTimeout(()=> this.scatterMode = false, ms) }
  reset(){ this.drones = []; for(let i=0;i<this.count;i++){ this.drones.push(new Drone(i, Math.random()*this.width, Math.random()*this.height)) } }
  resize(w:number,h:number){ this.width=w; this.height=h }

  update(dt: number){
    if (this.trails){
      this.ctx.fillStyle = 'rgba(2,5,9,0.18)'
      this.ctx.fillRect(0,0,this.width,this.height)
    } else {
      this.ctx.clearRect(0,0,this.width,this.height)
      this.ctx.fillStyle = '#04050a'
      this.ctx.fillRect(0,0,this.width,this.height)
    }

    for(const d of this.drones) this.updateDrone(d, dt)
  }

  updateDrone(d: Drone, dt: number){
    d.phase += dt * 3 * this.speed
    let target = { x: this.width/2, y: this.height/2 }
    if (this.formation === 'circle'){
      const angle = (d.id / Math.max(1,this.count-1)) * Math.PI*2 + performance.now()/5000
      const radius = Math.min(this.width,this.height) * 0.28
      target.x = this.width/2 + Math.cos(angle) * radius
      target.y = this.height/2 + Math.sin(angle) * radius
    } else if (this.formation === 'grid'){
      const cols = Math.ceil(Math.sqrt(this.count))
      const spacingX = this.width / (cols + 1)
      const spacingY = this.height / (Math.ceil(this.count/cols) + 1)
      const cx = d.id % cols, cy = Math.floor(d.id / cols)
      target.x = spacingX * (cx + 1)
      target.y = spacingY * (cy + 1)
    } else if (this.formation === 'wave'){
      const t = (d.id / this.count) * 10
      target.x = (d.id / this.count) * this.width
      target.y = this.height/2 + Math.sin((performance.now()/700) + t) * (this.height*0.18)
    } else {
      if (this.mouse.locked || this.mouse.down) target = { x: this.mouse.x + Math.cos(d.id)*30, y: this.mouse.y + Math.sin(d.id)*20 }
      else target = { x: this.width * 0.5 + Math.sin(d.id*7 + performance.now()/2000)*this.width*0.15, y: this.height * 0.5 + Math.cos(d.id*11 + performance.now()/2500)*this.height*0.12 }
    }

    if (this.mouse.down && !this.mouse.locked) target = { x: this.mouse.x + (Math.random()-0.5)*80, y: this.mouse.y + (Math.random()-0.5)*80 }
    if (this.scatterMode) target = { x: Math.random()*this.width, y: Math.random()*this.height }

    const steerStrength = 0.06 * this.speed
    const desired = { x: (target.x + d.targetOffset.x) - d.pos.x, y: (target.y + d.targetOffset.y) - d.pos.y }
    const dd = Math.sqrt(desired.x*desired.x + desired.y*desired.y) || 1
    desired.x = (desired.x / dd) * (2.0 * this.speed)
    desired.y = (desired.y / dd) * (2.0 * this.speed)

    d.vel.x += (desired.x - d.vel.x) * steerStrength
    d.vel.y += (desired.y - d.vel.y) * steerStrength

    const maxv = 6 * this.speed
    const vmag = Math.sqrt(d.vel.x*d.vel.x + d.vel.y*d.vel.y) || 1
    if (vmag > maxv){ d.vel.x = (d.vel.x/vmag)*maxv; d.vel.y = (d.vel.y/vmag)*maxv }

    d.pos.x += d.vel.x * dt * 60
    d.pos.y += d.vel.y * dt * 60

    if (d.pos.x < -50) d.pos.x = this.width + 50
    if (d.pos.x > this.width + 50) d.pos.x = -50
    if (d.pos.y < -50) d.pos.y = this.height + 50
    if (d.pos.y > this.height + 50) d.pos.y = -50

    // simple collision avoidance (separation)
    for(const o of this.drones){ if (o === d) continue; const dx = d.pos.x - o.pos.x, dy = d.pos.y - o.pos.y; const ddist = Math.sqrt(dx*dx + dy*dy); if (ddist < 12){ d.pos.x += (dx/ddist)*0.6; d.pos.y += (dy/ddist)*0.6 } }
  }

  render(){
    for(const d of this.drones){
      this.ctx.save()
      this.ctx.translate(d.pos.x, d.pos.y)
      const angle = Math.atan2(d.vel.y, d.vel.x)
      this.ctx.rotate(angle + Math.PI*0.5)
      const pulse = 0.6 + 0.4 * Math.sin(d.phase)
      const size = d.size * (0.7 + 0.6 * pulse)
      this.ctx.shadowColor = d.color
      this.ctx.shadowBlur = this.glow
      this.ctx.globalCompositeOperation = 'lighter'
      this.ctx.beginPath()
      this.ctx.moveTo(0, -size*0.8)
      this.ctx.lineTo(size*0.6, size*0.8)
      this.ctx.lineTo(-size*0.6, size*0.8)
      this.ctx.closePath()
      this.ctx.fillStyle = d.color
      this.ctx.globalAlpha = d.brightness * (0.6 + 0.4 * pulse)
      this.ctx.fill()
      this.ctx.beginPath()
      this.ctx.arc(0, 0, Math.max(1.6, size*0.18), 0, Math.PI*2)
      this.ctx.fillStyle = '#fff'
      this.ctx.globalAlpha = 0.9 * pulse
      this.ctx.fill()
      this.ctx.restore()
      this.ctx.globalAlpha = 1.0
      this.ctx.shadowBlur = 0
      this.ctx.globalCompositeOperation = 'source-over'
    }
  }

  // choreography
  loadChoreography(ch: any){ this.choreo = ch }
  play(){ this.playingChoreo = true; this.choreoTime = 0 }
}
