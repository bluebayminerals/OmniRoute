# Drone export format

This document describes the exported mission JSON produced by the exporter (web UI and scripts/export-choreo.js).

Top-level fields
- missionId: string
- origin: { lat, lon, alt_m }
- timeBase: { startMs, unit }
- drones: array of { id, waypoints: [ { t, lat, lon, alt_m } ] }
- safety: { minSeparation_m, maxSpeed_mps }

Notes
- Coordinates are WGS84 lat/lon and alt_m is meters AMSL.
- The exporter uses a flat-earth approximation (suitable for small show footprints). For larger distances use a geodetic library.
- The script includes a simple collision-avoidance assignment (altitude layering) but does not replace a full mission planner.
