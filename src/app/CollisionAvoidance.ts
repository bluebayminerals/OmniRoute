// very small helper for collision avoidance and altitude layering

export function assignAltitudeLayers(droneCount:number, baseAlt=20, layerSpacing=1.0){
  const perLayer = Math.ceil(Math.sqrt(droneCount))
  const alts: number[] = []
  for(let i=0;i<droneCount;i++){
    alts.push(baseAlt + (i % perLayer) * (layerSpacing))
  }
  return alts
}
