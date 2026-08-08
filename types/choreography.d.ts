export type Choreography = {
  meta?: { name?: string; origin?: { lat:number; lon:number }; unitsPerMeter?: number }
  timeline: Array<{ time:number; formation:string; duration:number; params?: any }>
}

export type ExportMission = {
  missionId: string
  origin?: { lat:number; lon:number; alt_m?:number }
  timeBase: { startMs: number; unit: 'ms' }
  drones: Array<{ id:number; waypoints: Array<{ t:number; lat:number; lon:number; alt_m:number }> }>
  safety?: { minSeparation_m:number; maxSpeed_mps:number }
}
