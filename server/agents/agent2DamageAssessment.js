
import { Type, generateStructuredAnalysis } from '../services/geminiService.js';

// Agent 2 evaluates infrastructure damage using Agent 1's
// preliminary visual observations.

const damageAssessmentSchema = {
  type: Type.OBJECT,
  properties: {
    overallDamageLevel: {
      type: Type.STRING,
      enum: ['low', 'moderate', 'high', 'unknown'],
      description: 'Overall visually supported infrastructure damage level.',
    },

    assessmentSummary: {
      type: Type.STRING,
      description: 'Concise explanation of the overall damage assessment.',
    },

    confidence: {
      type: Type.NUMBER,
      description: 'Confidence score between 0.0 and 1.0.',
    },

    uncertainty: {
      type: Type.STRING,
      description: 'Explain missing evidence, visibility limitations, and uncertainties.',
    },

    infrastructureAssessments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          assetName: {
            type: Type.STRING,
          },
          assetType: {
            type: Type.STRING,
            enum: ['building', 'road', 'bridge', 'utility', 'waterway', 'other'],
          },
          damageLevel: {
            type: Type.STRING,
            enum: ['low', 'moderate', 'high', 'unknown'],
          },
          evidence: {
            type: Type.STRING,
            description: 'Specific visual evidence supplied by Agent 1.',
          },
          limitations: {
            type: Type.STRING,
            description: 'What cannot be confirmed from the available observations.',
          },
        },
        required: [
          'assetName',
          'assetType',
          'damageLevel',
          'evidence',
          'limitations',
        ],
      },
    },

    secondaryHazardsObserved: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: 'Only secondary hazards explicitly supported by Agent 1 observations.',
    },

    verificationRequired: {
      type: Type.BOOLEAN,
      description: 'Whether human verification is needed before relying on this assessment.',
    },

    recommendedInspectionAreas: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: 'Areas requiring further assessment because of visible uncertainty.',
    },
  },

  required: [
    'overallDamageLevel',
    'assessmentSummary',
    'confidence',
    'uncertainty',
    'infrastructureAssessments',
    'secondaryHazardsObserved',
    'verificationRequired',
    'recommendedInspectionAreas',
  ],
};

// Keep confidence values within the expected range.
function sanitizeConfidence(value) {
  const confidence = Number(value);

  if (!Number.isFinite(confidence)) {
    return 0;
  }

  return Math.max(0, Math.min(1, confidence));
}

// Safely prepare Agent 1 output for Agent 2.
function buildCompactContext(agent1Output) {
  if (!agent1Output || typeof agent1Output !== 'object') {
    throw new Error(
      'Agent 2 cannot run because Agent 1 output is missing or invalid.'
    );
  }

  return {
    disasterType: agent1Output.disasterType || 'indeterminate',

    overallSummary: agent1Output.overallSummary || 'No visual summary available.',

    observedSeverity: agent1Output.observedSeverity || 'unknown',

    confidence: sanitizeConfidence(agent1Output.confidence),

    uncertainty: agent1Output.uncertainty || 'No uncertainty information provided.',

    buildings: agent1Output.buildings || {
      observedCountEstimate: 0,
      summary: 'No building observations available.',
      evidence: 'Not provided by Agent 1.',
    },

    vehicles: agent1Output.vehicles || {
      observedCountEstimate: 0,
      summary: 'No vehicle observations available.',
      evidence: 'Not provided by Agent 1.',
    },

    floodedOrAffectedAreas: Array.isArray(agent1Output.floodedOrAffectedAreas)
      ? agent1Output.floodedOrAffectedAreas
      : [],

    visibleInfrastructureDamage: Array.isArray(
      agent1Output.visibleInfrastructureDamage
    )
      ? agent1Output.visibleInfrastructureDamage
      : [],

    blockedRoads: Array.isArray(agent1Output.blockedRoads)
      ? agent1Output.blockedRoads
      : [],

    visibleObjects: Array.isArray(agent1Output.visibleObjects)
      ? agent1Output.visibleObjects.map((object) => ({
          objectClass: object.objectClass || 'unknown',
          category: object.category || 'other',
          countEstimate: Number.isFinite(Number(object.countEstimate))
            ? Number(object.countEstimate)
            : 0,
          confidence: sanitizeConfidence(object.confidence),
          evidence: object.evidence || 'No evidence provided.',
        }))
      : [],
  };
}

