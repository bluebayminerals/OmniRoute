import type { Choreography, ChoreoTimeline } from './Choreography'

export type ExportMission = {
  missionId: string
  origin?: { lat:number; lon:number; alt_m?:number }
  timeBase: { startMs: number; unit: 'ms' }
  drones: Array<{ id:number; waypoints: Array<{ t:number; lat:number; lon:number; alt_m:number }> }>
  safety?: { minSeparation_m:number; maxSpeed_mps:number }
}

export class Exporter {
  // flat earth approximations
  metersToLat(dy: number){ return dy / 111320 }
  metersToLon(dx: number, lat:number){ return dx / (40075000 * Math.cos(lat * Math.PI/180) / 360) }

  exportChoreography(choreo: Choreography, opts: { timeStepMs?: number, origin?: { lat:number; lon:number } } = {}){
    const step = opts.timeStepMs || 500
    const origin = opts.origin || (choreo.meta && choreo.meta.origin) || { lat:0, lon:0 }
    const unitsPerMeter = choreo.meta?.unitsPerMeter || 1
    const droneCount = 60
    const drones = Array.from({length:droneCount}, (_,i)=>({ id:i, waypoints: [] as any[] }))
    // flatten timeline
    const timeline = choreo.timeline.slice().sort((a,b)=>a.time-b.time)
    for(const seg of timeline){
      const steps = Math.max(1, Math.floor(seg.duration / step))
      for(let s=0;s<steps;s++){
        const t = seg.time + s*step
        // compute formation positions for each drone in local meters
        for(let i=0;i<droneCount;i++){
          let x = 0, y = 0, alt = seg.params?.altitude ?? 20
          if (seg.formation === 'circle'){
            const angle = (i / Math.max(1,droneCount-1)) * Math.PI*2 + (t/5000)
            const radius = (seg.params?.radius ?? 30)
            x = Math.cos(angle)*radius
            y = Math.sin(angle)*radius
          } else if (seg.formation === 'grid'){
            const cols = seg.params?.cols ?? Math.ceil(Math.sqrt(droneCount))
            const spacing = seg.params?.spacing ?? 4
            const cx = i % cols, cy = Math.floor(i/cols)
            x = (cx - cols/2) * spacing
            y = (cy - Math.floor(droneCount/cols)/2) * spacing
          } else if (seg.formation === 'wave'){
            const amp = seg.params?.amplitude ?? 12
            const tx = (i / droneCount) * 50
            x = tx
            y = Math.sin((t/700) + i/10) * amp
          } else {
            x = (i - droneCount/2) * 1.2
            y = 0
          }
          // convert local meters to lat/lon using origin
          const lat = origin.lat + this.metersToLat(y / unitsPerMeter)
          const lon = origin.lon + this.metersToLon(x / unitsPerMeter, origin.lat)
          drones[i].waypoints.push({ t, lat, lon, alt_m: alt })
        }
      }
    }
    const mission: ExportMission = {
      missionId: choreo.meta?.name || 'mission',
      origin: { lat: origin.lat, lon: origin.lon, alt_m: 0 },
      timeBase: { startMs: 0, unit: 'ms' },
      drones,
      safety: { minSeparation_m: 2.0, maxSpeed_mps: 5.0 }
    }
    return mission
  }
}
