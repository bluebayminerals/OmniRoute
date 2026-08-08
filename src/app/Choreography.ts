export type Choreography = {
  meta?: { name?: string; origin?: { lat:number; lon:number }; unitsPerMeter?: number }
  timeline: Array<ChoreoTimeline>
}

export type ChoreoTimeline = {
  time: number
  formation: 'circle'|'grid'|'wave'|'swarm'
  duration: number
  params?: any
}

// a small helper to validate or load choreographies
export function loadChoreography(raw: any): Choreography{
  return raw as Choreography
}
