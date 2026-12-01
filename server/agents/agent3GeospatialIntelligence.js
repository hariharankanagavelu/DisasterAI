
import { fetchNearbyGeospatialContext } from '../services/overpassService.js';
import { fetchEnvironmentalContext } from '../services/environmentalService.js';
import { isValidCoordinatePair } from '../utils/validation.js';

const IMPACT_CATEGORIES = {
  CONFIRMED: 'confirmed_affected',
  POTENTIAL: 'potentially_affected',
  ASSESSMENT: 'requires_further_assessment',
  INSUFFICIENT: 'insufficient_data',
};

const MAX_DISTANCE = {
  waterways: 2.0,
  bridges: 1.5,
  facilities: 5.0,
};

function isValidNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function safeText(value, fallback = 'Unknown') {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : fallback;
}

function safeDistance(value) {
  return isValidNumber(value) && value >= 0 ? value : null;
}

function isValidMapLocation(item) {
  return (
    item &&
    isValidCoordinatePair(item.latitude, item.longitude)
  );
}

function getHazardType(agent1Output) {
  return String(agent1Output?.disasterType || 'indeterminate')
    .toLowerCase()
    .trim();
}

function getDamageLevel(agent2Output) {
  const level = String(
    agent2Output?.overallDamageLevel || 'unknown'
  ).toLowerCase();

  return ['low', 'moderate', 'high', 'unknown'].includes(level)
    ? level
    : 'unknown';
}

function hasVisualAffectedEvidence(agent1Output) {
  if (!agent1Output) return false;

  const disasterType = getHazardType(agent1Output);

  const identifiableDisasters = [
    'flood',
    'earthquake',
    'landslide',
    'wildfire',
    'storm',
    'structural_collapse',
  ];

  const hasAffectedAreas =
    Array.isArray(agent1Output.floodedOrAffectedAreas) &&
    agent1Output.floodedOrAffectedAreas.length > 0;

  const hasInfrastructureDamage =
    Array.isArray(agent1Output.visibleInfrastructureDamage) &&
    agent1Output.visibleInfrastructureDamage.length > 0;

  const hasBlockedRoads =
    Array.isArray(agent1Output.blockedRoads) &&
    agent1Output.blockedRoads.length > 0;

  return (
    identifiableDisasters.includes(disasterType) &&
    (
      hasAffectedAreas ||
      hasInfrastructureDamage ||
      hasBlockedRoads
    )
  );
}

function getHazardRules(disasterType) {
  switch (disasterType) {
    case 'flood':
      return {
        waterwaysRelevant: true,
        bridgesRelevant: true,
        environmentalRelevant: true,
      };

    case 'landslide':
      return {
        waterwaysRelevant: false,
        bridgesRelevant: false,
        environmentalRelevant: true,
      };

    case 'storm':
      return {
        waterwaysRelevant: true,
        bridgesRelevant: true,
        environmentalRelevant: true,
      };

    case 'earthquake':
      return {
        waterwaysRelevant: false,
        bridgesRelevant: true,
        environmentalRelevant: false,
      };

    case 'wildfire':
      return {
        waterwaysRelevant: false,
        bridgesRelevant: false,
        environmentalRelevant: true,
      };

    default:
      return {
        waterwaysRelevant: false,
        bridgesRelevant: false,
        environmentalRelevant: false,
      };
  }
}

function createStableZoneId(prefix, value) {
  const normalized = String(value || 'UNKNOWN')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 60);

  return `${prefix}-${normalized}`;
}

function createInsufficientZone({
  name,
  latitude = null,
  longitude = null,
  source,
  evidence,
  uncertainty,
}) {
  return {
    zoneId: createStableZoneId('IMP-INSUFFICIENT', source),
    name,
    category: IMPACT_CATEGORIES.INSUFFICIENT,
    latitude,
    longitude,
    observationSource: source,
    evidence,
    uncertainty,
  };
}

