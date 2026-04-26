import Fuse from "fuse.js";

const SYMPTOM_KEYWORDS: Record<string, string[]> = {
  Fever: ["fever", "high temperature", "hot", "burning up", "feverish", "temperature", "temp"],
  Chills: ["chills", "shivering", "cold sweats", "shivers"],
  Fatigue: ["tired", "exhausted", "fatigue", "no energy", "drained", "weakness", "weak", "lethargic"],
  Headache: ["headache", "head pain", "head ache", "migraine"],
  "Sore Throat": ["sore throat", "throat pain", "scratchy throat", "throat hurts"],
  Cough: ["cough", "coughing"],
  "Runny Nose": ["runny nose", "running nose", "stuffy nose", "nasal congestion", "blocked nose"],
  Sneezing: ["sneeze", "sneezing"],
  "Shortness of Breath": [
    "short of breath",
    "shortness of breath",
    "hard to breathe",
    "breathing difficulty",
    "cant breathe",
    "can't breathe",
    "out of breath",
  ],
  "Chest Pain": ["chest pain", "chest hurt", "pain in chest", "chest tight", "tightness in chest"],
  Nausea: ["nausea", "nauseous", "feel sick", "queasy"],
  Vomiting: ["vomit", "vomiting", "throwing up", "threw up"],
  Diarrhea: ["diarrhea", "diarrhoea", "loose stools", "watery stool"],
  "Abdominal Pain": [
    "stomach pain",
    "stomach ache",
    "stomachache",
    "belly pain",
    "abdominal pain",
    "tummy ache",
    "tummy pain",
    "stomach hurts",
  ],
  "Muscle Aches": ["muscle ache", "muscle pain", "body ache", "body pain", "sore muscles", "muscle soreness"],
  "Joint Pain": ["joint pain", "joints hurt", "joint ache", "achy joints"],
  "Back Pain": ["back pain", "back ache", "backache", "lower back"],
  Dizziness: ["dizzy", "dizziness", "lightheaded", "vertigo", "spinning"],
  "Blurred Vision": ["blurred vision", "blurry vision", "vision blurry"],
  "Sensitivity to Light": ["light sensitivity", "sensitive to light", "photophobia"],
  Rash: ["rash", "skin rash", "red spots", "hives"],
  Itching: ["itch", "itching", "itchy"],
  "Loss of Appetite": ["no appetite", "loss of appetite", "not hungry", "cant eat", "can't eat"],
  "Weight Loss": ["weight loss", "losing weight"],
  "Excessive Thirst": ["very thirsty", "always thirsty", "excessive thirst"],
  "Frequent Urination": ["frequent urination", "peeing a lot", "urinating often"],
  "Burning Urination": ["burning urination", "burning when peeing", "painful urination"],
  "Difficulty Sleeping": ["cant sleep", "can't sleep", "insomnia", "trouble sleeping", "difficulty sleeping"],
  Anxiety: ["anxiety", "anxious", "worried", "panic"],
  "Persistent Sadness": ["sad", "depressed", "depression", "low mood"],
  "Red Eyes": ["red eye", "red eyes", "bloodshot"],
  "Eye Pain": ["eye pain", "eye hurts", "painful eyes"],
  "Watery Eyes": ["watery eyes", "tearing", "eyes watering"],
  Sweating: ["sweating", "excessive sweating", "night sweats"],
  Swelling: ["swelling", "swollen"],
  "Pale Skin": ["pale", "pallor", "pale skin"],
  Bloating: ["bloating", "bloated"],
};

interface KeywordEntry {
  symptom: string;
  keyword: string;
}

const KEYWORD_INDEX: KeywordEntry[] = Object.entries(SYMPTOM_KEYWORDS).flatMap(
  ([symptom, keywords]) => keywords.map((keyword) => ({ symptom, keyword })),
);

// Single-word index for fuzzy matching of misspelled standalone tokens
// (e.g. "fevr" → "fever", "hedache" → "headache").
const SINGLE_WORD_INDEX: KeywordEntry[] = KEYWORD_INDEX.filter(
  (e) => !e.keyword.includes(" "),
);

const fuseSingleWord = new Fuse(SINGLE_WORD_INDEX, {
  keys: ["keyword"],
  threshold: 0.45,
  distance: 100,
  minMatchCharLength: 4,
  ignoreLocation: true,
  includeScore: true,
});

const STOP_WORDS = new Set([
  "the","a","an","and","or","but","i","my","me","you","of","in","on","at","is",
  "am","are","was","were","be","been","being","have","has","had","do","does",
  "did","for","with","without","to","from","this","that","it","its","really",
  "very","so","just","still","feel","feeling","felt","get","got","getting","ive",
  "i've","im","i'm","yes","no","also","like","some","there","here","over","then",
  "now","today","yesterday","since","ago","week","day","days","weeks","hours",
  "hour",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !STOP_WORDS.has(t));
}

/**
 * Extracts known symptoms from free-text patient input. Order of operations:
 *   1. Direct substring match against the multi-word keyword index (highest precision)
 *   2. Fuzzy match (Levenshtein-based via Fuse) on each single word for spelling tolerance
 */
export function parseSymptoms(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();

  // Pass 1 — exact substring match (catches multi-word phrases reliably)
  for (const { symptom, keyword } of KEYWORD_INDEX) {
    if (lower.includes(keyword)) found.add(symptom);
  }

  // Pass 2 — fuzzy single-word match for misspellings
  const tokens = tokenize(text);
  for (const token of tokens) {
    if (token.length < 4) continue;
    const results = fuseSingleWord.search(token, { limit: 1 });
    if (results.length > 0 && (results[0].score ?? 1) <= 0.45) {
      found.add(results[0].item.symptom);
    }
  }

  return Array.from(found);
}

export function extractDuration(text: string): string | null {
  const lower = text.toLowerCase();
  const patterns = [
    { regex: /(\d+)\s*(day|days)/, format: (m: RegExpMatchArray) => `${m[1]} day${m[1] === "1" ? "" : "s"}` },
    { regex: /(\d+)\s*(week|weeks)/, format: (m: RegExpMatchArray) => `${m[1]} week${m[1] === "1" ? "" : "s"}` },
    { regex: /(\d+)\s*(hour|hours)/, format: (m: RegExpMatchArray) => `${m[1]} hour${m[1] === "1" ? "" : "s"}` },
    { regex: /(today|since this morning|since morning)/, format: () => "Today" },
    { regex: /(yesterday|since yesterday)/, format: () => "Since yesterday" },
    { regex: /(a few days|couple days|couple of days|several days)/, format: () => "A few days" },
    { regex: /(a week|past week|last week)/, format: () => "About a week" },
  ];
  for (const { regex, format } of patterns) {
    const match = lower.match(regex);
    if (match) return format(match);
  }
  return null;
}

export function extractSeverity(text: string): "mild" | "moderate" | "severe" | null {
  const lower = text.toLowerCase();
  if (/(severe|terrible|unbearable|intense|extreme|very bad|really bad|worst)/.test(lower)) return "severe";
  if (/(moderate|quite|fairly|noticeable|bothering me|painful)/.test(lower)) return "moderate";
  if (/(mild|slight|little|minor|small|a bit)/.test(lower)) return "mild";
  return null;
}
