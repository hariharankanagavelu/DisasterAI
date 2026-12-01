import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  AlertTriangle,
  Building,
  CloudRain,
  Compass,
  Hospital,
  Loader2,
  MapPin,
  Navigation,
} from 'lucide-react';
import { formatCoordinates, getSeverityMeta } from '../utils/formatters';

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.setView(center, 14, { animate: true });
    }
  }, [center, map]);
  return null;
}

const facilityIcon = L.divIcon({
  className: 'custom-facility-icon',
  html: `<div style="background:#0e7490;border:2px solid #67e8f9;color:#fff;width:24px;height:24px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,0.6);">+</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const IMPACT_STYLES = {
  confirmed_affected: { color: '#f43f5e', label: 'Confirmed Affected', dashArray: undefined },
  potentially_affected: { color: '#f59e0b', label: 'Potentially Affected', dashArray: '5, 5' },
  requires_further_assessment: { color: '#3b82f6', label: 'Requires Assessment', dashArray: '3, 4' },
  insufficient_data: { color: '#94a3b8', label: 'Insufficient Data', dashArray: '2, 4' },
};

export default function DisasterMapView({
  dataset,
  currentAnalysis,
  mapTheme,
  isDemo,
  onUpdateCoordinates,
  isProcessing,
}) {
  const [selectedLocId, setSelectedLocId] = useState(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [coordError, setCoordError] = useState(null);

  const { georeferencedLocations, deduplicatedFacilities, impactZones } = useMemo(() => {
    const locs = [];
    const facMap = new Map();
    const zones = [];

    for (const item of dataset) {
      const geo = item.finalReport?.geospatial;
      if (geo?.hasValidCoordinates && Array.isArray(geo.affectedLocations)) {
        for (const loc of geo.affectedLocations) {
          locs.push({
            ...loc,
            key: `${item.analysisId}-${loc.locationId}`,
            analysisId: item.analysisId,
            filename: item.filename,
            isDemo: item.isDemo,
            summary: item.finalReport?.summary?.overallSummary,
            facilities: geo.nearbyFacilities || [],
            roads: geo.nearbyRoads || [],
            geospatialNote: geo.geospatialNote,
            positionalAccuracyNote: geo.positionalAccuracyNote,
            environmentalContext: geo.environmentalContext || null,
            impactClassification: geo.impactClassification || null,
          });
        }
        for (const fac of geo.nearbyFacilities || []) {
          const facKey = `${fac.id}-${fac.latitude}-${fac.longitude}`;
          if (!facMap.has(facKey)) {
            facMap.set(facKey, { ...fac, uniqueKey: `${item.analysisId}-${fac.id}`, isDemo: item.isDemo });
          }
        }
        for (const zone of geo.impactClassification?.zones || []) {
          if (typeof zone.latitude === 'number' && typeof zone.longitude === 'number') {
            zones.push({
              ...zone,
              uniqueKey: `${item.analysisId}-${zone.zoneId}`,
              isDemo: item.isDemo,
            });
          }
        }
      }
    }

    return {
      georeferencedLocations: locs,
      deduplicatedFacilities: Array.from(facMap.values()),
      impactZones: zones,
    };
  }, [dataset]);

  // Reset selected location when switching mode or active analysis
  useEffect(() => {
    setSelectedLocId(null);
    setCoordError(null);
  }, [isDemo, currentAnalysis?.analysisId]);

  const activeLocation =
    georeferencedLocations.find((l) => l.key === selectedLocId) ||
    georeferencedLocations.find((l) => l.analysisId === currentAnalysis?.analysisId) ||
    georeferencedLocations[0] ||
    null;

  const mapCenter = activeLocation
    ? [activeLocation.latitude, activeLocation.longitude]
    : [13.0674, 80.2376];

  const handleCoordSubmit = async (e) => {
    e.preventDefault();
    setCoordError(null);

    if (!currentAnalysis || currentAnalysis.isDemo) {
      setCoordError('Upload and analyse a live image first before attaching live coordinates.');
      return;
    }

    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCoordError('Latitude must be a valid number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setCoordError('Longitude must be a valid number between -180 and 180.');
      return;
    }

    try {
      await onUpdateCoordinates({
        analysisId: currentAnalysis.analysisId,
        latitude: lat,
        longitude: lng,
      });
    } catch (err) {
      setCoordError(err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Positional Accuracy & Coordinate Entry Bar */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-4 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Compass className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                Manual Georeferencing (For Imagery Without GPS EXIF)
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Image pixels do not automatically provide real-world coordinates. Supply verified coordinates to run Agent 3–5 geospatial analysis and fetch nearby OpenStreetMap &amp; environmental context.
              </p>
            </div>
            {isDemo && (
              <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                DEMO DATA MAP
              </span>
            )}
          </div>

          <form onSubmit={handleCoordSubmit} className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-[140px] flex-1">
              <label htmlFor="map-manual-lat" className="mb-1 block text-[11px] text-slate-400">
                Latitude (-90 to 90)
              </label>
              <input
                id="map-manual-lat"
                type="text"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="e.g. 13.0827"
                className="w-full rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <div className="min-w-[140px] flex-1">
              <label htmlFor="map-manual-lng" className="mb-1 block text-[11px] text-slate-400">
                Longitude (-180 to 180)
              </label>
              <input
                id="map-manual-lng"
                type="text"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="e.g. 80.2707"
                className="w-full rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isProcessing || !currentAnalysis || currentAnalysis.isDemo}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {isProcessing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Apply &amp; Re-run Agents 3–5
            </button>
          </form>
          {coordError && (
            <p role="alert" className="mt-2 text-xs text-rose-300">
              {coordError}
            </p>
          )}
        </div>

        {/* Map Legend */}
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Map Legend &amp; Impact Tiers
          </h3>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="h-3 w-3 rounded-full bg-rose-500 ring-2 ring-rose-500/30" />
              Confirmed Affected
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="h-3 w-3 rounded-full border-2 border-dashed border-amber-400 bg-amber-400/20" />
              Potentially Affected
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="h-3 w-3 rounded-full border-2 border-dashed border-blue-400 bg-blue-400/20" />
              Needs Assessment
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-cyan-700 text-[10px] font-bold text-white">
                +
              </span>
              Emergency Facility
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Positional accuracy (e.g. 10m target) is NOT claimed without ground-truth survey validation.
          </p>
        </div>
      </div>

      {/* Main Map + Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div
          className={`relative h-[520px] overflow-hidden rounded-2xl border border-slate-800 bg-[#071022] lg:col-span-2 ${
            mapTheme === 'dark' ? 'osm-dark-tiles' : ''
          }`}
        >
          <MapContainer
            center={mapCenter}
            zoom={georeferencedLocations.length ? 13 : 5}
            className="h-full w-full"
            zoomControl={true}
          >
            <RecenterMap center={activeLocation ? [activeLocation.latitude, activeLocation.longitude] : null} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Impact Classification Zones (Potential & Assessment Rings) */}
            {impactZones
              .filter((z) => z.category !== 'confirmed_affected')
              .map((zone) => {
                const st = IMPACT_STYLES[zone.category] || IMPACT_STYLES.insufficient_data;
                return (
                  <CircleMarker
                    key={zone.uniqueKey}
                    center={[zone.latitude, zone.longitude]}
                    radius={10}
                    pathOptions={{
                      color: st.color,
                      fillColor: st.color,
                      fillOpacity: 0.2,
                      weight: 2,
                      dashArray: st.dashArray,
                    }}
                  >
                    <Popup>
                      <div className="min-w-[200px] space-y-1 text-xs">
                        <p className="font-semibold text-white">{zone.name}</p>
                        <p className="font-mono text-[10px] uppercase text-amber-300">{st.label}</p>
                        <p className="text-slate-300">{zone.evidence}</p>
                        <p className="text-[11px] text-slate-400">Uncertainty: {zone.uncertainty}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

            {/* Confirmed Primary Affected Location Markers */}
            {georeferencedLocations.map((loc) => {
              const sev = getSeverityMeta(loc.damageLevel);
              return (
                <CircleMarker
                  key={loc.key}
                  center={[loc.latitude, loc.longitude]}
                  radius={13}
                  pathOptions={{
                    color: sev.hex,
                    fillColor: sev.hex,
                    fillOpacity: 0.48,
                    weight: 2.5,
                  }}
                  eventHandlers={{
                    click: () => setSelectedLocId(loc.key),
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{loc.label}</span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                          {sev.label}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-300">
                        {formatCoordinates(loc.latitude, loc.longitude)}
                      </p>
                      <p className="text-slate-300">
                        Source: <span className="font-mono">{loc.coordinateSource}</span>
                      </p>
                      <p className="text-slate-300">Detections: {loc.detectionCount}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

            {deduplicatedFacilities.map((fac) => (
              <Marker
                key={fac.uniqueKey}
                position={[fac.latitude, fac.longitude]}
                icon={facilityIcon}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold text-cyan-300">{fac.name}</p>
                    <p className="capitalize text-slate-300">{fac.type.replace('_', ' ')}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      Distance: {fac.distanceKm ?? '?'} km {fac.isDemo ? '(DEMO)' : '(OSM)'}
                    </p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {georeferencedLocations.length === 0 && (
            <div className="pointer-events-none absolute inset-x-4 bottom-4 z-[500] rounded-xl border border-amber-500/40 bg-[#060e20]/95 p-3 text-xs text-amber-200 shadow-lg">
              <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                No Georeferenced Locations Yet (Insufficient Spatial Data)
              </p>
              <p className="mt-1">
                Enter valid Latitude &amp; Longitude above (or upload an image with GPS EXIF) to map detections and retrieve nearby emergency facilities &amp; weather context.
              </p>
            </div>
          )}
        </div>

        {/* Right Side Details Panel */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#081329] p-4 overflow-y-auto max-h-[520px]">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <MapPin className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            Selected Location &amp; Early Warning Context
          </h3>

          {activeLocation ? (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#050d1d] p-3">
                <p className="font-semibold text-white">{activeLocation.label}</p>
                <p className="mt-1 font-mono text-cyan-300">
                  {formatCoordinates(activeLocation.latitude, activeLocation.longitude)}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Coordinate Provenance:{' '}
                  <span className="font-mono text-slate-200">{activeLocation.coordinateSource}</span>
                </p>
                <p className="mt-2 text-slate-300">{activeLocation.summary}</p>
              </div>

              {/* Environmental & Weather Telemetry */}
              {activeLocation.environmentalContext && (
                <div className="rounded-xl border border-slate-800 bg-[#050d1d] p-3">
                  <h4 className="flex items-center gap-1.5 font-semibold text-cyan-300">
                    <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                    Environmental Telemetry
                  </h4>
                  <p className="mt-1.5 text-slate-300">{activeLocation.environmentalContext.summary}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Source: {activeLocation.environmentalContext.source}
                  </p>
                </div>
              )}

              {/* Impact Classification Summary */}
              {activeLocation.impactClassification && (
                <div className="rounded-xl border border-slate-800 bg-[#050d1d] p-3">
                  <h4 className="font-semibold text-white">Potential Impact &amp; Early Warning</h4>
                  <p className="mt-1 text-slate-300">{activeLocation.impactClassification.summary}</p>
                  <p className="mt-1.5 text-[10px] text-amber-300/90">
                    {activeLocation.impactClassification.disclaimer}
                  </p>
                </div>
              )}

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
                  <Hospital className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  Nearby Emergency Facilities ({activeLocation.facilities.length})
                </h4>
                {activeLocation.facilities.length > 0 ? (
                  <div className="space-y-2">
                    {activeLocation.facilities.map((fac) => (
                      <div
                        key={fac.id}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050d1d] px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-white">{fac.name}</p>
                          <p className="capitalize text-[11px] text-slate-400">
                            {fac.type.replace('_', ' ')}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-cyan-300">
                          {fac.distanceKm ?? '?'} km
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    {activeLocation.geospatialNote || 'No nearby facilities returned.'}
                  </p>
                )}
              </div>

              <div>
                <h4 className="mb-2 flex items-center gap-1.5 font-semibold text-slate-200">
                  <Building className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  Nearby Road Corridors ({activeLocation.roads.length})
                </h4>
                {activeLocation.roads.length > 0 ? (
                  <div className="space-y-1.5">
                    {activeLocation.roads.map((rd) => (
                      <div
                        key={rd.id}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#050d1d] px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-white">{rd.name}</p>
                          <p className="text-[10px] text-amber-300">
                            Passability: UNVERIFIED (OSM Ref)
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">{rd.highwayClass}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">No mapped major roads returned.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Select a marker on the map or supply coordinates for the active analysis to inspect nearby hospitals, road corridors, and environmental context.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