function getEnvironmentalSignals(envContext, hazardRules) {
  const rainfall = envContext?.past24hPrecipitationMm;
  const elevation = envContext?.elevationMeters;

  return {
    heavyRainSignal:
      hazardRules.environmentalRelevant &&
      isValidNumber(rainfall) &&
      rainfall >= 15,

    lowElevationSignal:
      hazardRules.environmentalRelevant &&
      isValidNumber(elevation) &&
      elevation <= 15,
  };
}

function getPrimaryZone({
  resolvedCoordinates,
  coordinateSource,
  agent1Output,
  visuallyAffected,
}) {
  return {
    zoneId: 'IMP-PRIMARY-01',
    name: `Observed Reference Sector (${resolvedCoordinates.latitude.toFixed(4)}, ${resolvedCoordinates.longitude.toFixed(4)})`,
    category: IMPACT_CATEGORIES.ASSESSMENT,
    latitude: resolvedCoordinates.latitude,
    longitude: resolvedCoordinates.longitude,
    observationSource: coordinateSource,
    evidence: visuallyAffected
      ? safeText(
          agent1Output?.overallSummary,
          'Visual damage indicators were reported by Agent 1.'
        )
      : 'A geographical reference point is available, but sufficient visual impact evidence was not identified.',
    uncertainty:
      'The image-to-coordinate match and geographical extent of the observed scene have not been independently verified. Human verification is required before confirming geographical impact.',
    visualEvidenceDetected: visuallyAffected,
    humanVerificationRequired: true,
  };
}

