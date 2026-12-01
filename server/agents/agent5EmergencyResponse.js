
import { Type, generateStructuredAnalysis } from '../services/geminiService.js';

const emergencyResponseSchema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: { type: Type.STRING },

    recommendedActions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          actionId: { type: Type.STRING },
          targetArea: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            enum: ['immediate_review', 'high', 'medium', 'low'],
          },
          recommendation: { type: Type.STRING },
          resourceCategories: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          supportingEvidence: { type: Type.STRING },
          uncertainty: { type: Type.STRING },
        },
        required: [
          'actionId',
          'targetArea',
          'priority',
          'recommendation',
          'resourceCategories',
          'supportingEvidence',
          'uncertainty',
        ],
      },
    },

    accessConcerns: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          concern: { type: Type.STRING },
          affectedRouteOrZone: { type: Type.STRING },
          verificationStatus: {
            type: Type.STRING,
            enum: ['UNVERIFIED_FIELD_CONFIRMATION_REQUIRED'],
          },
        },
        required: [
          'concern',
          'affectedRouteOrZone',
          'verificationStatus',
        ],
      },
    },

    humanVerificationChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },

    decisionSupportDisclaimer: { type: Type.STRING },
  },

  required: [
    'executiveSummary',
    'recommendedActions',
    'accessConcerns',
    'humanVerificationChecklist',
    'decisionSupportDisclaimer',
  ],
};

const VALID_PRIORITIES = [
  'immediate_review',
  'high',
  'medium',
  'low',
];

const VERIFICATION_STATUS =
  'UNVERIFIED_FIELD_CONFIRMATION_REQUIRED';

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
    .filter(
      (item) =>
        typeof item === 'string' &&
        item.trim().length > 0
    )
    .map((item) => item.trim())
    .slice(0, 10);
}

function getZoneDetails(agent3Output) {
  return safeArray(
    agent3Output?.impactClassification?.zones
  )
    .filter((zone) => zone && typeof zone === 'object')
    .map((zone) => ({
      id: zone.id ?? zone.areaId ?? zone.zoneId,
      name: zone.name ?? zone.areaName ?? zone.zoneName,
    }))
    .filter(
      (zone) =>
        typeof zone.id === 'string' &&
        zone.id.trim() &&
        typeof zone.name === 'string' &&
        zone.name.trim()
    );
}

function getRiskAreas(agent4Output, validZones) {
  const zoneMap = new Map(
    validZones.map((zone) => [zone.id, zone])
  );

  return safeArray(agent4Output?.prioritisedAreas)
    .filter(
      (area) =>
        area &&
        typeof area.areaId === 'string' &&
        zoneMap.has(area.areaId.trim())
    )
    .map((area) => {
      const zone = zoneMap.get(area.areaId.trim());

      return {
        areaId: zone.id,
        areaName: zone.name,
        priorityLevel: safeText(
          area.priorityLevel,
          'insufficient_data'
        ),
        priorityScore: Math.max(
          0,
          Math.min(100, Number(area.priorityScore) || 0)
        ),
        rationale: safeText(area.rationale),
        supportingEvidence: safeStringArray(
          area.supportingEvidence
        ),
        missingInformation: safeStringArray(
          area.missingInformation
        ),
      };
    });
}

function getActionPriority(riskLevel) {
  switch (riskLevel) {
    case 'critical':
      return 'immediate_review';

    case 'high':
      return 'high';

    case 'medium':
      return 'medium';

    case 'low':
      return 'low';

    default:
      return null;
  }
}

function getNearbyRoadNames(agent3Output) {
  return safeArray(agent3Output?.nearbyRoads)
    .filter((road) => road && typeof road === 'object')
    .map((road) =>
      safeText(
        road.name ?? road.roadName ?? road.ref,
        ''
      )
    )
    .filter(Boolean);
}

