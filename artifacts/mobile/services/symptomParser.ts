const SYMPTOM_KEYWORDS: Record<string, string[]> = {
  Fever: ["fever", "high temperature", "hot", "burning up", "feverish", "temperature"],
  Chills: ["chills", "shivering", "cold sweats", "shivers"],
  Fatigue: ["tired", "exhausted", "fatigue", "no energy", "drained", "weakness", "weak", "lethargic"],
  Headache: ["headache", "head pain", "head ache", "migraine"],
  "Sore Throat": ["sore throat", "throat pain", "scratchy throat", "throat hurts"],
  Cough: ["cough", "coughing"],
  "Runny Nose": ["runny nose", "running nose", "stuffy nose", "nasal", "congestion"],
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
  "Chest Pain": ["chest pain", "chest hurt", "pain in chest", "chest tight"],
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

export function parseSymptoms(text: string): string[] {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const [symptom, keywords] of Object.entries(SYMPTOM_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        found.add(symptom);
        break;
      }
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
