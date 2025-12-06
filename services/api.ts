import { GoogleGenAI as Client, Type as Schema, Modality, HarmCategory as SafetyCategory, HarmBlockThreshold as SafetyThreshold } from "@google/genai";
import { DictionaryEntry, PartOfSpeech } from "../types";

/**
 * Service Layer Configuration
 * ---------------------------
 * Centralized configuration for backend model inference and voice synthesis.
 * Uses Google Cloud GenAI SDK for NLP tasks.
 */
const CONFIG = {
  apiKey: process.env.API_KEY || '',
  models: {
    // Primary NLP model for semantic analysis and translation
    nlp: "gemini-2.5-flash", 
    // Specialized model for high-fidelity speech synthesis
    audio: "gemini-2.5-flash-preview-tts" 
  },
  voice: {
    // Voice profile selection. 
    // Available profiles: 'Puck' (Male), 'Charon' (Male), 'Kore' (Female), 'Fenrir' (Male), 'Zephyr' (Female)
    name: 'Kore', 
    sampleRate: 24000
  }
};

// Initialize the GenAI client singleton
const client = new Client({ apiKey: CONFIG.apiKey });

// Global AudioContext singleton to prevent memory leaks during hot-reloads
let _audioCtx: AudioContext | null = null;

/**
 * Returns the active AudioContext, resuming it if suspended by browser policy.
 */
function getContext(): AudioContext {
  if (!_audioCtx) {
    _audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: CONFIG.voice.sampleRate });
  }
  if (_audioCtx.state === 'suspended') {
    _audioCtx.resume();
  }
  return _audioCtx;
}

/**
 * Decodes Base64 PCM audio data into an AudioBuffer.
 * Handles the 16-bit to Float32 conversion required by the Web Audio API.
 * 
 * @param raw - Base64 encoded PCM string
 * @param ctx - Active AudioContext
 * @param rate - Sample rate matching the source generation
 */
async function processAudioData(
  raw: string,
  ctx: AudioContext,
  rate: number
): Promise<AudioBuffer> {
  const binary = atob(raw);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  // Convert 16-bit PCM to Float32
  const data16 = new Int16Array(bytes.buffer);
  const floats = new Float32Array(data16.length);
  for (let i = 0; i < data16.length; i++) {
    floats[i] = data16[i] / 32768.0;
  }

  const buffer = ctx.createBuffer(1, floats.length, rate);
  buffer.copyToChannel(floats, 0);
  return buffer;
}

/**
 * Generates and plays audio pronunciation for the given text.
 * Uses the specialized TTS model for natural Swedish intonation.
 * 
 * @param text - The Swedish text to pronounce
 */
export const playPronunciation = async (text: string): Promise<void> => {
  if (!text || !text.trim()) return;
  
  try {
    const res = await client.models.generateContent({
      model: CONFIG.models.audio,
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: CONFIG.voice.name },
          },
        },
        safetySettings: [
          { category: SafetyCategory.HARM_CATEGORY_HATE_SPEECH, threshold: SafetyThreshold.BLOCK_NONE },
          { category: SafetyCategory.HARM_CATEGORY_HARASSMENT, threshold: SafetyThreshold.BLOCK_NONE },
          { category: SafetyCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: SafetyThreshold.BLOCK_NONE },
          { category: SafetyCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: SafetyThreshold.BLOCK_NONE },
        ]
      },
    });

    const result = res.candidates?.[0];
    
    if (!result) throw new Error("Service returned no candidates");

    // Extract audio inline data
    let audioData: string | undefined;
    const parts = result.content?.parts;
    
    if (parts) {
      for (const p of parts) {
        if (p.inlineData?.data) {
          audioData = p.inlineData.data;
          break;
        }
      }
    }
    
    if (!audioData) {
      throw new Error(`Audio generation failed. Reason: ${result.finishReason}`);
    }

    const ctx = getContext();
    const buffer = await processAudioData(audioData, ctx, CONFIG.voice.sampleRate);
    
    // Create source node for playback
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start();

  } catch (err) {
    console.error("Audio Service Error:", err);
    throw err;
  }
};