function buildCompactInput({
  agent1Output,
  agent2Output,
  agent3Output,
  agent4Output,
  validZones,
  riskAreas,
}) {
  return {
    imageIntelligence: {
      disasterType: safeText(
        agent1Output.disasterType,
        'indeterminate'
      ),

      overallSummary: safeText(
        agent1Output.overallSummary
      ),

      observedSeverity: safeText(
        agent1Output.observedSeverity,
        'unknown'
      ),

      confidence: agent1Output.confidence ?? 0,

      uncertainty: safeText(
        agent1Output.uncertainty
      ),

      blockedRoads: safeArray(
        agent1Output.blockedRoads
      ),

      affectedAreas: safeArray(
        agent1Output.floodedOrAffectedAreas
      ),

      infrastructureDamage: safeArray(
        agent1Output.visibleInfrastructureDamage
      ),
    },

    damageAssessment: {
      overallDamageLevel: safeText(
        agent2Output.overallDamageLevel,
        'unknown'
      ),

      assessmentSummary: safeText(
        agent2Output.assessmentSummary
      ),

      confidence: agent2Output.confidence ?? 0,

      secondaryHazardsObserved: safeArray(
        agent2Output.secondaryHazardsObserved
      ),

      infrastructureAssessments: safeArray(
        agent2Output.infrastructureAssessments
      ),

      verificationRequired:
        agent2Output.verificationRequired !== false,

      recommendedInspectionAreas: safeArray(
        agent2Output.recommendedInspectionAreas
      ),
    },

    geospatialIntelligence: {
      hasValidCoordinates:
        agent3Output.hasValidCoordinates === true,

      coordinates: agent3Output.coordinates ?? null,

      coordinateSource: safeText(
        agent3Output.coordinateSource,
        'UNAVAILABLE'
      ),

      nearbyFacilities: safeArray(
        agent3Output.nearbyFacilities
      ).slice(0, 5),

      nearbyRoads: safeArray(
        agent3Output.nearbyRoads
      ).slice(0, 10),

      nearbyWaterways: safeArray(
        agent3Output.nearbyWaterways
      ).slice(0, 5),

      nearbyBridges: safeArray(
        agent3Output.nearbyBridges
      ).slice(0, 5),

      impactClassification:
        agent3Output.impactClassification ?? null,

      environmentalContext:
        agent3Output.environmentalContext ?? null,
    },

    riskPrioritisation: {
      overallRiskLevel: safeText(
        agent4Output.overallRiskLevel,
        'insufficient_data'
      ),

      prioritisedAreas: riskAreas,

      keyMissingInformation: safeStringArray(
        agent4Output.keyMissingInformation
      ),

      confidence: agent4Output.confidence ?? 0,
    },

    validGeographicalZones: validZones,
  };
}

