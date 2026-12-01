import { Type, generateStructuredAnalysis } from '../services/geminiService.js';

const imageIntelligenceSchema = {
  type: Type.OBJECT,
  properties: {
    disasterType: {
      type: Type.STRING,
      description:
        'Identifiable disaster type such as flood, earthquake, landslide, wildfire, storm, structural_collapse, or indeterminate if unclear.',
    },
    overallSummary: {
      type: Type.STRING,
      description: 'Concise factual summary of what is visually observable in the image.',
    },
    observedSeverity: {
      type: Type.STRING,
      enum: ['low', 'moderate', 'high', 'unknown'],
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Overall confidence score from 0.0 to 1.0.',
    },
    uncertainty: {
      type: Type.STRING,
      description: 'Explicit explanation of visual limitations, occlusions, resolution limits, or ambiguities.',
    },
    visibleObjects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objectClass: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['building', 'vehicle', 'person', 'infrastructure', 'water_flood', 'debris', 'road', 'other'],
          },
          countEstimate: { type: Type.INTEGER },
          boundingBox: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'Normalized [ymin, xmin, ymax, xmax] integers from 0 to 1000 for representative object.',
          },
          confidence: { type: Type.NUMBER },
          evidence: { type: Type.STRING },
        },
        required: ['objectClass', 'category', 'countEstimate', 'confidence', 'evidence'],
      },
    },
    buildings: {
      type: Type.OBJECT,
      properties: {
        observedCountEstimate: { type: Type.INTEGER },
        summary: { type: Type.STRING },
        evidence: { type: Type.STRING },
      },
      required: ['observedCountEstimate', 'summary', 'evidence'],
    },
    vehicles: {
      type: Type.OBJECT,
      properties: {
        observedCountEstimate: { type: Type.INTEGER },
        summary: { type: Type.STRING },
        evidence: { type: Type.STRING },
      },
      required: ['observedCountEstimate', 'summary', 'evidence'],
    },
    people: {
      type: Type.OBJECT,
      properties: {
        distinguishableCountEstimate: { type: Type.INTEGER },
        summary: { type: Type.STRING },
        uncertaintyNote: { type: Type.STRING },
        evidence: { type: Type.STRING },
      },
      required: ['distinguishableCountEstimate', 'summary', 'uncertaintyNote', 'evidence'],
    },
    floodedOrAffectedAreas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          areaLabel: { type: Type.STRING },
          description: { type: Type.STRING },
          evidence: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ['areaLabel', 'description', 'evidence', 'confidence'],
      },
    },
    visibleInfrastructureDamage: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          structureType: { type: Type.STRING },
          observation: { type: Type.STRING },
          evidence: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ['structureType', 'observation', 'evidence', 'confidence'],
      },
    },
    blockedRoads: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          roadSegmentLabel: { type: Type.STRING },
          obstructionReason: { type: Type.STRING },
          evidence: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ['roadSegmentLabel', 'obstructionReason', 'evidence', 'confidence'],
      },
    },
  },
  required: [
    'disasterType',
    'overallSummary',
    'observedSeverity',
    'confidence',
    'uncertainty',
    'visibleObjects',
    'buildings',
    'vehicles',
    'people',
    'floodedOrAffectedAreas',
    'visibleInfrastructureDamage',
    'blockedRoads',
  ],
};

function sanitizeBoundingBox(bbox) {
  if (!Array.isArray(bbox) || bbox.length !== 4) return null;
  const nums = bbox.map((v) => Math.round(Number(v)));
  if (nums.some((n) => !Number.isFinite(n))) return null;
  const clamp = (n) => Math.max(0, Math.min(1000, n));
  const [ymin, xmin, ymax, xmax] = nums.map(clamp);
  if (ymax <= ymin || xmax <= xmin) return null;
  return [ymin, xmin, ymax, xmax];
}

export async function runImageIntelligenceAgent({ imagePart, filename, contextNote }) {
  const systemInstruction = `You are Agent 1 (Image Intelligence Agent) in DisasterAI, an emergency decision-support platform.
Strictly report only what is visually observable in the provided image.
Rules:
1. Do NOT invent geographic coordinates, addresses, or unseen casualties.
2. Do NOT claim people are trapped or injured based only on ambiguous visual evidence. Only note clearly distinguishable people and observable surroundings.
3. Provide concrete visual evidence and explicit uncertainty for every observation.
4. For boundingBox, provide normalized integers [ymin, xmin, ymax, xmax] in range 0..1000 for localized objects when discernible.`;

  const prompt = `Analyze this uploaded disaster/aerial/ground image (${filename || 'uploaded-image'}).
${contextNote ? `Operator note: ${contextNote}` : ''}
Extract structured visual intelligence: disaster type (if identifiable), visible objects with normalized bounding boxes, buildings, vehicles, distinguishable people, flooded or affected areas, visible infrastructure damage, blocked roads (if visible), observed severity, confidence, and uncertainty.`;

  const { data, model } = await generateStructuredAnalysis({
    agentName: 'Agent 1: Image Intelligence Agent',
    systemInstruction,
    prompt,
    schema: imageIntelligenceSchema,
    imagePart,
  });

  const sanitizedObjects = Array.isArray(data.visibleObjects)
    ? data.visibleObjects.map((obj) => ({
        ...obj,
        boundingBox: sanitizeBoundingBox(obj.boundingBox),
      }))
    : [];

  return {
    ...data,
    visibleObjects: sanitizedObjects,
    modelUsed: model,
  };
}
