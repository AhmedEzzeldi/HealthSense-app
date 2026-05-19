import type { PredictionResult } from "../context/HistoryContext";

const DISEASE_DB: Record<string, { description: string; relatedSymptoms: string[] }> = {
  "Common Cold": {
    description: "A viral infection of the upper respiratory tract. Usually mild and resolves within a week.",
    relatedSymptoms: ["runny nose", "sore throat", "cough", "sneezing", "mild fever", "headache", "fatigue"],
  },
  "Influenza (Flu)": {
    description: "A contagious respiratory illness caused by influenza viruses. More severe than common cold.",
    relatedSymptoms: ["high fever", "chills", "severe headache", "muscle aches", "fatigue", "cough", "sore throat", "body pain"],
  },
  "Pneumonia": {
    description: "An infection that inflames air sacs in one or both lungs. Can be life-threatening.",
    relatedSymptoms: ["high fever", "cough", "chest pain", "difficulty breathing", "chills", "fatigue", "shortness of breath"],
  },
  "Gastroenteritis": {
    description: "Inflammation of the stomach and intestines, often called stomach flu. Usually caused by viral infection.",
    relatedSymptoms: ["nausea", "vomiting", "diarrhea", "stomach pain", "abdominal cramps", "fever", "dehydration"],
  },
  "Urinary Tract Infection": {
    description: "An infection in any part of the urinary system. More common in women.",
    relatedSymptoms: ["burning urination", "frequent urination", "pelvic pain", "cloudy urine", "strong-smelling urine", "fever"],
  },
  "Migraine": {
    description: "A neurological condition causing intense, debilitating headaches with other symptoms.",
    relatedSymptoms: ["severe headache", "nausea", "vomiting", "sensitivity to light", "sensitivity to sound", "vision changes"],
  },
  "Hypertension": {
    description: "High blood pressure that increases risk of heart disease and stroke if left untreated.",
    relatedSymptoms: ["headache", "dizziness", "shortness of breath", "chest pain", "vision changes", "fatigue"],
  },
  "Type 2 Diabetes": {
    description: "A chronic condition affecting how your body metabolizes sugar. Manageable with lifestyle changes.",
    relatedSymptoms: ["frequent urination", "increased thirst", "fatigue", "blurred vision", "slow-healing wounds", "weight loss"],
  },
  "Anemia": {
    description: "A condition where you lack enough healthy red blood cells to carry adequate oxygen.",
    relatedSymptoms: ["fatigue", "weakness", "pale skin", "shortness of breath", "dizziness", "cold hands", "headache"],
  },
  "Bronchitis": {
    description: "Inflammation of the lining of bronchial tubes. Can be acute or chronic.",
    relatedSymptoms: ["persistent cough", "mucus production", "fatigue", "shortness of breath", "mild fever", "chest discomfort"],
  },
  "Allergic Rhinitis": {
    description: "An allergic response causing cold-like symptoms. Triggered by outdoor or indoor allergens.",
    relatedSymptoms: ["sneezing", "runny nose", "itchy eyes", "nasal congestion", "itchy throat", "watery eyes"],
  },
  "Appendicitis": {
    description: "Inflammation of the appendix. A medical emergency requiring prompt treatment.",
    relatedSymptoms: ["severe abdominal pain", "nausea", "vomiting", "fever", "loss of appetite", "abdominal tenderness"],
  },
  "Depression": {
    description: "A mental health disorder characterized by persistently low mood affecting daily life.",
    relatedSymptoms: ["persistent sadness", "fatigue", "loss of interest", "sleep problems", "appetite changes", "concentration issues"],
  },
  "Anxiety Disorder": {
    description: "A mental health condition characterized by persistent, excessive worry about everyday situations.",
    relatedSymptoms: ["excessive worry", "restlessness", "fatigue", "difficulty concentrating", "irritability", "muscle tension", "sleep problems"],
  },
  "Dengue Fever": {
    description: "A mosquito-borne viral disease common in tropical regions. Can be severe.",
    relatedSymptoms: ["high fever", "severe headache", "eye pain", "joint pain", "muscle pain", "rash", "fatigue", "nausea"],
  },
  "Chickenpox": {
    description: "A highly contagious viral infection causing an itchy blister-like rash.",
    relatedSymptoms: ["itchy rash", "blisters", "fever", "fatigue", "loss of appetite", "headache"],
  },
  "Malaria": {
    description: "A life-threatening disease caused by parasites transmitted through mosquito bites.",
    relatedSymptoms: ["high fever", "chills", "sweating", "headache", "nausea", "vomiting", "muscle pain", "fatigue"],
  },
  "Conjunctivitis": {
    description: "Inflammation or infection of the transparent membrane lining the eyelid and eyeball.",
    relatedSymptoms: ["red eyes", "itchy eyes", "discharge", "watery eyes", "blurred vision", "sensitivity to light"],
  },
};

function normalizeSymptom(s: string): string {
  return s.toLowerCase().trim();
}