export async function runEmergencyResponseAgent({
  agent1Output,
  agent2Output,
  agent3Output,
  agent4Output,
}) {
  // Validate all previous agent outputs.
  if (
    !agent1Output ||
    !agent2Output ||
    !agent3Output ||
    !agent4Output
  ) {
    throw new Error(
      'Agent 5 requires outputs from Agents 1, 2, 3 and 4.'
    );
  }

  const validZones = getZoneDetails(agent3Output);

  const riskAreas = getRiskAreas(
    agent4Output,
    validZones
  );

  const compactInput = buildCompactInput({
    agent1Output,
    agent2Output,
    agent3Output,
    agent4Output,
    validZones,
    riskAreas,
  });

  const systemInstruction = `
You are Agent 5: Emergency Response Planning Agent
in DisasterAI.

Your responsibility is to prepare explainable,
evidence-based emergency response recommendations
using the outputs of Agents 1, 2, 3 and 4.

IMPORTANT RULES:

1. EVIDENCE FIRST
Every recommendation must be supported by supplied evidence.
Never invent damage, casualties, locations, facilities,
available resources or emergency-service activity.

2. PRIORITY ALIGNMENT
Use Agent 4's geographical priority rankings.
Do not independently change their priority levels.

3. LOCATION ACCURACY
Only recommend actions for geographical areas
included in the supplied prioritisedAreas list.
Use their exact area names.

4. RESOURCE CATEGORIES
Suggest relevant resource categories only when
supported by the evidence.

Examples:
- Structural Assessment Unit
- Aerial Reconnaissance Verification
- Medical Standby Assessment
- Debris Clearance Assessment
- Water-Level Monitoring
- Road Access Inspection

These are suggested categories, not confirmed available resources.

5. NO AUTOMATIC DISPATCH
Never claim that resources have been dispatched,
contacted, assigned or made available.

6. ACCESS CONCERNS
Never claim a road or route is safe.
Mark access concerns as
UNVERIFIED_FIELD_CONFIRMATION_REQUIRED.

Only mention roads and routes present in the supplied data.

7. UNCERTAINTY
Clearly identify missing information.
Do not turn potential exposure into confirmed damage.

8. PEOPLE
Never infer casualties, injuries, fatalities or trapped people.

9. HUMAN REVIEW
All recommendations require human verification.
Do not independently trigger real-world emergency action.

10. NO INVENTED AREAS
If no valid priority areas exist, return an empty
recommendedActions list.

Return only structured JSON matching the schema.
`;

  const prompt = `
Prepare an evidence-based emergency response plan.

INPUT DATA:
${JSON.stringify(compactInput, null, 2)}

TASKS:

1. Summarise the current disaster assessment.
2. Generate appropriate recommendations for the
   areas ranked by Agent 4.
3. Follow Agent 4's priority levels.
4. Explain the evidence behind each recommendation.
5. Suggest relevant resource categories.
6. Identify road-access concerns requiring verification.
7. Prepare a human verification checklist.

IMPORTANT:

- Use exact area names from prioritisedAreas.
- Do not create new geographical areas.
- Do not recommend actions for areas absent from that list.
- Do not claim resources are available or dispatched.
- Do not claim routes are safe.
- If there are no valid priority areas, return no recommended actions.
- Keep recommendations appropriate to the evidence.
- All recommendations must remain pending human review.

Return only the requested structured result.
`;

  const { data, model } = await generateStructuredAnalysis({
    agentName: 'Agent 5: Emergency Response Planning Agent',
    systemInstruction,
    prompt,
    schema: emergencyResponseSchema,
  });

  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data)
  ) {
    throw new Error(
      'Agent 5 returned an invalid emergency response.'
    );
  }

  // Only accept recommendations for actual Agent 4 priority areas.
  const riskAreaMap = new Map(
    riskAreas.map((area) => [
      area.areaName.toLowerCase(),
      area,
    ])
  );

  const recommendedActions = safeArray(data.recommendedActions)
    .filter(
      (action) =>
        action &&
        typeof action === 'object' &&
        typeof action.targetArea === 'string' &&
        riskAreaMap.has(action.targetArea.trim().toLowerCase())
    )
    .map((action, index) => {
      const area = riskAreaMap.get(
        action.targetArea.trim().toLowerCase()
      );

      return {
        actionId: `ACTION-${index + 1}`,

        targetArea: area.areaName,

        priority:
          getActionPriority(area.priorityLevel) || 'low',

        recommendation: safeText(
          action.recommendation
        ),

        resourceCategories: safeStringArray(
          action.resourceCategories
        ),

        supportingEvidence: safeText(
          action.supportingEvidence
        ),

        uncertainty: safeText(
          action.uncertainty
        ),
      };
    })
    .filter(
      (action) =>
        action.recommendation !== 'Not available'
    );

  // Validate access concerns against known roads and zones.
  const allowedAccessTargets = new Set([
    ...validZones.map((zone) =>
      zone.name.toLowerCase()
    ),
    ...getNearbyRoadNames(agent3Output).map((name) =>
      name.toLowerCase()
    ),
  ]);

  const accessConcerns = safeArray(data.accessConcerns)
    .filter(
      (item) =>
        item &&
        typeof item.affectedRouteOrZone === 'string' &&
        allowedAccessTargets.has(
          item.affectedRouteOrZone.trim().toLowerCase()
        )
    )
    .map((item) => ({
      concern: safeText(item.concern),
      affectedRouteOrZone:
        item.affectedRouteOrZone.trim(),
      verificationStatus: VERIFICATION_STATUS,
    }));

  return {
    executiveSummary: safeText(
      data.executiveSummary
    ),

    recommendedActions,

    accessConcerns,

    humanVerificationChecklist: safeStringArray(
      data.humanVerificationChecklist
    ),

    decisionSupportDisclaimer:
      'DisasterAI provides AI-generated decision support only. All findings and recommendations require verification by qualified personnel. This system does not dispatch emergency resources or replace official emergency services.',

    humanVerificationRequired: true,

    verificationStatus: 'PENDING_HUMAN_REVIEW',

    modelUsed: model,
  };
}
