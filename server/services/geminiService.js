import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../utils/validation.js';

export { Type };

const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 35000;
const MAX_TRANSIENT_RETRIES = 1;

export function getGeminiConfigStatus() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const configured = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  return {
    configured,
    model: process.env.GEMINI_MODEL?.trim() || 'GEMINI_MODEL=gemini-3.8-flash',
  };
}

function getClient() {
  const { configured, model } = getGeminiConfigStatus();
  if (!configured) {
    throw new AppError(
      'GEMINI_API_KEY is not configured on the backend server. Add a valid key to server/.env and restart the server.',
      503,
      'GEMINI_API_KEY_MISSING'
    );
  }
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  return { ai, model };
}

function parseJsonResponse(rawText, agentName) {
  if (!rawText || typeof rawText !== 'string') {
    throw new AppError(
      `${agentName} received an empty response from Gemini.`,
      502,
      'GEMINI_EMPTY_RESPONSE'
    );
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new AppError(
      `${agentName} returned malformed JSON from Gemini.`,
      502,
      'GEMINI_INVALID_JSON'
    );
  }
}

function isTransientError(error) {
  const status = error?.status || error?.statusCode;
  if (status === 429 || status === 503 || status === 504) return true;
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('rate limit') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

async function withTimeout(promise, ms, agentName) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AppError(
          `${agentName} timed out after ${Math.round(ms / 1000)}s waiting for Gemini response.`,
          504,
          'GEMINI_TIMEOUT'
        )
      );
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateStructuredAnalysis({
  agentName,
  systemInstruction,
  prompt,
  schema,
  imagePart = null,
}) {
  const { ai, model } = getClient();

  const parts = [];
  if (imagePart?.base64 && imagePart?.mimeType) {
    parts.push({
      inlineData: {
        data: imagePart.base64,
        mimeType: imagePart.mimeType,
      },
    });
  }
  parts.push({ text: prompt });

  let lastError = null;

  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: schema,
            temperature: 0.15,
          },
        }),
        GEMINI_TIMEOUT_MS,
        agentName
      );

      const parsed = parseJsonResponse(response.text, agentName);
      return {
        data: parsed,
        model,
      };
    } catch (error) {
      lastError = error;
      if (attempt < MAX_TRANSIENT_RETRIES && isTransientError(error)) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  if (lastError instanceof AppError) {
    throw lastError;
  }

  const status = lastError?.status || lastError?.statusCode || 502;
  const safeMessage =
    typeof lastError?.message === 'string'
      ? lastError.message.slice(0, 240)
      : 'Gemini API request failed.';

  throw new AppError(
    `${agentName} failed during Gemini inference: ${safeMessage}`,
    status >= 400 && status < 600 ? status : 502,
    'GEMINI_API_ERROR'
  );
}