export async function runDamageAssessmentAgent({ agent1Output }) {
  const systemInstruction = `
You are Agent 2: Damage Assessment Agent in DisasterAI,
an AI-powered disaster assessment and emergency decision-support platform.

YOUR RESPONSIBILITY:
Evaluate visible infrastructure damage using the structured visual
observations generated by Agent 1.

ASSESSMENT RULES:

1. EVIDENCE-BASED ASSESSMENT
Only use observations and evidence supplied by Agent 1.
Never invent damage, buildings, roads, casualties, or infrastructure.

2. PRELIMINARY EVIDENCE
Agent 1's output is preliminary AI-generated evidence, not independently
verified ground truth. Do not treat its observations as confirmed facts.

3. DAMAGE CLASSIFICATION
Classify damage using only:
- low
- moderate
- high
- unknown

4. LOW
Use only when observations support limited visible damage.

5. MODERATE
Use when evidence indicates noticeable damage, but the extent is uncertain
or appears limited.

6. HIGH
Use only when strong visual evidence supports substantial visible damage.
Do not infer structural instability from appearance alone.

7. UNKNOWN
Use when the available evidence is insufficient, unclear, or obstructed.

8. INFRASTRUCTURE SAFETY
Do not claim that a building is structurally safe or unsafe based only on
an image. Do not infer hidden interior damage or engineering integrity.

9. SECONDARY HAZARDS
Include only hazards supported by Agent 1's observations.
Do not invent gas leaks, electrical faults, chemical spills, or casualties.

10. CONFIDENCE
Return a number between 0.0 and 1.0.
Lower confidence when image quality, visibility, or evidence is limited.

11. HUMAN VERIFICATION
Set verificationRequired to true whenever the assessment needs
professional inspection or the evidence is insufficient for a reliable
decision.

12. INSPECTION AREAS
List only assets or areas that Agent 1 actually observed and that need
additional assessment.

13. UNCERTAINTY
Clearly explain what the image observations cannot establish.

Return only structured data matching the requested JSON schema.
`;

  // Prepare compact input to reduce unnecessary token usage.
  const compactContext = buildCompactContext(agent1Output);

  const prompt = `
Perform a conservative infrastructure damage assessment.

Use the following preliminary observations from Agent 1:

${JSON.stringify(compactContext, null, 2)}

Evaluate:
1. Overall visible damage level.
2. Individual infrastructure damage assessments.
3. Evidence supporting each classification.
4. Secondary hazards explicitly observed.
5. Areas requiring further inspection.
6. Whether human verification is necessary.

Important:
Do not convert uncertain observations into confirmed damage.
If there is insufficient evidence, classify the damage as "unknown".
`;

  const { data, model } = await generateStructuredAnalysis({
    agentName: 'Agent 2: Damage Assessment Agent',
    systemInstruction,
    prompt,
    schema: damageAssessmentSchema,
  });

  // Validate the model response before passing it to Agent 3.
  const validDamageLevels = ['low', 'moderate', 'high', 'unknown'];

  const overallDamageLevel = validDamageLevels.includes(
    data.overallDamageLevel
  )
    ? data.overallDamageLevel
    : 'unknown';

  const infrastructureAssessments = Array.isArray(
    data.infrastructureAssessments
  )
    ? data.infrastructureAssessments.map((asset) => ({
        ...asset,
        damageLevel: validDamageLevels.includes(asset.damageLevel)
          ? asset.damageLevel
          : 'unknown',
      }))
    : [];

  return {
    ...data,

    overallDamageLevel,

    confidence: sanitizeConfidence(data.confidence),

    infrastructureAssessments,

    secondaryHazardsObserved: Array.isArray(data.secondaryHazardsObserved)
      ? data.secondaryHazardsObserved
      : [],

    recommendedInspectionAreas: Array.isArray(data.recommendedInspectionAreas)
      ? data.recommendedInspectionAreas
      : [],

    verificationRequired: data.verificationRequired !== false,

    modelUsed: model,
  };
}
