export enum PartOfSpeech {
  NOUN = 'noun',
  VERB = 'verb',
  ADJECTIVE = 'adjective',
  OTHER = 'other',
  SENTENCE = 'sentence'
}

export interface VerbForms {
  imperative: string; // Start/Imperativ
  infinitive: string; // Att...
  present: string;    // Nu
  past: string;       // Igår
  supine: string;     // Har...
}

export interface NounForms {
  indefiniteSingular: string; // en bil
  definiteSingular: string;   // bilen
  indefinitePlural: string;   // bilar
  definitePlural: string;     // bilarna
}

export interface AdjectiveForms {
  common: string; // en röd bil (base form)
  neuter: string; // ett rött hus (t-form)
  plural: string; // röda bilar (a-form)
}

export interface ExampleSentence {
  swedish: string;
  translation: string;
}

export interface SentenceAnalysis {
  originalInput: string;
  grammarExplanation: string; // Detailed grammar notes for the sentence
  wordBreakdown: { word: string; translation: string }[]; // Word-by-word analysis
}

export interface DictionaryEntry {
  type: 'word' | 'sentence'; // Discriminator
  word: string; // The word OR the Swedish sentence
  pronunciationIPA?: string;
  translation: string;
  partOfSpeech: PartOfSpeech;
  gender?: string; // "en" or "ett" (for nouns)
  verbForms?: VerbForms;
  nounForms?: NounForms;
  adjectiveForms?: AdjectiveForms;
  examples: ExampleSentence[];
  definition: string;
  usageNotes?: string; // New: Usage nuances/tips
  sentenceAnalysis?: SentenceAnalysis; // Only for sentences
}