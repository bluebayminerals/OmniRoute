export type Vec2 = { x: number; y: number }

export class Drone {
  id: number
  pos: Vec2
  vel: Vec2
  size: number
  color: string
  brightness: number
  phase: number
  targetOffset: Vec2
  altitude: number

  constructor(id: number, x=0, y=0){
    this.id = id
    this.pos = { x, y }
    this.vel = { x: (Math.random()-0.5)*0.6, y: (Math.random()-0.5)*0.6 }
    this.size = Math.random()*6 + 6
    this.color = Drone.palette(id)
    this.brightness = 0.8 + Math.random()*0.4
    this.phase = Math.random()*Math.PI*2
    this.targetOffset = { x: 0, y: 0 }
    this.altitude = 20
  }

  static palette(i: number){
    const t = i/10
    const r = Math.floor(80 + 175 * (t%1))
    const g = Math.floor(200 - 80 * Math.abs(Math.sin(t*Math.PI)))
    const b = Math.floor(220 - 120 * (t%1))
    return `rgb(${r},${g},${b})`
  }
}
