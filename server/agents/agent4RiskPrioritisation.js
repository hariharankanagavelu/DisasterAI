
import { Type, generateStructuredAnalysis } from '../services/geminiService.js';

const riskPrioritisationSchema = {
  type: Type.OBJECT,
  properties: {
    overallRiskLevel: {
      type: Type.STRING,
      enum: ['critical', 'high', 'medium', 'low', 'insufficient_data'],
    },
    prioritisedAreas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          areaId: { type: Type.STRING },
          areaName: { type: Type.STRING },
          priorityRank: { type: Type.INTEGER },
          priorityLevel: {
            type: Type.STRING,
            enum: ['critical', 'high', 'medium', 'low', 'insufficient_data'],
          },
          priorityScore: {
            type: Type.INTEGER,
            description: 'AI-generated decision-support score from 0 to 100, not a probability.',
          },
          rationale: { type: Type.STRING },
          supportingEvidence: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          missingInformation: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'areaId',
          'areaName',
          'priorityRank',
          'priorityLevel',
          'priorityScore',
          'rationale',
          'supportingEvidence',
          'missingInformation',
        ],
      },
    },
    keyMissingInformation: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Assessment confidence from 0 to 1.',
    },
  },
  required: [
    'overallRiskLevel',
    'prioritisedAreas',
    'keyMissingInformation',
    'confidence',
  ],
};

const VALID_RISK_LEVELS = [
  'critical',
  'high',
  'medium',
  'low',
  'insufficient_data',
];

function sanitizeConfidence(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.max(0, Math.min(1, number));
}

function sanitizeScore(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return 0;

  return Math.max(0, Math.min(100, Math.round(number)));
}

