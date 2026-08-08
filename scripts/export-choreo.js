const fs = require('fs')
const path = require('path')
const root = path.resolve(__dirname, '..')
const infile = process.argv[2]
if (!infile) { console.error('Usage: node scripts/export-choreo.js presets/choreo-default.json'); process.exit(2) }
const raw = JSON.parse(fs.readFileSync(path.join(root, infile),'utf8'))

function metersToLat(dy){ return dy / 111320 }
function metersToLon(dx, lat){ return dx / (40075000 * Math.cos(lat * Math.PI/180) / 360) }

const choreo = raw
const origin = (choreo.meta && choreo.meta.origin) || { lat:0, lon:0 }
const unitsPerMeter = choreo.meta && choreo.meta.unitsPerMeter || 1
const step = 500
const droneCount = 60
const drones = Array.from({length:droneCount}, (_,i)=>({ id:i, waypoints: [] }))
for(const seg of (choreo.timeline||[])){
  const steps = Math.max(1, Math.floor(seg.duration / step))
  for(let s=0;s<steps;s++){
    const t = seg.time + s*step
    for(let i=0;i<droneCount;i++){
      let x=0,y=0,alt = seg.params && seg.params.altitude || 20
      if (seg.formation === 'circle'){
        const angle = (i / Math.max(1,droneCount-1)) * Math.PI*2 + (t/5000)
        const radius = (seg.params && seg.params.radius) || 30
        x = Math.cos(angle)*radius
        y = Math.sin(angle)*radius
      } else if (seg.formation === 'grid'){
        const cols = seg.params && seg.params.cols || Math.ceil(Math.sqrt(droneCount))
        const spacing = seg.params && seg.params.spacing || 4
        const cx = i % cols, cy = Math.floor(i/cols)
        x = (cx - cols/2) * spacing
        y = (cy - Math.floor(droneCount/cols)/2) * spacing
      } else if (seg.formation === 'wave'){
        const amp = seg.params && seg.params.amplitude || 12
        const tx = (i / droneCount) * 50
        x = tx
        y = Math.sin((t/700) + i/10) * amp
      } else { x = (i - droneCount/2) * 1.2; y = 0 }
      const lat = origin.lat + metersToLat(y / unitsPerMeter)
      const lon = origin.lon + metersToLon(x / unitsPerMeter, origin.lat)
      drones[i].waypoints.push({ t, lat, lon, alt_m: alt })
    }
  }
}
const mission = { missionId: choreo.meta && choreo.meta.name || 'mission', origin: { lat: origin.lat, lon: origin.lon, alt_m:0 }, timeBase: { startMs:0, unit:'ms' }, drones, safety: { minSeparation_m:2.0, maxSpeed_mps:5.0 } }
fs.mkdirSync(path.join(root,'export'), { recursive: true })
fs.writeFileSync(path.join(root,'export','output-mission.json'), JSON.stringify(mission,null,2), 'utf8')
console.log(JSON.stringify(mission,null,2))