function buildImpactClassification({
  hasValidCoordinates,
  resolvedCoordinates,
  coordinateSource,
  agent1Output,
  osmContext,
  envContext,
}) {
  const zones = [];

  const disasterType = getHazardType(agent1Output);
  const hazardRules = getHazardRules(disasterType);

  if (!hasValidCoordinates) {
    zones.push(
      createInsufficientZone({
        name: 'Ungeoreferenced Image Scene',
        source: 'IMAGE_ONLY_NO_COORDINATES',
        evidence:
          'Visual observations are available, but no valid operator-supplied or EXIF coordinates were found.',
        uncertainty:
          'Nearby roads, waterways, facilities, and environmental conditions cannot be reliably associated with the image.',
      })
    );

    return {
      primaryStatus: IMPACT_CATEGORIES.INSUFFICIENT,
      summary:
        'Geographical assessment is unavailable because valid coordinates are missing.',
      counts: {
        confirmed_affected: 0,
        potentially_affected: 0,
        requires_further_assessment: 0,
        insufficient_data: 1,
      },
      zones,
      humanVerificationRequired: true,
      verificationStatus: 'PENDING_HUMAN_REVIEW',
      disclaimer:
        'This assessment is an AI decision-support indicator, not a validated disaster forecast or an authoritative emergency assessment.',
    };
  }

  const visuallyAffected = hasVisualAffectedEvidence(agent1Output);

  // Coordinates are reference points, not proof of geographical impact.
  zones.push(
    getPrimaryZone({
      resolvedCoordinates,
      coordinateSource,
      agent1Output,
      visuallyAffected,
    })
  );

  const { heavyRainSignal, lowElevationSignal } =
    getEnvironmentalSignals(envContext, hazardRules);

  const hasEnvironmentalSignal =
    heavyRainSignal || lowElevationSignal;

  const osmAvailable =
    osmContext?.status === 'AVAILABLE' ||
    osmContext?.status === 'PARTIAL';

  // Nearby waterways.
  if (osmAvailable && hazardRules.waterwaysRelevant) {
    for (const waterway of (osmContext.waterways || []).slice(0, 3)) {
      const distance = safeDistance(waterway.distanceKm);

      if (
        !isValidMapLocation(waterway) ||
        distance === null ||
        distance > MAX_DISTANCE.waterways
      ) {
        continue;
      }

      const zoneId = createStableZoneId(
        'IMP-WATER',
        waterway.id
      );

      const canClassifyAsPotential =
        disasterType !== 'flood' || hasEnvironmentalSignal;

      zones.push({
        zoneId,
        name: `${safeText(waterway.name, 'Nearby Waterway')} (${safeText(waterway.waterwayType, 'waterway')})`,
        category: canClassifyAsPotential
          ? IMPACT_CATEGORIES.POTENTIAL
          : IMPACT_CATEGORIES.ASSESSMENT,
        latitude: waterway.latitude,
        longitude: waterway.longitude,
        observationSource: 'OSM_OVERPASS_API',
        evidence:
          `Mapped waterway approximately ${distance} km from the assessed reference point.` +
          (heavyRainSignal
            ? ` Open-Meteo reports ${envContext.past24hPrecipitationMm} mm precipitation over the past 24 hours.`
            : '') +
          (lowElevationSignal
            ? ` Reported terrain elevation is ${envContext.elevationMeters} m.`
            : ''),
        uncertainty:
          'Water levels, flow direction, embankment condition, and actual impact have not been verified. Proximity and environmental context alone cannot establish flooding.',
        humanVerificationRequired: true,
      });
    }
  }

  // Nearby bridges.
  if (osmAvailable && hazardRules.bridgesRelevant) {
    for (const bridge of (osmContext.bridges || []).slice(0, 3)) {
      const distance = safeDistance(bridge.distanceKm);

      if (
        !isValidMapLocation(bridge) ||
        distance === null ||
        distance > MAX_DISTANCE.bridges
      ) {
        continue;
      }

      zones.push({
        zoneId: createStableZoneId('IMP-BRIDGE', bridge.id),
        name: `${safeText(bridge.name, 'Nearby Bridge')} (Bridge)`,
        category: IMPACT_CATEGORIES.ASSESSMENT,
        latitude: bridge.latitude,
        longitude: bridge.longitude,
        observationSource: 'OSM_OVERPASS_API',
        evidence:
          `Mapped bridge approximately ${distance} km from the assessed reference point.`,
        uncertainty:
          'Structural condition, accessibility, and actual exposure to the disaster are unknown and require independent verification.',
        humanVerificationRequired: true,
      });
    }
  }

  // Nearby emergency facilities.
  if (osmAvailable) {
    for (const facility of (osmContext.facilities || []).slice(0, 5)) {
      const distance = safeDistance(facility.distanceKm);

      if (
        !isValidMapLocation(facility) ||
        distance === null ||
        distance > MAX_DISTANCE.facilities
      ) {
        continue;
      }

      zones.push({
        zoneId: createStableZoneId('IMP-FACILITY', facility.id),
        name: `${safeText(facility.name, 'Nearby Facility')} (${safeText(facility.type, 'facility').replace(/_/g, ' ')})`,
        category: IMPACT_CATEGORIES.ASSESSMENT,
        latitude: facility.latitude,
        longitude: facility.longitude,
        observationSource: 'OSM_OVERPASS_API',
        evidence:
          `Mapped facility approximately ${distance} km from the assessed reference point.`,
        uncertainty:
          'Facility operational status, actual exposure, and access conditions have not been verified.',
        humanVerificationRequired: true,
      });
    }
  }

  // Report unavailable environmental information.
  if (
    hazardRules.environmentalRelevant &&
    envContext?.status !== 'AVAILABLE'
  ) {
    zones.push(
      createInsufficientZone({
        name: 'Environmental Context Unavailable',
        latitude: resolvedCoordinates.latitude,
        longitude: resolvedCoordinates.longitude,
        source: 'ENVIRONMENTAL_CONTEXT_UNAVAILABLE',
        evidence: safeText(
          envContext?.summary,
          'No usable environmental indicators were returned.'
        ),
        uncertainty:
          'Weather and elevation context could not be incorporated into the assessment.',
      })
    );
  } else if (
    hazardRules.environmentalRelevant &&
    !isValidNumber(envContext?.past24hPrecipitationMm) &&
    !isValidNumber(envContext?.elevationMeters)
  ) {
    zones.push(
      createInsufficientZone({
        name: 'Environmental Indicators Missing',
        latitude: resolvedCoordinates.latitude,
        longitude: resolvedCoordinates.longitude,
        source: 'ENVIRONMENTAL_INDICATORS_MISSING',
        evidence:
          'The environmental service responded but did not return usable rainfall or elevation measurements.',
        uncertainty:
          'Environmental risk indicators could not be evaluated.',
      })
    );
  }

  // Report unavailable geographical information.
  if (!osmAvailable) {
    zones.push(
      createInsufficientZone({
        name: 'Surrounding Geographic Context Unavailable',
        latitude: resolvedCoordinates.latitude,
        longitude: resolvedCoordinates.longitude,
        source: 'OSM_CONTEXT_UNAVAILABLE',
        evidence: safeText(
          osmContext?.note,
          'OpenStreetMap geographical information was unavailable.'
        ),
        uncertainty:
          'Nearby geographical features could not be verified.',
      })
    );
  }

  const counts = {
    confirmed_affected: zones.filter(
      (zone) => zone.category === IMPACT_CATEGORIES.CONFIRMED
    ).length,

    potentially_affected: zones.filter(
      (zone) => zone.category === IMPACT_CATEGORIES.POTENTIAL
    ).length,

    requires_further_assessment: zones.filter(
      (zone) => zone.category === IMPACT_CATEGORIES.ASSESSMENT
    ).length,

    insufficient_data: zones.filter(
      (zone) => zone.category === IMPACT_CATEGORIES.INSUFFICIENT
    ).length,
  };

  return {
    primaryStatus: IMPACT_CATEGORIES.ASSESSMENT,

    summary:
      `Classification: ${counts.confirmed_affected} confirmed affected, ` +
      `${counts.potentially_affected} potentially affected, ` +
      `${counts.requires_further_assessment} requiring further assessment, and ` +
      `${counts.insufficient_data} insufficient-data location(s).`,

    counts,
    zones,

    humanVerificationRequired: true,
    verificationStatus: 'PENDING_HUMAN_REVIEW',

    disclaimer:
      'Potential-impact locations are indicators based on geographical proximity and available environmental context. They are not confirmed casualties, damage reports, or validated forecasts. All geographical classifications require human verification.',
  };
}