function sanitizeRiskLevel(value) {
  return VALID_RISK_LEVELS.includes(value)
    ? value
    : 'insufficient_data';
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function safeText(value, fallback = 'Not available') {
  return typeof value === 'string' && value.trim()
    ? value.trim()
    : fallback;
}

function safeStringArray(value) {
  return safeArray(value)
    .filter((item) => typeof item === 'string' && item.trim())
    .map((item) => item.trim())
    .slice(0, 10);
}

// Convert a score into a consistent priority level.
// These are application-level display thresholds, not official standards.
function getPriorityLevel(score, insufficientData = false) {
  if (insufficientData) return 'insufficient_data';
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

// Extract only real geographical zones supplied by Agent 3.
function getValidZones(agent3Output) {
  return safeArray(
    agent3Output?.impactClassification?.zones
  )
    .filter((zone) => zone && typeof zone === 'object')
    .map((zone) => {
      const id = zone.id ?? zone.areaId ?? zone.zoneId;
      const name = zone.name ?? zone.areaName ?? zone.zoneName;

      return {
        id: typeof id === 'string' ? id.trim() : '',
        name: typeof name === 'string' ? name.trim() : '',
        original: zone,
      };
    })
    .filter((zone) => zone.id && zone.name);
}

function buildCompactInput({
  agent1Output,
  agent2Output,
  agent3Output,
}) {
  const impact = agent3Output?.impactClassification;

  return {
    imageIntelligence: {
      disasterType: safeText(
        agent1Output?.disasterType,
        'indeterminate'
      ),
      overallSummary: safeText(agent1Output?.overallSummary),
      observedSeverity: safeText(
        agent1Output?.observedSeverity,
        'unknown'
      ),
      confidence: sanitizeConfidence(agent1Output?.confidence),
      uncertainty: safeText(agent1Output?.uncertainty),

      buildingsCount:
        agent1Output?.buildings?.observedCountEstimate ?? 0,

      vehiclesCount:
        agent1Output?.vehicles?.observedCountEstimate ?? 0,

      distinguishablePeopleCount:
        agent1Output?.people?.distinguishableCountEstimate ?? 0,

      blockedRoads: safeArray(agent1Output?.blockedRoads),
      affectedAreas: safeArray(
        agent1Output?.floodedOrAffectedAreas
      ),
      infrastructureDamage: safeArray(
        agent1Output?.visibleInfrastructureDamage
      ),
    },

    damageAssessment: {
      overallDamageLevel: safeText(
        agent2Output?.overallDamageLevel,
        'unknown'
      ),
      assessmentSummary: safeText(
        agent2Output?.assessmentSummary
      ),
      confidence: sanitizeConfidence(agent2Output?.confidence),
      uncertainty: safeText(agent2Output?.uncertainty),

      infrastructureAssessments: safeArray(
        agent2Output?.infrastructureAssessments
      ),
      secondaryHazardsObserved: safeArray(
        agent2Output?.secondaryHazardsObserved
      ),

      verificationRequired:
        agent2Output?.verificationRequired !== false,

      recommendedInspectionAreas: safeArray(
        agent2Output?.recommendedInspectionAreas
      ),
    },

    geospatialIntelligence: {
      hasValidCoordinates:
        agent3Output?.hasValidCoordinates === true,

      coordinates: agent3Output?.coordinates || null,

      coordinateSource: safeText(
        agent3Output?.coordinateSource,
        'UNAVAILABLE'
      ),

      geospatialDataStatus: safeText(
        agent3Output?.geospatialDataStatus,
        'UNAVAILABLE'
      ),

      nearbyFacilities: safeArray(
        agent3Output?.nearbyFacilities
      ).slice(0, 10),

      nearbyRoads: safeArray(
        agent3Output?.nearbyRoads
      ).slice(0, 10),

      nearbyWaterways: safeArray(
        agent3Output?.nearbyWaterways
      ).slice(0, 10),

      nearbyBridges: safeArray(
        agent3Output?.nearbyBridges
      ).slice(0, 10),

      impactClassification: {
        primaryStatus:
          impact?.primaryStatus || 'insufficient_data',

        counts: impact?.counts || {},

        summary: safeText(impact?.summary),

        zones: safeArray(impact?.zones).slice(0, 20),

        disclaimer: safeText(impact?.disclaimer),
      },

      environmentalContext: {
        status:
          agent3Output?.environmentalContext?.status || 'UNKNOWN',

        summary: safeText(
          agent3Output?.environmentalContext?.summary
        ),

        past24hPrecipitationMm:
          agent3Output?.environmentalContext
            ?.past24hPrecipitationMm ?? null,

        elevationMeters:
          agent3Output?.environmentalContext
            ?.elevationMeters ?? null,
      },
    },
  };
}

export async function runRiskPrioritisationAgent({
  agent1Output,
  agent2Output,
  agent3Output,
}) {
  if (!agent1Output || !agent2Output || !agent3Output) {
    throw new Error(
      'Agent 4 requires outputs from Agents 1, 2, and 3.'
    );
  }

  const validZones = getValidZones(agent3Output);

  const compactInput = buildCompactInput({
    agent1Output,
    agent2Output,
    agent3Output,
  });

  const systemInstruction = `
You are Agent 4: Risk Prioritisation Agent in DisasterAI.

Your task is to rank geographical impact zones using the outputs
of Image Intelligence, Damage Assessment and Geospatial Intelligence.

ASSESSMENT RULES:

1. EVIDENCE FIRST
Every priority decision must be supported by supplied evidence.
Never invent coordinates, facilities, casualties, damage or forecasts.

2. DISTINGUISH IMPACT CATEGORIES

Confirmed visual observation:
Direct visual evidence indicates an affected scene at a geographical
reference point. GPS alone does not prove damage.

Potential exposure:
Geographical proximity and relevant environmental indicators
suggest possible exposure. This is not confirmed damage.

Requires further assessment:
Evidence is incomplete or independent verification is needed.

Insufficient data:
Available information is too limited for meaningful assessment.

3. PRIORITY SCORING

Return a score from 0 to 100.
This is an AI-generated decision-support score, not a probability,
scientific prediction or official emergency rating.

Consider:
- Visible damage evidence.
- Observed disaster severity.
- Relevant secondary hazards.
- Potential exposure supported by Agent 3.
- Observed access constraints.
- Uncertainty and missing information.

Do not assign high priority merely because a facility or bridge
is nearby.

4. PRIORITY LEVELS

Use these score bands consistently:
- 85 to 100: critical
- 65 to 84: high
- 40 to 64: medium
- 0 to 39: low

Use insufficient_data when evidence is inadequate,
regardless of the numerical score.

5. PEOPLE
A distinguishable person count is not a casualty count.
Never infer injuries, fatalities, trapped people or occupancy.

6. INFRASTRUCTURE
Do not claim that buildings, bridges or roads are safe or unsafe
without verified engineering or field evidence.

7. GEOGRAPHICAL ACCURACY
Use only actual area IDs and names supplied by Agent 3.
Never create new geographical areas.

8. UNCERTAINTY
Identify missing coordinates, unavailable environmental data,
unverified road access and missing field verification.

9. RANKING
Rank areas from highest to lowest priority.
Use unique ranks beginning at 1.

10. CONFIDENCE
Return a value between 0.0 and 1.0.
Reduce confidence when evidence is incomplete or conflicting.

11. HUMAN REVIEW
These results support human decision-making.
They must not independently trigger emergency dispatch
or replace professional assessment.

Return only structured JSON matching the requested schema.
`;

  const prompt = `
Analyze the following combined disaster intelligence data.

${JSON.stringify(compactInput, null, 2)}

Valid geographical zones supplied by Agent 3:

${JSON.stringify(
  validZones.map((zone) => ({
    areaId: zone.id,
    areaName: zone.name,
  })),
  null,
  2
)}

Your tasks:

1. Assess the available geographical zones.
2. Rank areas using evidence-based priority scores.
3. Explain the reason behind every ranking.
4. Separate observed damage from potential exposure.
5. Identify missing information.
6. Calculate an overall risk level based on available evidence.

IMPORTANT:
- Use only the exact areaId and areaName from the valid zones list.
- Do not create, rename or invent geographical areas.
- Do not include an area that is absent from the valid zones list.
- Do not interpret a lack of evidence as proof of safety.
- If no valid zones are supplied, return an empty prioritisedAreas array.
- If the evidence is insufficient, use insufficient_data.
- Priority scores are decision-support scores, not probabilities.

Return only the requested structured result.
`;

  const { data, model } = await generateStructuredAnalysis({
    agentName: 'Agent 4: Risk Prioritisation Agent',
    systemInstruction,
    prompt,
    schema: riskPrioritisationSchema,
  });

  // Reject malformed model responses safely.
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(
      'Agent 4 returned an invalid risk prioritisation response.'
    );
  }

  // Only allow area IDs that genuinely exist in Agent 3 output.
  const validZoneMap = new Map(
    validZones.map((zone) => [zone.id, zone])
  );

  const prioritisedAreas = safeArray(data.prioritisedAreas)
    .filter(
      (area) =>
        area &&
        typeof area === 'object' &&
        typeof area.areaId === 'string' &&
        validZoneMap.has(area.areaId.trim())
    )
    .map((area) => {
      const actualZone = validZoneMap.get(area.areaId.trim());
      const score = sanitizeScore(area.priorityScore);

      const insufficientData =
        area.priorityLevel === 'insufficient_data';

      return {
        areaId: actualZone.id,
        areaName: actualZone.name,

        priorityRank: Math.max(
          1,
          Math.round(Number(area.priorityRank) || 1)
        ),

        priorityLevel: getPriorityLevel(
          score,
          insufficientData
        ),

        priorityScore: score,

        rationale: safeText(area.rationale),

        supportingEvidence: safeStringArray(
          area.supportingEvidence
        ),

        missingInformation: safeStringArray(
          area.missingInformation
        ),
      };
    })
    .sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }

      return a.priorityRank - b.priorityRank;
    })
    .map((area, index) => ({
      ...area,
      priorityRank: index + 1,
    }));

  return {
    ...data,

    overallRiskLevel: sanitizeRiskLevel(
      data.overallRiskLevel
    ),

    prioritisedAreas,

    keyMissingInformation: safeStringArray(
      data.keyMissingInformation
    ),

    confidence: sanitizeConfidence(data.confidence),

    modelUsed: model,
  };
}