/**
 * Semantic Analysis Service
 * -------------------------
 * Analyzes the input term to determine if it is a word or a full sentence.
 * Returns structured JSON data compliant with the DictionaryEntry interface.
 * 
 * @param term - User input (Swedish word, sentence, or Chinese translation request)
 */
export const lookupWord = async (term: string): Promise<DictionaryEntry> => {
  const req = `Analyze the term: "${term}".
  
  DECISION LOGIC:
  1. **SENTENCE MODE**: If "${term}" is a full sentence or a complex phrase (in Chinese, English, or Swedish), act as a Translator.
     - If input is Chinese/English -> Translate to Swedish.
     - If input is Swedish -> Translate to Chinese.
     - Set 'type' to 'sentence'.
     - Set 'word' to the Swedish sentence.
     - Set 'translation' to the Chinese translation.
     - Provide 'sentenceAnalysis' with grammar explanation and word breakdown.
  
  2. **WORD MODE**: If "${term}" is a single word or a common idiom/short compound, act as a Dictionary.
     - Translate/Identify the Swedish word.
     - Set 'type' to 'word'.
     - Set 'word' to the Swedish word.
     - Provide forms (verb/noun/adj) and examples.

  COMMON RULES:
  - The output must be in JSON.
  - Translate meaning/definitions to Chinese (Simplified).
  `;

  const res = await client.models.generateContent({
    model: CONFIG.models.nlp,
    contents: req,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Schema.OBJECT,
        properties: {
          type: { type: Schema.STRING, enum: ["word", "sentence"] },
          word: { type: Schema.STRING, description: "The Swedish word or sentence" },
          pronunciationIPA: { type: Schema.STRING, description: "IPA (optional for sentences)" },
          translation: { type: Schema.STRING, description: "Chinese translation" },
          definition: { type: Schema.STRING, description: "Short definition or 'Sentence Translation'" },
          partOfSpeech: { 
            type: Schema.STRING, 
            enum: ["noun", "verb", "adjective", "other", "sentence"] 
          },
          gender: { type: Schema.STRING, enum: ["en", "ett"], nullable: true },
          
          // Word Mode Fields
          verbForms: {
            type: Schema.OBJECT,
            nullable: true,
            properties: {
              imperative: { type: Schema.STRING },
              infinitive: { type: Schema.STRING },
              present: { type: Schema.STRING },
              past: { type: Schema.STRING },
              supine: { type: Schema.STRING },
            },
          },
          nounForms: {
            type: Schema.OBJECT,
            nullable: true,
            properties: {
              indefiniteSingular: { type: Schema.STRING },
              definiteSingular: { type: Schema.STRING },
              indefinitePlural: { type: Schema.STRING },
              definitePlural: { type: Schema.STRING },
            },
          },
          adjectiveForms: {
            type: Schema.OBJECT,
            nullable: true,
            properties: {
              common: { type: Schema.STRING },
              neuter: { type: Schema.STRING },
              plural: { type: Schema.STRING },
            },
          },
          examples: {
            type: Schema.ARRAY,
            items: {
              type: Schema.OBJECT,
              properties: {
                swedish: { type: Schema.STRING },
                translation: { type: Schema.STRING },
              }
            }
          },
          usageNotes: { type: Schema.STRING, nullable: true },
          
          // Sentence Mode Fields
          sentenceAnalysis: {
             type: Schema.OBJECT,
             nullable: true,
             properties: {
                originalInput: { type: Schema.STRING },
                grammarExplanation: { type: Schema.STRING, description: "Explain the grammar of the Swedish sentence in Chinese" },
                wordBreakdown: {
                   type: Schema.ARRAY,
                   items: {
                      type: Schema.OBJECT,
                      properties: {
                         word: { type: Schema.STRING },
                         translation: { type: Schema.STRING }
                      }
                   }
                }
             },
             required: ["originalInput", "grammarExplanation", "wordBreakdown"]
          }
        },
        required: ["type", "word", "translation", "partOfSpeech", "examples", "definition"]
      }
    }
  });

  const raw = res.text;
  if (!raw) throw new Error("Empty response from service");
  
  return JSON.parse(raw) as DictionaryEntry;
};