export async function runGeospatialIntelligenceAgent({
  agent1Output,
  agent2Output,
  userCoordinates,
  exifCoordinates,
}) {
  let resolvedCoordinates = null;
  let coordinateSource = 'UNAVAILABLE';

  // Operator-supplied coordinates take priority over EXIF.
  if (
    userCoordinates &&
    isValidCoordinatePair(
      userCoordinates.latitude,
      userCoordinates.longitude
    )
  ) {
    resolvedCoordinates = userCoordinates;
    coordinateSource = 'USER_SUPPLIED';
  } else if (
    exifCoordinates &&
    isValidCoordinatePair(
      exifCoordinates.latitude,
      exifCoordinates.longitude
    )
  ) {
    resolvedCoordinates = exifCoordinates;
    coordinateSource = 'EXIF_METADATA';
  }

  const hasValidCoordinates = Boolean(resolvedCoordinates);

  let osmContext = {
    status: 'UNAVAILABLE',
    source: 'NOT_REQUESTED',
    note:
      'Geographical lookup skipped because valid coordinates are unavailable.',
    facilities: [],
    roads: [],
    waterways: [],
    bridges: [],
  };

  let environmentalContext = {
    status: 'UNAVAILABLE',
    note:
      'Environmental lookup skipped because valid coordinates are unavailable.',
    elevationMeters: null,
    currentPrecipitationMm: null,
    past24hPrecipitationMm: null,
    weatherCode: null,
  };

  if (hasValidCoordinates) {
    const [osmResult, environmentalResult] =
      await Promise.allSettled([
        fetchNearbyGeospatialContext(
          resolvedCoordinates.latitude,
          resolvedCoordinates.longitude
        ),
        fetchEnvironmentalContext(
          resolvedCoordinates.latitude,
          resolvedCoordinates.longitude
        ),
      ]);

    if (
      osmResult.status === 'fulfilled' &&
      osmResult.value
    ) {
      osmContext = {
        ...osmContext,
        ...osmResult.value,

        facilities: Array.isArray(osmResult.value.facilities)
          ? osmResult.value.facilities
          : [],

        roads: Array.isArray(osmResult.value.roads)
          ? osmResult.value.roads
          : [],

        waterways: Array.isArray(osmResult.value.waterways)
          ? osmResult.value.waterways
          : [],

        bridges: Array.isArray(osmResult.value.bridges)
          ? osmResult.value.bridges
          : [],
      };
    } else {
      osmContext.note =
        osmResult.status === 'rejected'
          ? `OpenStreetMap request failed: ${safeText(osmResult.reason?.message, 'Unknown error')}`
          : 'OpenStreetMap returned no usable result.';
    }

    if (
      environmentalResult.status === 'fulfilled' &&
      environmentalResult.value
    ) {
      environmentalContext = {
        ...environmentalContext,
        ...environmentalResult.value,
      };
    } else {
      environmentalContext.note =
        environmentalResult.status === 'rejected'
          ? `Environmental request failed: ${safeText(environmentalResult.reason?.message, 'Unknown error')}`
          : 'Environmental service returned no usable result.';
    }
  }

  const positionalAccuracyNote = hasValidCoordinates
    ? coordinateSource === 'USER_SUPPLIED'
      ? 'Coordinates were manually supplied by the operator. They are a geographical reference point and do not automatically establish the exact image footprint or affected-area boundary.'
      : 'Coordinates were extracted from image EXIF metadata. Camera or UAV coordinates may differ from the actual ground target location.'
    : 'No valid coordinates were supplied or extracted from EXIF metadata. Image pixels alone cannot establish real-world geographical coordinates.';

  const impactClassification = buildImpactClassification({
    hasValidCoordinates,
    resolvedCoordinates,
    coordinateSource,
    agent1Output,
    osmContext,
    envContext: environmentalContext,
  });

  const affectedLocations = hasValidCoordinates
    ? [
        {
          locationId: 'LOC-PRIMARY-01',
          label: `Assessed Sector (${resolvedCoordinates.latitude.toFixed(4)}, ${resolvedCoordinates.longitude.toFixed(4)})`,
          latitude: resolvedCoordinates.latitude,
          longitude: resolvedCoordinates.longitude,
          coordinateSource,
          observedDisasterType: getHazardType(agent1Output),
          damageLevel: getDamageLevel(agent2Output),
          impactCategory: impactClassification.primaryStatus,
          detectionCount: Array.isArray(agent1Output?.visibleObjects)
            ? agent1Output.visibleObjects.reduce(
                (total, object) =>
                  total +
                  (Number.isFinite(Number(object.countEstimate))
                    ? Math.max(0, Number(object.countEstimate))
                    : 0),
                0
              )
            : 0,
          humanVerificationRequired: true,
        },
      ]
    : [];

  return {
    hasValidCoordinates,
    coordinates: resolvedCoordinates,
    coordinateSource,
    positionalAccuracyNote,

    affectedLocations,

    nearbyFacilities: osmContext.facilities,
    nearbyRoads: osmContext.roads,
    nearbyWaterways: osmContext.waterways,
    nearbyBridges: osmContext.bridges,

    geospatialDataStatus: osmContext.status,
    geospatialDataSource: osmContext.source,
    geospatialNote: osmContext.note,

    environmentalContext,

    impactClassification,
  };
}

