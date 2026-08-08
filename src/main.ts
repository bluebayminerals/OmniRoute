import './styles.css'
import { Swarm } from './app/Swarm'
import { Choreography } from './app/Choreography'
import { Exporter } from './app/Exporter'
import { Preview3D } from './three/Preview'

const canvas = document.getElementById('stage') as HTMLCanvasElement
const ctx = canvas.getContext('2d', { alpha: true })!

// UI
const countEl = document.getElementById('count') as HTMLInputElement
const countVal = document.getElementById('countVal') as HTMLElement
const formationEl = document.getElementById('formation') as HTMLSelectElement
const speedEl = document.getElementById('speed') as HTMLInputElement
const speedVal = document.getElementById('speedVal') as HTMLElement
const glowEl = document.getElementById('glow') as HTMLInputElement
const trailsEl = document.getElementById('trails') as HTMLInputElement
const toggleFollowBtn = document.getElementById('toggleFollow') as HTMLButtonElement
const scatterBtn = document.getElementById('scatter') as HTMLButtonElement
const exportBtn = document.getElementById('export') as HTMLButtonElement
const resetBtn = document.getElementById('reset') as HTMLButtonElement
const toggle3DBtn = document.getElementById('toggle3d') as HTMLButtonElement

let W = 0, H = 0
function resize(){ W = canvas.width = innerWidth; H = canvas.height = innerHeight }
addEventListener('resize', resize)
resize()

let swarm = new Swarm(ctx, W, H, Number(countEl.value))
let preview: Preview3D | null = null
let previewVisible = false

countEl.addEventListener('input', (e)=>{
  const v = Number((e.target as HTMLInputElement).value)
  countVal.textContent = String(v)
  swarm.setCount(v)
})
formationEl.addEventListener('change', ()=> swarm.setFormation(formationEl.value as any))
speedEl.addEventListener('input', ()=>{ swarm.setSpeed(Number(speedEl.value)); speedVal.textContent = Number(speedEl.value).toFixed(1) })
glowEl.addEventListener('input', ()=> swarm.setGlow(Number(glowEl.value)))
trailsEl.addEventListener('change', ()=> swarm.setTrails(trailsEl.checked))
toggleFollowBtn.addEventListener('click', ()=> swarm.toggleFollow())
scatterBtn.addEventListener('click', ()=> swarm.scatter(1200))
resetBtn.addEventListener('click', ()=> swarm.reset())

exportBtn.addEventListener('click', async ()=>{
  const preset = await fetch('/presets/choreo-default.json').then(r=>r.json() as Choreography)
  const exporter = new Exporter()
  const mission = exporter.exportChoreography(preset, { timeStepMs: 500, origin: preset.meta?.origin })
  const blob = new Blob([JSON.stringify(mission, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `mission-${preset.meta?.name || 'export'}.json`
  a.click()
  URL.revokeObjectURL(url)
})

toggle3DBtn.addEventListener('click', ()=>{
  if (!preview){
    preview = new Preview3D({ width: 480, height: 320 })
    preview.setSwarm(swarm)
  }
  previewVisible = !previewVisible
  preview.toggle(previewVisible)
  toggle3DBtn.textContent = previewVisible ? 'Hide 3D' : 'Toggle 3D Preview'
})

// load preset and play
fetch('/presets/choreo-default.json').then(r=>r.json()).then((c: Choreography)=>{
  swarm.loadChoreography(c)
  swarm.play()
})

let last = performance.now()
function frame(now: number){
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  swarm.resize(innerWidth, innerHeight)
  swarm.update(dt)
  swarm.render()
  if (preview && previewVisible) preview.updateFromSwarm(swarm)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
