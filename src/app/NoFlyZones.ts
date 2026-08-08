export type NoFlyZone = {
  id: string
  type: 'circle'|'polygon'
  lat: number
  lon: number
  radius_m?: number
  polygon?: Array<{ lat:number; lon:number }>
  minAlt?: number
  maxAlt?: number
}

export function pointInCircle(lat:number, lon:number, zone: NoFlyZone){
  if (zone.type !== 'circle' || zone.radius_m == null) return false
  const dy = (lat - zone.lat) * 111320
  const dx = (lon - zone.lon) * (40075000 * Math.cos(zone.lat * Math.PI/180) / 360)
  return (dx*dx+dy*dy) <= (zone.radius_m*zone.radius_m)
}