function symptomMatchScore(symptom: string, diseaseSymptoms: string[]): number {
  const norm = normalizeSymptom(symptom);
  for (const ds of diseaseSymptoms) {
    if (ds.includes(norm) || norm.includes(ds)) return 1;
    const words = norm.split(/\s+/);
    const dsWords = ds.split(/\s+/);
    const commonWords = words.filter((w) => w.length > 3 && dsWords.some((dw) => dw.includes(w) || w.includes(dw)));
    if (commonWords.length > 0) return 0.6;
  }
  return 0;
}

export interface PredictionInput {
  symptoms: string[];
}

export function predictDiseases(input: PredictionInput): PredictionResult[] {
  const { symptoms } = input;
  if (!symptoms || symptoms.length === 0) return [];

  const scores: { disease: string; score: number; matchedSymptoms: string[] }[] = [];

  for (const [disease, info] of Object.entries(DISEASE_DB)) {
    let totalScore = 0;
    const matchedSymptoms: string[] = [];

    for (const symptom of symptoms) {
      const score = symptomMatchScore(symptom, info.relatedSymptoms);
      if (score > 0) {
        totalScore += score;
        matchedSymptoms.push(symptom);
      }
    }

    if (totalScore > 0) {
      const coverage = totalScore / Math.min(symptoms.length, info.relatedSymptoms.length);
      scores.push({ disease, score: coverage, matchedSymptoms });
    }
  }

  scores.sort((a, b) => b.score - a.score);
  const topK = scores.slice(0, 3);

  if (topK.length === 0) {
    return [
      {
        disease: "Inconclusive",
        confidence: 0.2,
        description: "The symptoms provided did not match any known disease patterns with sufficient confidence. Please consult a healthcare professional.",
        urgencyLevel: "advice",
        keySymptoms: symptoms,
      },
    ];
  }

  // Honest confidence scoring — no more "always 97%".
  //
  // We combine three real signals so the patient sees a number that actually
  // reflects how strong the evidence is:
  //   • precision: of what the patient told us, how much points at this disease
  //   • recall:    of this disease's classic symptoms, how many the patient has
  //   • evidence:  small symptom counts must dampen confidence (1 symptom is
  //                NEVER strong evidence, no matter how perfect the match)
  //
  // We hard-cap at 0.85 because a rule-based symptom screener should never
  // claim near-certainty — that would mislead the patient. Even a perfect
  // 4/4 match on a textbook flu pattern tops out around 80%.
  return topK.map((item) => {
    const diseaseSymptomCount =
      DISEASE_DB[item.disease]?.relatedSymptoms.length || 1;
    const matchedCount = item.matchedSymptoms.length;
    const precision = matchedCount / Math.max(symptoms.length, 1);
    const recall = matchedCount / diseaseSymptomCount;
    const f1 =
      precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    // Evidence dampener — caps confidence on tiny symptom sets so that 1
    // matched symptom can't produce a high number. Full weight requires ~4
    // matched symptoms.
    const evidenceWeight = Math.min(1, matchedCount / 4);

    const raw = f1 * evidenceWeight;
    // Realistic band: floor 0.15 (avoid useless 2% noise), ceiling 0.85
    // (this is a screening hint, not a diagnosis — never claim certainty).
    const confidence = Math.max(0.15, Math.min(0.85, raw));

    let urgencyLevel: "monitor" | "advice" | "urgent" = "monitor";
    if (confidence >= 0.6) {
      const urgentDiseases = [
        "Pneumonia",
        "Appendicitis",
        "Dengue Fever",
        "Malaria",
        "Hypertension",
      ];
      if (urgentDiseases.includes(item.disease)) urgencyLevel = "urgent";
      else urgencyLevel = "advice";
    } else if (confidence >= 0.4) {
      urgencyLevel = "advice";
    }

    return {
      disease: item.disease,
      confidence,
      description: DISEASE_DB[item.disease]?.description || "",
      urgencyLevel,
      keySymptoms: item.matchedSymptoms,
    };
  });
}

export const COMMON_SYMPTOMS = [
  "Fever", "Headache", "Fatigue", "Cough", "Sore Throat", "Runny Nose",
  "Nausea", "Vomiting", "Diarrhea", "Abdominal Pain", "Chest Pain",
  "Shortness of Breath", "Dizziness", "Muscle Aches", "Back Pain",
  "Joint Pain", "Rash", "Itching", "Swollen Lymph Nodes", "Loss of Appetite",
  "Weight Loss", "Excessive Thirst", "Frequent Urination", "Blurred Vision",
  "Ear Pain", "Eye Pain", "Difficulty Sleeping", "Anxiety", "Sadness",
  "Sneezing", "Chills", "Sweating", "Pale Skin", "Swelling",
  "Burning Sensation", "Irregular Heartbeat", "Numbness", "Tingling",
  "Sensitivity to Light", "Sensitivity to Sound",
];
