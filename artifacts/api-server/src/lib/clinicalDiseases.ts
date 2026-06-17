// AUTO-GENERATED from Final_Clinical_Data dataset (246 diseases). Do not edit by hand.

export interface ClinicalDisease {
  name: string;
  category: string | null;
  icdCategoryCode: string | null;
  icdSpecificCode: string | null;
  doctor: string | null;
  bodyPart: string | null;
  recommendedTests: string[];
}

export const CLINICAL_DISEASES: ClinicalDisease[] = [
  {
    "name": "Hypertensive Heart Disease",
    "category": "Cardiovascular",
    "icdCategoryCode": "I11",
    "icdSpecificCode": "I11.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "CBC",
      "BMP (Na, K, Creatinine, BUN)",
      "Lipid Panel (Total Cholesterol, LDL, HDL, Triglycerides)",
      "BNP/NT-proBNP",
      "Troponin I",
      "ECG (clinical)",
      "Urinalysis",
      "eGFR"
    ]
  },
  {
    "name": "Carpal Tunnel Syndrome",
    "category": "Musculoskeletal",
    "icdCategoryCode": "G56",
    "icdSpecificCode": "G56.0",
    "doctor": "Orthopedic",
    "bodyPart": "Wrist",
    "recommendedTests": [
      "TSH (rule out hypothyroidism)",
      "Fasting Glucose / HbA1c (rule out diabetes)",
      "Rheumatoid Factor",
      "CRP",
      "ESR"
    ]
  },
  {
    "name": "Paronychia",
    "category": "Dermatology",
    "icdCategoryCode": "L03",
    "icdSpecificCode": "L03.0",
    "doctor": "Dermatologist",
    "bodyPart": "Nail folds",
    "recommendedTests": [
      "WBC with differential",
      "CBC",
      "CRP (if spreading infection)",
      "Fasting Glucose (rule out diabetes)"
    ]
  },
  {
    "name": "Diaper Rash",
    "category": "Dermatology",
    "icdCategoryCode": "L22",
    "icdSpecificCode": "L22",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Fasting Glucose (if recurrent/fungal)",
      "IgE (if allergic origin suspected)",
      "no routine labs usually required"
    ]
  },
  {
    "name": "Chalazion",
    "category": "Ophthalmology",
    "icdCategoryCode": "H00",
    "icdSpecificCode": "H00.1",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eyelid",
    "recommendedTests": [
      "Fasting Glucose / HbA1c (recurrent cases)",
      "Lipid Panel (associated with hyperlipidemia)"
    ]
  },
  {
    "name": "Sepsis",
    "category": "General / Other",
    "icdCategoryCode": "A41",
    "icdSpecificCode": "A41.9",
    "doctor": "Intensive care specialist",
    "bodyPart": "Bloodstream",
    "recommendedTests": [
      "CBC with differential",
      "Blood Lactate",
      "Procalcitonin (CRP)",
      "BMP (Na, K, Creatinine, BUN, Glucose)",
      "LFTs (ALT, AST, ALP, Bilirubin)",
      "PT/aPTT",
      "D-dimer",
      "Blood cultures",
      "Urinalysis"
    ]
  },
  {
    "name": "Sickle Cell Crisis",
    "category": "Hematological",
    "icdCategoryCode": "D57",
    "icdSpecificCode": "D57.00",
    "doctor": "Hematologist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "CBC (Hemoglobin, Hematocrit, RBC)",
      "Reticulocyte count",
      "LDH",
      "Bilirubin (total & direct)",
      "BMP",
      "Urinalysis",
      "Blood smear (clinical)"
    ]
  },
  {
    "name": "Actinic Keratosis",
    "category": "Dermatology",
    "icdCategoryCode": "L57",
    "icdSpecificCode": "L57.0",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "No specific blood tests; skin biopsy (clinical). Vitamin D level if sun-avoidant."
    ]
  },
  {
    "name": "Urethritis",
    "category": "Renal / Urological",
    "icdCategoryCode": "N34",
    "icdSpecificCode": "N34.1",
    "doctor": "Urologist",
    "bodyPart": "Urethra",
    "recommendedTests": [
      "WBC",
      "Urinalysis (leukocyte esterase, nitrite)",
      "Urine culture",
      "Gonorrhea/Chlamydia NAAT (clinical)"
    ]
  },
  {
    "name": "Seborrheic Dermatitis",
    "category": "Dermatology",
    "icdCategoryCode": "L21",
    "icdSpecificCode": "L21.9",
    "doctor": "Dermatologist",
    "bodyPart": "Scalp / face",
    "recommendedTests": [
      "HIV (if severe/refractory)",
      "TSH",
      "CBC",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Smoking Or Tobacco Addiction",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F17",
    "icdSpecificCode": "F17.210",
    "doctor": "Psychiatrist / Addiction specialist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC (polycythemia)",
      "Lipid Panel",
      "Fasting Glucose",
      "PFTs (spirometry - clinical)",
      "CXR (clinical)"
    ]
  },
  {
    "name": "Rheumatoid Arthritis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M06",
    "icdSpecificCode": "M06.9",
    "doctor": "Rheumatologist",
    "bodyPart": "Joint",
    "recommendedTests": [
      "Rheumatoid Factor (RF)",
      "CRP",
      "ESR",
      "CBC",
      "Anti-CCP antibody (clinical)",
      "ANA",
      "Metabolic Panel",
      "Urinalysis"
    ]
  },
  {
    "name": "Cornea Infection",
    "category": "Ophthalmology",
    "icdCategoryCode": "H16",
    "icdSpecificCode": "H16.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "WBC with differential",
      "CRP; Culture/scraping (clinical); no routine blood tests needed"
    ]
  },
  {
    "name": "Noninfectious Gastroenteritis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K52",
    "icdSpecificCode": "K52.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Intestine",
    "recommendedTests": [
      "BMP (Na, K, Cl, HCO3 â€” dehydration)",
      "CBC",
      "Stool analysis (clinical)"
    ]
  },
  {
    "name": "Gastroesophageal Reflux Disease (Gerd)",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K21",
    "icdSpecificCode": "K21.0",
    "doctor": "Gastroenterologist",
    "bodyPart": "Esophagus",
    "recommendedTests": [
      "No routine labs; H. pylori test (clinical)",
      "CBC (if bleeding suspected)",
      "Endoscopy (clinical)"
    ]
  },
  {
    "name": "Acute Bronchospasm",
    "category": "Respiratory",
    "icdCategoryCode": "J98",
    "icdSpecificCode": "J98.01",
    "doctor": "Pulmonologist",
    "bodyPart": "Bronchi",
    "recommendedTests": [
      "ABG (pH, PO2, PCO2, HCO3)",
      "CBC",
      "Peak flow (clinical)",
      "Pulse oximetry (clinical)"
    ]
  },
  {
    "name": "Itching Of Unknown Cause",
    "category": "General / Other",
    "icdCategoryCode": "L29",
    "icdSpecificCode": "L29.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC",
      "TSH",
      "LFTs (Bilirubin, ALP, ALT)",
      "BMP",
      "Glucose",
      "IgE",
      "Ferritin",
      "Urinalysis",
      "CRP",
      "ESR"
    ]
  },
  {
    "name": "Sensorineural Hearing Loss",
    "category": "Neurological",
    "icdCategoryCode": "H90",
    "icdSpecificCode": "H90.5",
    "doctor": "ENT Specialist",
    "bodyPart": "Ear",
    "recommendedTests": [
      "TSH",
      "FT4",
      "CBC",
      "Glucose / HbA1c",
      "RPR/VDRL (syphilis)",
      "ESR",
      "CRP",
      "ANA"
    ]
  },
  {
    "name": "Muscle Spasm",
    "category": "General / Other",
    "icdCategoryCode": "R25",
    "icdSpecificCode": "R25.2",
    "doctor": "Orthopedic",
    "bodyPart": "Muscle",
    "recommendedTests": [
      "BMP (Na, K, Ca, Mg)",
      "TSH",
      "CBC",
      "CK (if severe)",
      "Vitamin D"
    ]
  },
  {
    "name": "Envenomation From Spider Or Animal Bite",
    "category": "General / Other",
    "icdCategoryCode": "T63",
    "icdSpecificCode": "T63.9",
    "doctor": "Emergency physician",
    "bodyPart": "Skin / systemic",
    "recommendedTests": [
      "CBC",
      "BMP (Creatinine, K)",
      "PT/aPTT",
      "D-dimer",
      "CK",
      "LDH",
      "Urinalysis (myoglobinuria)",
      "Blood type & crossmatch"
    ]
  },
  {
    "name": "Hemorrhoids",
    "category": "General / Other",
    "icdCategoryCode": "K64",
    "icdSpecificCode": "K64.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Rectum",
    "recommendedTests": [
      "CBC (Hemoglobin â€” if bleeding)",
      "Iron studies (Ferritin, TIBC)",
      "Stool occult blood (clinical)"
    ]
  },
  {
    "name": "Conjunctivitis",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "H10",
    "icdSpecificCode": "H10.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Conjunctiva",
    "recommendedTests": [
      "WBC (if bacterial suspected)",
      "IgE (if allergic); mostly clinical",
      "culture if needed"
    ]
  },
  {
    "name": "Stroke",
    "category": "Neurological",
    "icdCategoryCode": "I63",
    "icdSpecificCode": "I63.9",
    "doctor": "Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Fasting Glucose",
      "Lipid Panel",
      "PT/aPTT/INR",
      "ECG (clinical)",
      "HbA1c",
      "ESR",
      "CRP"
    ]
  },
  {
    "name": "Dry Eye Of Unknown Cause",
    "category": "Ophthalmology",
    "icdCategoryCode": "H04",
    "icdSpecificCode": "H04.123",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "TSH",
      "ANA",
      "RF",
      "ESR",
      "CRP (SjÃ¶gren's screen)",
      "CBC",
      "Blood Glucose"
    ]
  },
  {
    "name": "Blepharitis",
    "category": "Ophthalmology",
    "icdCategoryCode": "H01",
    "icdSpecificCode": "H01.00",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "TSH; mostly clinical diagnosis"
    ]
  },
  {
    "name": "Brachial Neuritis",
    "category": "Neurological",
    "icdCategoryCode": "G54",
    "icdSpecificCode": "G54.2",
    "doctor": "Neurologist",
    "bodyPart": "Arm Nerves",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "TSH",
      "Glucose / HbA1c",
      "Lyme serology (clinical)"
    ]
  },
  {
    "name": "Flu",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J11",
    "icdSpecificCode": "J11.1",
    "doctor": "General Physician",
    "bodyPart": "Respiratory Tract",
    "recommendedTests": [
      "CBC with differential (lymphocytosis)",
      "CRP",
      "Influenza rapid antigen (clinical)",
      "BMP if severe"
    ]
  },
  {
    "name": "Attention Deficit Hyperactivity Disorder (Adhd)",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F90",
    "icdSpecificCode": "F90.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH (rule out thyroid)",
      "Lead level (children)",
      "CBC; primarily clinical/behavioral diagnosis"
    ]
  },
  {
    "name": "Heart Attack",
    "category": "Cardiovascular",
    "icdCategoryCode": "I21",
    "icdSpecificCode": "I21.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "Troponin I & T",
      "CK-MB",
      "LDH",
      "BMP",
      "CBC",
      "Lipid Panel",
      "BNP",
      "PT/aPTT",
      "Fasting Glucose",
      "HbA1c"
    ]
  },
  {
    "name": "Degenerative Disc Disease",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M51",
    "icdSpecificCode": "M51.36",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP (rule out infection)",
      "Calcium",
      "Phosphorus",
      "Vitamin D",
      "ALP"
    ]
  },
  {
    "name": "Fracture Of The Rib",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S22",
    "icdSpecificCode": "S22.3",
    "doctor": "Orthopedic",
    "bodyPart": "Rib",
    "recommendedTests": [
      "CBC",
      "ABG (if respiratory compromise)",
      "Calcium",
      "Phosphorus",
      "Vitamin D",
      "ALP"
    ]
  },
  {
    "name": "Indigestion",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "K30",
    "icdSpecificCode": "K30",
    "doctor": "Gastroenterologist",
    "bodyPart": "Stomach",
    "recommendedTests": [
      "CBC",
      "H. pylori (clinical)",
      "LFTs",
      "Amylase",
      "Lipase",
      "TSH",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Benign Paroxysmal Positional Vertical (Bppv)",
    "category": "ENT",
    "icdCategoryCode": "H81",
    "icdSpecificCode": "H81.10",
    "doctor": "ENT Specialist",
    "bodyPart": "Inner ear",
    "recommendedTests": [
      "TSH",
      "Glucose",
      "CBC; mainly clinical/Dix-Hallpike diagnosis"
    ]
  },
  {
    "name": "Vaginitis",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N76",
    "icdSpecificCode": "N76.0",
    "doctor": "Gynecologist",
    "bodyPart": "Vagina",
    "recommendedTests": [
      "Vaginal pH/microscopy (clinical)",
      "Fasting Glucose / HbA1c",
      "WBC",
      "CBC",
      "STI panel"
    ]
  },
  {
    "name": "Angina",
    "category": "Cardiovascular",
    "icdCategoryCode": "I20",
    "icdSpecificCode": "I20.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "Troponin I",
      "CK-MB",
      "CBC",
      "Lipid Panel",
      "BNP",
      "Fasting Glucose",
      "HbA1c",
      "BMP",
      "ECG (clinical)"
    ]
  },
  {
    "name": "Ear Drum Damage",
    "category": "ENT",
    "icdCategoryCode": "H73",
    "icdSpecificCode": "H73.9",
    "doctor": "ENT specialist",
    "bodyPart": "Tympanic membrane",
    "recommendedTests": [
      "CBC (if infection)",
      "Culture (clinical); no routine labs needed"
    ]
  },
  {
    "name": "Intestinal Obstruction",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K56",
    "icdSpecificCode": "K56.60",
    "doctor": "Surgeon",
    "bodyPart": "Intestine",
    "recommendedTests": [
      "CBC",
      "BMP (Na, K, Cl, HCO3, Creatinine)",
      "Amylase",
      "Lipase",
      "Lactate",
      "LFTs",
      "Urinalysis"
    ]
  },
  {
    "name": "Herniated Disk",
    "category": "GI / Hepatic",
    "icdCategoryCode": "M51",
    "icdSpecificCode": "M51.16",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "ALP (rule out bone disease)"
    ]
  },
  {
    "name": "Stye",
    "category": "Ophthalmology",
    "icdCategoryCode": "H00",
    "icdSpecificCode": "H00.01",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c (recurrent cases); primarily clinical"
    ]
  },
  {
    "name": "Temporary Or Benign Blood In Urine",
    "category": "General / Other",
    "icdCategoryCode": "R31",
    "icdSpecificCode": "R31.9",
    "doctor": "Urologist",
    "bodyPart": "Urinary Tract",
    "recommendedTests": [
      "Urinalysis (UA)",
      "Urine culture",
      "CBC",
      "BMP (Creatinine, BUN)",
      "PT/aPTT",
      "PSA (male >50)"
    ]
  },
  {
    "name": "Varicocele Of The Testicles",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "I86",
    "icdSpecificCode": "I86.1",
    "doctor": "Urologist",
    "bodyPart": "Testicle",
    "recommendedTests": [
      "Semen analysis",
      "FSH",
      "LH",
      "Testosterone",
      "CBC; Ultrasound (clinical)"
    ]
  },
  {
    "name": "Spinal Stenosis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M48",
    "icdSpecificCode": "M48.00",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "Phosphorus",
      "ALP"
    ]
  },
  {
    "name": "Pyogenic Skin Infection",
    "category": "Dermatology",
    "icdCategoryCode": "L08",
    "icdSpecificCode": "L08.0",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC with differential",
      "CRP",
      "Blood culture (if systemic)",
      "Fasting Glucose",
      "Wound culture (clinical)"
    ]
  },
  {
    "name": "Chronic Otitis Media",
    "category": "ENT",
    "icdCategoryCode": "H66",
    "icdSpecificCode": "H66.3",
    "doctor": "ENT Specialist",
    "bodyPart": "Ear",
    "recommendedTests": [
      "CBC",
      "CRP",
      "ESR",
      "Fasting Glucose; Culture (clinical)"
    ]
  },
  {
    "name": "Transient Ischemic Attack",
    "category": "Cardiovascular",
    "icdCategoryCode": "G45",
    "icdSpecificCode": "G45.9",
    "doctor": "Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Lipid Panel",
      "Fasting Glucose",
      "HbA1c",
      "PT/aPTT/INR",
      "ESR",
      "CRP"
    ]
  },
  {
    "name": "Skin Polyp",
    "category": "Dermatology",
    "icdCategoryCode": "L91",
    "icdSpecificCode": "L91.8",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Fasting Glucose",
      "CBC",
      "Lipid Panel; Biopsy (clinical)"
    ]
  },
  {
    "name": "Injury To The Trunk",
    "category": "General / Other",
    "icdCategoryCode": "S29",
    "icdSpecificCode": "S29.9",
    "doctor": "Emergency physician / Orthopedic surgeon",
    "bodyPart": "Torso",
    "recommendedTests": [
      "CBC",
      "BMP",
      "LFTs",
      "Amylase/Lipase",
      "PT/aPTT",
      "Urinalysis",
      "Blood type & crossmatch"
    ]
  },
  {
    "name": "Obsessive Compulsive Disorder (Ocd)",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F42",
    "icdSpecificCode": "F42.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP; primarily psychological diagnosis"
    ]
  },
  {
    "name": "Mononeuritis",
    "category": "Neurological",
    "icdCategoryCode": "G58",
    "icdSpecificCode": "G58.9",
    "doctor": "Neurologist",
    "bodyPart": "Peripheral Nerves",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "ESR",
      "CRP",
      "Vasculitis panel (ANA, ANCA)",
      "Lyme serology"
    ]
  },
  {
    "name": "Chronic Back Pain",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M54",
    "icdSpecificCode": "M54.50",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "ALP",
      "Uric Acid",
      "TSH",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Idiopathic Excessive Menstruation",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "N92",
    "icdSpecificCode": "N92.0",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "CBC (Hemoglobin)",
      "Iron studies (Ferritin, TIBC)",
      "PT/aPTT",
      "TSH",
      "FSH",
      "LH",
      "Progesterone",
      "Î²-hCG"
    ]
  },
  {
    "name": "Food Allergy",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "T78",
    "icdSpecificCode": "T78.1",
    "doctor": "Allergist / Immunologist",
    "bodyPart": "Immune system / gut",
    "recommendedTests": [
      "IgE (total & specific)",
      "CBC with differential (eosinophils)",
      "Skin prick test (clinical)"
    ]
  },
  {
    "name": "Seasonal Allergies (Hay Fever)",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "J30",
    "icdSpecificCode": "J30.1",
    "doctor": "Allergist",
    "bodyPart": "Respiratory Tract",
    "recommendedTests": [
      "IgE (total)",
      "Eosinophils (CBC differential)",
      "Specific allergen IgE panel (clinical)"
    ]
  },
  {
    "name": "Problem During Pregnancy",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "O26",
    "icdSpecificCode": "O26.9",
    "doctor": "Obstetrician",
    "bodyPart": "Uterus / fetus",
    "recommendedTests": [
      "Î²-hCG",
      "CBC",
      "BMP",
      "Urinalysis",
      "TSH",
      "Blood type & Rh",
      "Glucose tolerance",
      "PT/aPTT"
    ]
  },
  {
    "name": "Appendicitis",
    "category": "General / Other",
    "icdCategoryCode": "K37",
    "icdSpecificCode": "K37",
    "doctor": "Surgeon",
    "bodyPart": "Appendix",
    "recommendedTests": [
      "CBC (WBC with left shift)",
      "CRP",
      "BMP",
      "Urinalysis",
      "Î²-hCG (females)",
      "Amylase/Lipase"
    ]
  },
  {
    "name": "Croup",
    "category": "Respiratory",
    "icdCategoryCode": "J05",
    "icdSpecificCode": "J05.0",
    "doctor": "Pediatrician",
    "bodyPart": "Larynx / trachea",
    "recommendedTests": [
      "CBC",
      "CRP; primarily clinical diagnosis; ABG if severe respiratory distress"
    ]
  },
  {
    "name": "Panic Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F41",
    "icdSpecificCode": "F41.0",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP (Ca, Mg)",
      "Fasting Glucose",
      "ECG (clinical); mainly clinical diagnosis"
    ]
  },
  {
    "name": "Tendinitis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M77",
    "icdSpecificCode": "M77.9",
    "doctor": "Orthopedic",
    "bodyPart": "Tendon",
    "recommendedTests": [
      "CRP",
      "ESR",
      "CBC",
      "Uric Acid",
      "Glucose / HbA1c",
      "RF (if RA suspected)"
    ]
  },
  {
    "name": "Threatened Pregnancy",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "O20",
    "icdSpecificCode": "O20.0",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "Î²-hCG (serial)",
      "Progesterone",
      "CBC",
      "Blood type & Rh",
      "PT/aPTT",
      "Urinalysis"
    ]
  },
  {
    "name": "Acute Stress Reaction",
    "category": "General / Other",
    "icdCategoryCode": "F43",
    "icdSpecificCode": "F43.0",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Cortisol (if chronic); primarily clinical diagnosis"
    ]
  },
  {
    "name": "Chronic Constipation",
    "category": "General / Other",
    "icdCategoryCode": "K59",
    "icdSpecificCode": "K59.00",
    "doctor": "Gastroenterologist",
    "bodyPart": "Intestine",
    "recommendedTests": [
      "TSH",
      "BMP (Ca, K)",
      "CBC",
      "Glucose",
      "Fasting Glucose; Colonoscopy (clinical if >45 yrs)"
    ]
  },
  {
    "name": "Sciatica",
    "category": "Neurological",
    "icdCategoryCode": "M54",
    "icdSpecificCode": "M54.4",
    "doctor": "Neurologist",
    "bodyPart": "Sciatic Nerve",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "Glucose / HbA1c",
      "ALP"
    ]
  },
  {
    "name": "Skin Pigmentation Disorder",
    "category": "Dermatology",
    "icdCategoryCode": "L81",
    "icdSpecificCode": "L81.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Cortisol (Addison's)",
      "Vitamin B12",
      "Folate",
      "ANA",
      "Glucose"
    ]
  },
  {
    "name": "Idiopathic Painful Menstruation",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "N94",
    "icdSpecificCode": "N94.4",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "CBC",
      "Î²-hCG",
      "TSH",
      "CA-125 (rule out endometriosis)",
      "ESR",
      "CRP"
    ]
  },
  {
    "name": "Diabetic Ketoacidosis",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "E10",
    "icdSpecificCode": "E10.10",
    "doctor": "Endocrinologist",
    "bodyPart": "Pancreas",
    "recommendedTests": [
      "BMP (Na, K, Cl, HCO3, Glucose, Creatinine, BUN)",
      "Arterial blood gas (pH, PCO2)",
      "Urine ketones",
      "HbA1c",
      "CBC",
      "Anion Gap",
      "Phosphorus",
      "Magnesium"
    ]
  },
  {
    "name": "Oral Thrush (Yeast Infection)",
    "category": "General / Other",
    "icdCategoryCode": "B37",
    "icdSpecificCode": "B37.0",
    "doctor": "Dentist",
    "bodyPart": "Mouth",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "HIV (CD4 count)",
      "CBC",
      "IgA (if recurrent); Culture (clinical)"
    ]
  },
  {
    "name": "Sialoadenitis",
    "category": "General / Other",
    "icdCategoryCode": "K11",
    "icdSpecificCode": "K11.20",
    "doctor": "ENT specialist",
    "bodyPart": "Salivary glands",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Amylase",
      "Glucose; Culture (clinical)"
    ]
  },
  {
    "name": "Sebaceous Cyst",
    "category": "General / Other",
    "icdCategoryCode": "L72",
    "icdSpecificCode": "L72.1",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Fasting Glucose (if infected/recurrent); primarily clinical; Biopsy (clinical)"
    ]
  },
  {
    "name": "Viral Exanthem",
    "category": "Infectious / ENT",
    "icdCategoryCode": "B09",
    "icdSpecificCode": "B09",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC with differential (lymphocytes)",
      "CRP",
      "Monospot test (if EBV)",
      "Specific viral serology"
    ]
  },
  {
    "name": "Lipoma",
    "category": "General / Other",
    "icdCategoryCode": "D17",
    "icdSpecificCode": "D17.9",
    "doctor": "General surgeon / Dermatologist",
    "bodyPart": "Subcutaneous fat",
    "recommendedTests": [
      "Lipid Panel",
      "Fasting Glucose",
      "TSH; Biopsy (clinical) if atypical"
    ]
  },
  {
    "name": "Developmental Disability",
    "category": "General / Other",
    "icdCategoryCode": "F79",
    "icdSpecificCode": "F79",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Lead level",
      "Chromosomal/genetic testing (clinical)",
      "Glucose",
      "Metabolic panel"
    ]
  },
  {
    "name": "Glaucoma",
    "category": "Ophthalmology",
    "icdCategoryCode": "H40",
    "icdSpecificCode": "H40.10",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "IOP (clinical)",
      "Cortisol; No specific blood tests mainly"
    ]
  },
  {
    "name": "Cystitis",
    "category": "Renal / Urological",
    "icdCategoryCode": "N30",
    "icdSpecificCode": "N30.00",
    "doctor": "Urologist",
    "bodyPart": "Bladder",
    "recommendedTests": [
      "Urinalysis (leukocyte esterase, nitrite)",
      "Urine culture & sensitivity",
      "CBC",
      "Fasting Glucose / HbA1c"
    ]
  },
  {
    "name": "Neurosis",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F48",
    "icdSpecificCode": "F48.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Fasting Glucose",
      "Cortisol; primarily psychiatric evaluation"
    ]
  },
  {
    "name": "Hyponatremia",
    "category": "General / Other",
    "icdCategoryCode": "E87",
    "icdSpecificCode": "E87.1",
    "doctor": "Internal medicine specialist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "BMP (Na, K, Cl, HCO3, Creatinine, BUN)",
      "Serum Osmolality",
      "Urine Na & Osmolality",
      "TSH",
      "Cortisol",
      "Glucose"
    ]
  },
  {
    "name": "Irritable Bowel Syndrome",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K58",
    "icdSpecificCode": "K58.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Colon",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "TSH",
      "Fasting Glucose",
      "Celiac serology (Anti-tTG IgA)",
      "Stool culture (clinical)"
    ]
  },
  {
    "name": "Tonsillitis",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J03",
    "icdSpecificCode": "J03.90",
    "doctor": "ENT specialist",
    "bodyPart": "Tonsils",
    "recommendedTests": [
      "CBC with differential",
      "CRP",
      "Throat culture / Rapid strep test (clinical)",
      "Monospot"
    ]
  },
  {
    "name": "Fracture Of The Leg",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S82",
    "icdSpecificCode": "S82.9",
    "doctor": "Orthopedic surgeon",
    "bodyPart": "Leg bones",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Calcium",
      "Phosphorus",
      "Vitamin D",
      "ALP",
      "PT/aPTT",
      "Blood type & crossmatch"
    ]
  },
  {
    "name": "Acute Otitis Media",
    "category": "ENT",
    "icdCategoryCode": "H66",
    "icdSpecificCode": "H66.00",
    "doctor": "ENT specialist / Pediatrician",
    "bodyPart": "Middle ear",
    "recommendedTests": [
      "CBC",
      "CRP; primarily clinical diagnosis; Tympanometry (clinical)"
    ]
  },
  {
    "name": "Asthma",
    "category": "Respiratory",
    "icdCategoryCode": "J45",
    "icdSpecificCode": "J45.909",
    "doctor": "Pulmonologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "CBC (eosinophils)",
      "IgE",
      "ABG (if severe)",
      "Spirometry (clinical)",
      "Peak flow (clinical)",
      "Allergen IgE panel"
    ]
  },
  {
    "name": "Osteoporosis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M81",
    "icdSpecificCode": "M81.0",
    "doctor": "Endocrinologist / Orthopedic specialist",
    "bodyPart": "Bones",
    "recommendedTests": [
      "Calcium",
      "Phosphorus",
      "Vitamin D (25-OH)",
      "ALP",
      "PTH",
      "TSH",
      "Testosterone (male)",
      "Estradiol (female)",
      "CBC",
      "BMP"
    ]
  },
  {
    "name": "Schizophrenia",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F20",
    "icdSpecificCode": "F20.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP",
      "TSH",
      "Fasting Glucose",
      "Lipid Panel",
      "LFTs",
      "Prolactin (antipsychotic monitoring)",
      "Urine drug screen"
    ]
  },
  {
    "name": "Ingrown Toe Nail",
    "category": "General / Other",
    "icdCategoryCode": "L60",
    "icdSpecificCode": "L60.0",
    "doctor": "Dermatologist",
    "bodyPart": "Toe",
    "recommendedTests": [
      "Fasting Glucose / HbA1c (diabetic check)",
      "CBC (if infected); primarily clinical"
    ]
  },
  {
    "name": "Conjunctivitis Due To Virus",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "B30",
    "icdSpecificCode": "B30.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Conjunctiva",
    "recommendedTests": [
      "CBC with differential; Culture/PCR (clinical); IgE (if allergic component)"
    ]
  },
  {
    "name": "Gum Disease",
    "category": "General / Other",
    "icdCategoryCode": "K05",
    "icdSpecificCode": "K05.30",
    "doctor": "Dentist",
    "bodyPart": "Gums",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "CRP",
      "ESR"
    ]
  },
  {
    "name": "Seborrheic Keratosis",
    "category": "Dermatology",
    "icdCategoryCode": "L82",
    "icdSpecificCode": "L82.1",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "No specific labs required; Biopsy (clinical) if diagnosis unclear"
    ]
  },
  {
    "name": "Otitis Externa (Swimmer'S Ear)",
    "category": "ENT",
    "icdCategoryCode": "H60",
    "icdSpecificCode": "H60.339",
    "doctor": "ENT Specialist",
    "bodyPart": "Ear",
    "recommendedTests": [
      "CBC (if severe)",
      "Fasting Glucose / HbA1c; Culture (clinical if resistant)"
    ]
  },
  {
    "name": "Urinary Tract Infection",
    "category": "Renal / Urological",
    "icdCategoryCode": "N39",
    "icdSpecificCode": "N39.0",
    "doctor": "Urologist / General practitioner",
    "bodyPart": "Urinary tract",
    "recommendedTests": [
      "Urinalysis (UA)",
      "Urine culture & sensitivity",
      "CBC",
      "BMP (Creatinine)",
      "Fasting Glucose / HbA1c"
    ]
  },
  {
    "name": "Hypokalemia",
    "category": "General / Other",
    "icdCategoryCode": "E87",
    "icdSpecificCode": "E87.6",
    "doctor": "Internal medicine specialist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "BMP (K, Na, Cl, HCO3, Creatinine)",
      "Magnesium",
      "ABG",
      "ECG (clinical)",
      "Urine K",
      "Aldosterone"
    ]
  },
  {
    "name": "Pulmonary Embolism",
    "category": "Respiratory",
    "icdCategoryCode": "I26",
    "icdSpecificCode": "I26.99",
    "doctor": "Cardiologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "D-dimer",
      "CBC",
      "BMP",
      "ABG (pH, PO2, PCO2)",
      "Troponin",
      "BNP",
      "PT/aPTT/INR",
      "CT Pulmonary Angiography (clinical)"
    ]
  },
  {
    "name": "Viral Warts",
    "category": "Dermatology",
    "icdCategoryCode": "B07",
    "icdSpecificCode": "B07.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "HIV (CD4 if extensive/recurrent); primarily clinical"
    ]
  },
  {
    "name": "Prostatitis",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "N41",
    "icdSpecificCode": "N41.9",
    "doctor": "Urologist",
    "bodyPart": "Prostate",
    "recommendedTests": [
      "PSA",
      "Urinalysis",
      "Urine culture",
      "CBC",
      "CRP",
      "BMP (Creatinine)"
    ]
  },
  {
    "name": "Iridocyclitis",
    "category": "Ophthalmology",
    "icdCategoryCode": "H20",
    "icdSpecificCode": "H20.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "ANA",
      "HLA-B27 (clinical)",
      "RF",
      "ACE level (sarcoidosis)",
      "RPR/VDRL"
    ]
  },
  {
    "name": "Hemiplegia",
    "category": "Neurological",
    "icdCategoryCode": "G81",
    "icdSpecificCode": "G81.90",
    "doctor": "Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Fasting Glucose",
      "Lipid Panel",
      "PT/aPTT/INR",
      "HbA1c",
      "ESR",
      "CRP",
      "Homocysteine"
    ]
  },
  {
    "name": "Fungal Infection Of The Skin",
    "category": "Dermatology",
    "icdCategoryCode": "B35",
    "icdSpecificCode": "B35.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "HIV (CD4 count if extensive)",
      "IgE; KOH prep (clinical)"
    ]
  },
  {
    "name": "Tooth Abscess",
    "category": "General / Other",
    "icdCategoryCode": "K04",
    "icdSpecificCode": "K04.7",
    "doctor": "Dentist",
    "bodyPart": "Teeth",
    "recommendedTests": [
      "CBC with differential",
      "CRP",
      "Fasting Glucose / HbA1c; Dental X-ray (clinical)"
    ]
  },
  {
    "name": "Erectile Dysfunction",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "N52",
    "icdSpecificCode": "N52.9",
    "doctor": "Urologist",
    "bodyPart": "Penis",
    "recommendedTests": [
      "Testosterone (total)",
      "LH",
      "FSH",
      "Prolactin",
      "TSH",
      "Fasting Glucose / HbA1c",
      "Lipid Panel",
      "CBC",
      "BMP"
    ]
  },
  {
    "name": "Macular Degeneration",
    "category": "Ophthalmology",
    "icdCategoryCode": "H35",
    "icdSpecificCode": "H35.30",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "Lipid Panel",
      "CBC",
      "Vitamin D",
      "CRP; Optical coherence tomography (clinical)"
    ]
  },
  {
    "name": "Oppositional Disorder",
    "category": "General / Other",
    "icdCategoryCode": "F91",
    "icdSpecificCode": "F91.3",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Lead level",
      "Fasting Glucose; primarily behavioral/psychological diagnosis"
    ]
  },
  {
    "name": "Parkinson Disease",
    "category": "Neurological",
    "icdCategoryCode": "G20",
    "icdSpecificCode": "G20",
    "doctor": "Neurologist",
    "bodyPart": "Brain (substantia nigra)",
    "recommendedTests": [
      "CBC",
      "BMP",
      "TSH",
      "Dopamine metabolites (clinical)",
      "Vitamin B12",
      "Folate; primarily clinical diagnosis"
    ]
  },
  {
    "name": "Conductive Hearing Loss",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "H90",
    "icdSpecificCode": "H90.2",
    "doctor": "ENT specialist",
    "bodyPart": "Middle ear",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Audiometry (clinical)",
      "TSH; no specific blood labs usually required"
    ]
  },
  {
    "name": "Laryngitis",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J04",
    "icdSpecificCode": "J04.0",
    "doctor": "ENT Specialist",
    "bodyPart": "Larynx",
    "recommendedTests": [
      "CBC",
      "CRP",
      "TSH (chronic hoarseness); Throat culture (clinical); Laryngoscopy (clinical)"
    ]
  },
  {
    "name": "Diabetic Retinopathy",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "E11",
    "icdSpecificCode": "E11.319",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "HbA1c",
      "Fasting Glucose",
      "BMP (Creatinine â€” renal function)",
      "Lipid Panel",
      "CBC",
      "Urinalysis (albumin/creatinine ratio)"
    ]
  },
  {
    "name": "Acute Bronchitis",
    "category": "Respiratory",
    "icdCategoryCode": "J20",
    "icdSpecificCode": "J20.9",
    "doctor": "Pulmonologist",
    "bodyPart": "Bronchi",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Sputum culture (clinical if persistent)",
      "ABG (if hypoxic); primarily clinical"
    ]
  },
  {
    "name": "Hemangioma",
    "category": "General / Other",
    "icdCategoryCode": "D18",
    "icdSpecificCode": "D18.01",
    "doctor": "Dermatologist / Surgeon",
    "bodyPart": "Skin / blood vessels",
    "recommendedTests": [
      "CBC",
      "PT/aPTT (if large/consumptive coagulopathy)",
      "LFTs (hepatic hemangioma); Imaging (clinical)"
    ]
  },
  {
    "name": "Spondylitis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M46",
    "icdSpecificCode": "M46.90",
    "doctor": "Rheumatologist",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "HLA-B27 (clinical)",
      "ALP",
      "Calcium",
      "Vitamin D",
      "RF"
    ]
  },
  {
    "name": "Common Cold",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J00",
    "icdSpecificCode": "J00",
    "doctor": "General Physician",
    "bodyPart": "Respiratory Tract",
    "recommendedTests": [
      "No routine labs; CBC (if severe)",
      "CRP; clinical diagnosis"
    ]
  },
  {
    "name": "Hyperkalemia",
    "category": "General / Other",
    "icdCategoryCode": "E87",
    "icdSpecificCode": "E87.5",
    "doctor": "Nephrologist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "BMP (K, Na, Creatinine, BUN, HCO3)",
      "ABG",
      "ECG (clinical)",
      "Aldosterone",
      "Cortisol",
      "CBC",
      "Digoxin level (if applicable)"
    ]
  },
  {
    "name": "Drug Abuse",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F19",
    "icdSpecificCode": "F19.20",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "Urine drug screen",
      "CBC",
      "LFTs (ALT, AST, GGT)",
      "BMP",
      "Hepatitis B & C serology",
      "HIV",
      "PT/aPTT"
    ]
  },
  {
    "name": "Joint Effusion",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M25",
    "icdSpecificCode": "M25.40",
    "doctor": "Orthopedic specialist",
    "bodyPart": "Joint",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Uric Acid",
      "RF",
      "ANA",
      "Synovial fluid analysis (clinical)",
      "Blood culture (if septic)"
    ]
  },
  {
    "name": "Hyperemesis Gravidarum",
    "category": "General / Other",
    "icdCategoryCode": "O21",
    "icdSpecificCode": "O21.0",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "Î²-hCG",
      "BMP (Na, K, Cl, HCO3, Creatinine)",
      "CBC",
      "TSH",
      "LFTs",
      "Urinalysis",
      "Amylase/Lipase"
    ]
  },
  {
    "name": "Fracture Of The Arm",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S52",
    "icdSpecificCode": "S52.9",
    "doctor": "Orthopedic surgeon",
    "bodyPart": "Arm bones",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Calcium",
      "Phosphorus",
      "Vitamin D",
      "ALP",
      "Blood type & crossmatch (if significant blood loss)"
    ]
  },
  {
    "name": "Pain Disorder Affecting The Neck",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M54",
    "icdSpecificCode": "M54.2",
    "doctor": "Neurologist / Orthopedic specialist",
    "bodyPart": "Neck",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "ALP",
      "Fasting Glucose",
      "TSH"
    ]
  },
  {
    "name": "Sinus Bradycardia",
    "category": "Cardiovascular",
    "icdCategoryCode": "R00",
    "icdSpecificCode": "R00.1",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "TSH",
      "BMP (K, Ca, Mg)",
      "Digoxin level (if applicable)",
      "Troponin",
      "CBC",
      "ECG (clinical)"
    ]
  },
  {
    "name": "Lymphedema",
    "category": "Hematological",
    "icdCategoryCode": "I89",
    "icdSpecificCode": "I89.0",
    "doctor": "Vascular Specialist",
    "bodyPart": "Lymphatic System",
    "recommendedTests": [
      "CBC",
      "Total Protein / Albumin",
      "LFTs",
      "TSH",
      "Urinalysis (protein); Imaging (clinical)"
    ]
  },
  {
    "name": "Drug Abuse (Opioids)",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F11",
    "icdSpecificCode": "F11.20",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "Urine drug screen",
      "CBC",
      "LFTs",
      "BMP",
      "Hepatitis B & C",
      "HIV",
      "CRP",
      "PT/aPTT"
    ]
  },
  {
    "name": "Idiopathic Absence Of Menstruation",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "N91",
    "icdSpecificCode": "N91.2",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "Î²-hCG",
      "FSH",
      "LH",
      "Prolactin",
      "TSH",
      "Estradiol",
      "Testosterone",
      "CBC",
      "BMP"
    ]
  },
  {
    "name": "Chronic Glaucoma",
    "category": "Ophthalmology",
    "icdCategoryCode": "H40",
    "icdSpecificCode": "H40.10",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "IOP measurement (clinical)",
      "Visual field testing (clinical)",
      "Cortisol"
    ]
  },
  {
    "name": "Kidney Stone",
    "category": "Renal / Urological",
    "icdCategoryCode": "N20",
    "icdSpecificCode": "N20.0",
    "doctor": "Urologist",
    "bodyPart": "Kidney",
    "recommendedTests": [
      "BMP (Creatinine, BUN, Ca, K)",
      "Uric Acid",
      "Urinalysis (hematuria, crystals)",
      "24h Urine Calcium & Oxalate",
      "PTH",
      "Vitamin D"
    ]
  },
  {
    "name": "Acute Kidney Injury",
    "category": "Renal / Urological",
    "icdCategoryCode": "N17",
    "icdSpecificCode": "N17.9",
    "doctor": "Nephrologist",
    "bodyPart": "Kidney",
    "recommendedTests": [
      "BMP (Creatinine, BUN, Na, K, HCO3)",
      "eGFR",
      "Urinalysis (protein, casts)",
      "CBC",
      "Uric Acid",
      "Phosphorus",
      "Magnesium",
      "ABG"
    ]
  },
  {
    "name": "Oral Mucosal Lesion",
    "category": "General / Other",
    "icdCategoryCode": "K13",
    "icdSpecificCode": "K13.70",
    "doctor": "Dentist / Oral surgeon",
    "bodyPart": "Oral cavity",
    "recommendedTests": [
      "CBC",
      "Vitamin B12",
      "Folate",
      "Iron / Ferritin",
      "Fasting Glucose",
      "HIV (CD4 count); Biopsy (clinical)"
    ]
  },
  {
    "name": "Otitis Media",
    "category": "ENT",
    "icdCategoryCode": "H66",
    "icdSpecificCode": "H66.90",
    "doctor": "ENT Specialist",
    "bodyPart": "Ear",
    "recommendedTests": [
      "CBC",
      "CRP; Tympanometry (clinical); Culture (clinical if resistant)"
    ]
  },
  {
    "name": "Hypovolemia",
    "category": "General / Other",
    "icdCategoryCode": "E86",
    "icdSpecificCode": "E86.1",
    "doctor": "Emergency physician",
    "bodyPart": "Blood volume",
    "recommendedTests": [
      "BMP (Na, K, Creatinine, BUN, HCO3)",
      "CBC (Hematocrit/Hemoglobin)",
      "Serum Osmolality",
      "Lactate",
      "Urinalysis"
    ]
  },
  {
    "name": "Urge Incontinence",
    "category": "General / Other",
    "icdCategoryCode": "N39",
    "icdSpecificCode": "N39.41",
    "doctor": "Urologist",
    "bodyPart": "Bladder",
    "recommendedTests": [
      "Urinalysis",
      "Urine culture",
      "Fasting Glucose / HbA1c",
      "BMP (Creatinine)",
      "TSH",
      "Urodynamics (clinical)"
    ]
  },
  {
    "name": "Osteoarthritis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M19",
    "icdSpecificCode": "M19.90",
    "doctor": "Rheumatologist / Orthopedic specialist",
    "bodyPart": "Joints",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Uric Acid",
      "Calcium",
      "Vitamin D",
      "ALP",
      "RF (to rule out RA)",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Choledocholithiasis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K80",
    "icdSpecificCode": "K80.50",
    "doctor": "Gastroenterologist / Surgeon",
    "bodyPart": "Bile duct",
    "recommendedTests": [
      "LFTs (ALP, GGT, Bilirubin total & direct, ALT, AST)",
      "CBC",
      "Amylase",
      "Lipase",
      "BMP",
      "PT/aPTT"
    ]
  },
  {
    "name": "Diabetic Peripheral Neuropathy",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "E11",
    "icdSpecificCode": "E11.40",
    "doctor": "Neurologist",
    "bodyPart": "Peripheral Nerves",
    "recommendedTests": [
      "HbA1c",
      "Fasting Glucose",
      "BMP (Creatinine)",
      "Vitamin B12",
      "TSH",
      "CBC",
      "Lipid Panel",
      "Urinalysis"
    ]
  },
  {
    "name": "Bipolar Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F31",
    "icdSpecificCode": "F31.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Lithium level",
      "Valproic acid level",
      "Fasting Glucose",
      "Lipid Panel",
      "LFTs",
      "Carbamazepine level"
    ]
  },
  {
    "name": "Balanitis",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "N48",
    "icdSpecificCode": "N48.1",
    "doctor": "Urologist",
    "bodyPart": "Penis",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "STI panel (STD screen)",
      "Culture (clinical)",
      "HIV"
    ]
  },
  {
    "name": "Ischemic Heart Disease",
    "category": "Cardiovascular",
    "icdCategoryCode": "I25",
    "icdSpecificCode": "I25.10",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "Troponin I & T",
      "CK-MB",
      "BNP",
      "Lipid Panel",
      "Fasting Glucose",
      "HbA1c",
      "CBC",
      "BMP",
      "PT/aPTT",
      "ECG (clinical)"
    ]
  },
  {
    "name": "Benign Vaginal Discharge (Leukorrhea)",
    "category": "Musculoskeletal",
    "icdCategoryCode": "N89",
    "icdSpecificCode": "N89.8",
    "doctor": "Gynecologist",
    "bodyPart": "Vagina",
    "recommendedTests": [
      "Vaginal pH / microscopy (clinical)",
      "Fasting Glucose / HbA1c",
      "STI panel",
      "CBC"
    ]
  },
  {
    "name": "Pleural Effusion",
    "category": "Respiratory",
    "icdCategoryCode": "J90",
    "icdSpecificCode": "J90",
    "doctor": "Pulmonologist",
    "bodyPart": "Pleural space",
    "recommendedTests": [
      "CBC",
      "BMP",
      "LFTs",
      "Total Protein / Albumin",
      "LDH",
      "BNP",
      "Pleural fluid analysis (clinical)",
      "D-dimer"
    ]
  },
  {
    "name": "Onychomycosis",
    "category": "General / Other",
    "icdCategoryCode": "B35",
    "icdSpecificCode": "B35.1",
    "doctor": "Dermatologist",
    "bodyPart": "Nails",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "HIV; KOH prep / culture (clinical)"
    ]
  },
  {
    "name": "Aortic Valve Disease",
    "category": "Cardiovascular",
    "icdCategoryCode": "I35",
    "icdSpecificCode": "I35.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart (aortic valve)",
    "recommendedTests": [
      "CBC",
      "BNP/NT-proBNP",
      "Troponin",
      "Lipid Panel",
      "BMP",
      "Fasting Glucose",
      "HbA1c",
      "PT/aPTT",
      "Echocardiography (clinical)"
    ]
  },
  {
    "name": "Gastritis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K29",
    "icdSpecificCode": "K29.70",
    "doctor": "Gastroenterologist",
    "bodyPart": "Stomach lining",
    "recommendedTests": [
      "CBC",
      "H. pylori serology/breath test (clinical)",
      "LFTs",
      "Amylase",
      "Fasting Glucose",
      "Iron / Ferritin",
      "Vitamin B12"
    ]
  },
  {
    "name": "Pelvic Inflammatory Disease",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N73",
    "icdSpecificCode": "N73.9",
    "doctor": "Gynecologist",
    "bodyPart": "Pelvis",
    "recommendedTests": [
      "CBC",
      "CRP",
      "ESR",
      "STI panel (Gonorrhea/Chlamydia)",
      "Î²-hCG",
      "Urinalysis",
      "Vaginal culture (clinical)"
    ]
  },
  {
    "name": "Alcohol Abuse",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F10",
    "icdSpecificCode": "F10.20",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC (MCV â€” macrocytosis)",
      "LFTs (AST, ALT, GGT, ALP, Bilirubin)",
      "BMP",
      "Uric Acid",
      "Triglycerides",
      "PT/INR",
      "Vitamin B12",
      "Folate",
      "Magnesium",
      "Ethanol level"
    ]
  },
  {
    "name": "Uterine Fibroids",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "D25",
    "icdSpecificCode": "D25.9",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "CBC (Hemoglobin â€” anemia)",
      "Iron / Ferritin",
      "Î²-hCG",
      "TSH",
      "FSH",
      "LH",
      "CA-125 (to rule out malignancy)",
      "PT/aPTT"
    ]
  },
  {
    "name": "Fracture Of The Facial Bones",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S02",
    "icdSpecificCode": "S02.9",
    "doctor": "Oral surgeon",
    "bodyPart": "Face",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Calcium",
      "PT/aPTT",
      "Blood type & crossmatch; CT imaging (clinical)"
    ]
  },
  {
    "name": "Postpartum Depression",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F53",
    "icdSpecificCode": "F53.0",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Fasting Glucose",
      "Vitamin B12",
      "Folate",
      "Ferritin; primarily clinical/psychiatric diagnosis"
    ]
  },
  {
    "name": "Urinary Tract Obstruction",
    "category": "Renal / Urological",
    "icdCategoryCode": "N13",
    "icdSpecificCode": "N13.9",
    "doctor": "Urologist",
    "bodyPart": "Urinary tract",
    "recommendedTests": [
      "BMP (Creatinine, BUN, K)",
      "eGFR",
      "CBC",
      "Urinalysis",
      "PSA (male)",
      "Î²-hCG (female)",
      "Urine culture"
    ]
  },
  {
    "name": "Ankylosing Spondylitis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M45",
    "icdSpecificCode": "M45.9",
    "doctor": "Rheumatologist",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "HLA-B27 (clinical)",
      "ALP",
      "Calcium",
      "Vitamin D",
      "RF",
      "ANA"
    ]
  },
  {
    "name": "Gallstone",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K80",
    "icdSpecificCode": "K80.20",
    "doctor": "Gastroenterologist",
    "bodyPart": "Gallbladder",
    "recommendedTests": [
      "LFTs (ALP, GGT, Bilirubin total & direct, ALT, AST)",
      "CBC",
      "Amylase",
      "Lipase",
      "BMP",
      "Lipid Panel"
    ]
  },
  {
    "name": "Tooth Disorder",
    "category": "General / Other",
    "icdCategoryCode": "K08",
    "icdSpecificCode": "K08.9",
    "doctor": "Dentist",
    "bodyPart": "Teeth",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "Calcium",
      "Phosphorus",
      "Vitamin D; Dental X-ray (clinical)"
    ]
  },
  {
    "name": "Skin Cancer",
    "category": "Dermatology",
    "icdCategoryCode": "C44",
    "icdSpecificCode": "C44.90",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC",
      "LFTs (metastasis screen)",
      "LDH",
      "Calcium",
      "Biopsy (clinical); No specific blood tumor marker"
    ]
  },
  {
    "name": "Eustachian Tube Dysfunction (Ear Disorder)",
    "category": "ENT",
    "icdCategoryCode": "H69",
    "icdSpecificCode": "H69.90",
    "doctor": "ENT specialist",
    "bodyPart": "Eustachian tube",
    "recommendedTests": [
      "CBC",
      "CRP",
      "TSH (if chronic)",
      "IgE (allergic component); Tympanometry (clinical)"
    ]
  },
  {
    "name": "Pain After An Operation",
    "category": "General / Other",
    "icdCategoryCode": "G89",
    "icdSpecificCode": "G89.29",
    "doctor": "Surgeon / Anesthesiologist",
    "bodyPart": "Surgical site",
    "recommendedTests": [
      "CBC",
      "CRP",
      "BMP",
      "PT/aPTT",
      "Wound culture (clinical if infection suspected)"
    ]
  },
  {
    "name": "Intracerebral Hemorrhage",
    "category": "Hematological",
    "icdCategoryCode": "I61",
    "icdSpecificCode": "I61.9",
    "doctor": "Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "PT/aPTT/INR",
      "BMP",
      "Fasting Glucose",
      "Lipid Panel",
      "Platelet count",
      "Blood type & crossmatch",
      "CT head (clinical)"
    ]
  },
  {
    "name": "Contact Dermatitis",
    "category": "Dermatology",
    "icdCategoryCode": "L23",
    "icdSpecificCode": "L23.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "IgE (total & specific)",
      "CBC with eosinophils",
      "Fasting Glucose; Patch test (clinical)"
    ]
  },
  {
    "name": "Psoriasis",
    "category": "Dermatology",
    "icdCategoryCode": "L40",
    "icdSpecificCode": "L40.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Uric Acid",
      "Lipid Panel",
      "Fasting Glucose",
      "LFTs",
      "RF (rule out psoriatic arthritis)"
    ]
  },
  {
    "name": "Cataract",
    "category": "Ophthalmology",
    "icdCategoryCode": "H26",
    "icdSpecificCode": "H26.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "Calcium",
      "TSH; primarily ophthalmic clinical diagnosis"
    ]
  },
  {
    "name": "Dermatitis Due To Sun Exposure",
    "category": "Dermatology",
    "icdCategoryCode": "L57",
    "icdSpecificCode": "L57.8",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "Vitamin D (25-OH)",
      "ANA (SLE screen)",
      "CBC; primarily clinical"
    ]
  },
  {
    "name": "Acute Sinusitis",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J01",
    "icdSpecificCode": "J01.90",
    "doctor": "ENT Specialist",
    "bodyPart": "Sinus",
    "recommendedTests": [
      "CBC",
      "CRP",
      "IgE (if allergic); Culture (clinical if chronic/resistant); Sinus X-ray/CT (clinical)"
    ]
  },
  {
    "name": "Pulmonary Hypertension",
    "category": "Respiratory",
    "icdCategoryCode": "I27",
    "icdSpecificCode": "I27.20",
    "doctor": "Pulmonologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "CBC",
      "BNP/NT-proBNP",
      "ABG",
      "LFTs",
      "TSH",
      "ANA",
      "Anti-Scl-70",
      "ESR",
      "CRP",
      "Echocardiography (clinical)"
    ]
  },
  {
    "name": "Bladder Disorder",
    "category": "Renal / Urological",
    "icdCategoryCode": "N32",
    "icdSpecificCode": "N32.9",
    "doctor": "Urologist",
    "bodyPart": "Bladder",
    "recommendedTests": [
      "Urinalysis",
      "Urine culture",
      "CBC",
      "BMP (Creatinine)",
      "PSA (males)",
      "Î²-hCG",
      "Urine cytology (clinical)"
    ]
  },
  {
    "name": "White Blood Cell Disease",
    "category": "Hematological",
    "icdCategoryCode": "C95",
    "icdSpecificCode": "C95.90",
    "doctor": "Hematologist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "CBC with differential",
      "Blood smear",
      "LDH",
      "Uric Acid",
      "LFTs",
      "BMP",
      "Bone marrow biopsy (clinical)",
      "Flow cytometry (clinical)"
    ]
  },
  {
    "name": "Pelvic Organ Prolapse",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N81",
    "icdSpecificCode": "N81.9",
    "doctor": "Gynecologist",
    "bodyPart": "Pelvic organs",
    "recommendedTests": [
      "CBC",
      "Urinalysis",
      "TSH",
      "FSH/LH (menopausal status)",
      "Î²-hCG; Urodynamics (clinical)"
    ]
  },
  {
    "name": "Conduct Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F91",
    "icdSpecificCode": "F91.1",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Lead level",
      "Fasting Glucose; primarily behavioral/psychiatric diagnosis"
    ]
  },
  {
    "name": "Pulmonary Congestion",
    "category": "Respiratory",
    "icdCategoryCode": "J81",
    "icdSpecificCode": "J81.1",
    "doctor": "Cardiologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "BNP/NT-proBNP",
      "CBC",
      "BMP",
      "Troponin",
      "ABG",
      "LFTs",
      "Albumin; CXR (clinical)"
    ]
  },
  {
    "name": "Mitral Valve Disease",
    "category": "Cardiovascular",
    "icdCategoryCode": "I05",
    "icdSpecificCode": "I05.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart valve",
    "recommendedTests": [
      "CBC",
      "BNP/NT-proBNP",
      "Troponin",
      "BMP",
      "Lipid Panel",
      "PT/aPTT",
      "LFTs",
      "ESR",
      "CRP",
      "Echocardiography (clinical)"
    ]
  },
  {
    "name": "Injury To The Face",
    "category": "General / Other",
    "icdCategoryCode": "S09",
    "icdSpecificCode": "S09.90",
    "doctor": "Emergency Physician",
    "bodyPart": "Face",
    "recommendedTests": [
      "CBC",
      "BMP",
      "PT/aPTT",
      "Blood type & crossmatch; CT facial bones (clinical)"
    ]
  },
  {
    "name": "Epididymitis",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "N45",
    "icdSpecificCode": "N45.1",
    "doctor": "Urologist",
    "bodyPart": "Testicle",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Urinalysis",
      "Urine culture",
      "STI panel (Gonorrhea/Chlamydia)",
      "Î²-hCG (rule out torsion)",
      "PSA"
    ]
  },
  {
    "name": "Endometriosis",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N80",
    "icdSpecificCode": "N80.9",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus / pelvic area",
    "recommendedTests": [
      "CBC",
      "CA-125",
      "Î²-hCG",
      "ESR",
      "CRP",
      "TSH",
      "FSH/LH; Laparoscopy (definitive â€” clinical)"
    ]
  },
  {
    "name": "Herpangina",
    "category": "Cardiovascular",
    "icdCategoryCode": "B08",
    "icdSpecificCode": "B08.5",
    "doctor": "ENT Specialist",
    "bodyPart": "Throat",
    "recommendedTests": [
      "CBC with differential (lymphocytosis)",
      "CRP; Viral culture/PCR (clinical); primarily clinical diagnosis"
    ]
  },
  {
    "name": "Hypoglycemia",
    "category": "Endocrine / Metabolic",
    "icdCategoryCode": "E16",
    "icdSpecificCode": "E16.0",
    "doctor": "Endocrinologist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "Fasting Glucose",
      "Insulin level",
      "C-peptide",
      "BMP",
      "Cortisol",
      "TSH",
      "HbA1c",
      "LFTs"
    ]
  },
  {
    "name": "Acute Pancreatitis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K85",
    "icdSpecificCode": "K85.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Pancreas",
    "recommendedTests": [
      "Amylase",
      "Lipase",
      "CBC",
      "BMP (Ca, Glucose, Creatinine)",
      "LFTs (Bilirubin, ALP, ALT, AST)",
      "Triglycerides",
      "Albumin",
      "PT/aPTT",
      "LDH",
      "CRP"
    ]
  },
  {
    "name": "Infectious Gastroenteritis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "A09",
    "icdSpecificCode": "A09",
    "doctor": "Gastroenterologist",
    "bodyPart": "Stomach / intestines",
    "recommendedTests": [
      "CBC",
      "BMP (Na, K, Creatinine â€” dehydration)",
      "CRP",
      "Stool culture (clinical)",
      "Blood culture (if systemic)",
      "Fecal WBC"
    ]
  },
  {
    "name": "Marijuana Abuse",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F12",
    "icdSpecificCode": "F12.20",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "Urine drug screen",
      "CBC",
      "LFTs",
      "BMP",
      "TSH",
      "Fasting Glucose",
      "Lipid Panel; primarily clinical"
    ]
  },
  {
    "name": "Bursitis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M71",
    "icdSpecificCode": "M71.9",
    "doctor": "Orthopedic",
    "bodyPart": "Joint",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Uric Acid",
      "RF",
      "Fasting Glucose",
      "Synovial fluid analysis (clinical)"
    ]
  },
  {
    "name": "Injury To The Leg",
    "category": "General / Other",
    "icdCategoryCode": "S89",
    "icdSpecificCode": "S89.90",
    "doctor": "Orthopedic surgeon",
    "bodyPart": "Leg",
    "recommendedTests": [
      "CBC",
      "BMP",
      "CK (muscle injury)",
      "PT/aPTT",
      "Blood type & crossmatch",
      "D-dimer (DVT risk)"
    ]
  },
  {
    "name": "Benign Prostatic Hyperplasia (Bph)",
    "category": "Urology / Men's Health",
    "icdCategoryCode": "N40",
    "icdSpecificCode": "N40.1",
    "doctor": "Urologist",
    "bodyPart": "Prostate",
    "recommendedTests": [
      "PSA",
      "Urinalysis",
      "Urine culture",
      "BMP (Creatinine)",
      "CBC",
      "Fasting Glucose / HbA1c",
      "Testosterone"
    ]
  },
  {
    "name": "Obstructive Sleep Apnea (Osa)",
    "category": "Respiratory",
    "icdCategoryCode": "G47",
    "icdSpecificCode": "G47.33",
    "doctor": "Pulmonologist",
    "bodyPart": "Airway",
    "recommendedTests": [
      "CBC (polycythemia)",
      "TSH",
      "Fasting Glucose / HbA1c",
      "ABG",
      "Lipid Panel",
      "BMP; Polysomnography (clinical)"
    ]
  },
  {
    "name": "Concussion",
    "category": "Neurological",
    "icdCategoryCode": "S09",
    "icdSpecificCode": "S09.90",
    "doctor": "Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Glucose; S100B protein (clinical); primarily clinical/neurological diagnosis"
    ]
  },
  {
    "name": "Vulvodynia",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N94",
    "icdSpecificCode": "N94.819",
    "doctor": "Gynecologist",
    "bodyPart": "Vulva",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "STI panel",
      "Vaginal culture (clinical)",
      "ANA",
      "TSH"
    ]
  },
  {
    "name": "Complex Regional Pain Syndrome",
    "category": "Neurological",
    "icdCategoryCode": "G90",
    "icdSpecificCode": "G90.50",
    "doctor": "Neurologist",
    "bodyPart": "Limb",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "BMP",
      "Calcium",
      "Vitamin D; Bone scan (clinical); mainly clinical diagnosis"
    ]
  },
  {
    "name": "Spondylosis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M47",
    "icdSpecificCode": "M47.816",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Phosphorus",
      "Vitamin D",
      "ALP",
      "Uric Acid"
    ]
  },
  {
    "name": "Injury To The Arm",
    "category": "General / Other",
    "icdCategoryCode": "S49",
    "icdSpecificCode": "S49.90",
    "doctor": "Orthopedic",
    "bodyPart": "Arm",
    "recommendedTests": [
      "CBC",
      "BMP",
      "CK (muscle injury)",
      "PT/aPTT",
      "Blood type & crossmatch",
      "D-dimer (if vascular injury)"
    ]
  },
  {
    "name": "Gout",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M10",
    "icdSpecificCode": "M10.9",
    "doctor": "Rheumatologist",
    "bodyPart": "Joint",
    "recommendedTests": [
      "Uric Acid",
      "CBC",
      "BMP (Creatinine, BUN)",
      "ESR",
      "CRP",
      "Synovial fluid (clinical)",
      "Lipid Panel",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Gastrointestinal Hemorrhage",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K92",
    "icdSpecificCode": "K92.2",
    "doctor": "Gastroenterologist",
    "bodyPart": "GI Tract",
    "recommendedTests": [
      "CBC (Hemoglobin, Hematocrit)",
      "BMP",
      "PT/aPTT/INR",
      "LFTs",
      "BUN/Creatinine ratio",
      "Blood type & crossmatch",
      "LDH"
    ]
  },
  {
    "name": "Liver Disease",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K76",
    "icdSpecificCode": "K76.9",
    "doctor": "Hepatologist",
    "bodyPart": "Liver",
    "recommendedTests": [
      "LFTs (ALT, AST, ALP, GGT, Bilirubin total & direct)",
      "Albumin",
      "Total Protein",
      "PT/INR",
      "CBC",
      "BMP",
      "Ammonia",
      "AFP",
      "Hepatitis B & C serology"
    ]
  },
  {
    "name": "Arthritis Of The Hip",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M16",
    "icdSpecificCode": "M16.9",
    "doctor": "Orthopedic",
    "bodyPart": "Hip",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Uric Acid",
      "RF",
      "ANA",
      "Calcium",
      "Vitamin D",
      "ALP",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Conjunctivitis Due To Allergy",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "H10",
    "icdSpecificCode": "H10.10",
    "doctor": "Ophthalmologist",
    "bodyPart": "Conjunctiva",
    "recommendedTests": [
      "IgE (total & specific allergen)",
      "CBC with eosinophils; Skin prick test (clinical)"
    ]
  },
  {
    "name": "Dental Caries",
    "category": "General / Other",
    "icdCategoryCode": "K02",
    "icdSpecificCode": "K02.9",
    "doctor": "Dentist",
    "bodyPart": "Teeth",
    "recommendedTests": [
      "Fasting Glucose / HbA1c; Calcium",
      "Phosphorus",
      "Vitamin D (if nutritional deficiency suspected); primarily clinical/dental"
    ]
  },
  {
    "name": "Peripheral Nerve Disorder",
    "category": "General / Other",
    "icdCategoryCode": "G64",
    "icdSpecificCode": "G64",
    "doctor": "Neurologist",
    "bodyPart": "Peripheral Nerves",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "Vitamin B12",
      "TSH",
      "CBC",
      "BMP",
      "ESR",
      "CRP",
      "ANA",
      "RF",
      "Electromyography (clinical)"
    ]
  },
  {
    "name": "Anxiety",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F41",
    "icdSpecificCode": "F41.1",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP (Ca, Mg)",
      "Fasting Glucose",
      "Cortisol",
      "Urine catecholamines; primarily clinical/psychiatric"
    ]
  },
  {
    "name": "Esophagitis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K20",
    "icdSpecificCode": "K20.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Esophagus",
    "recommendedTests": [
      "CBC",
      "Fasting Glucose / HbA1c (if Candida)",
      "IgE (if eosinophilic)",
      "ALT",
      "AST; Endoscopy (clinical)"
    ]
  },
  {
    "name": "Cholecystitis",
    "category": "Renal / Urological",
    "icdCategoryCode": "K81",
    "icdSpecificCode": "K81.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Gallbladder",
    "recommendedTests": [
      "CBC",
      "LFTs (ALP, GGT, Bilirubin, ALT, AST)",
      "Amylase",
      "Lipase",
      "BMP",
      "CRP",
      "Lipid Panel",
      "Blood culture (if septic)"
    ]
  },
  {
    "name": "Acute Bronchiolitis",
    "category": "Respiratory",
    "icdCategoryCode": "J21",
    "icdSpecificCode": "J21.9",
    "doctor": "Pulmonologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "CBC",
      "CRP",
      "ABG (if severe respiratory distress)",
      "RSV test (clinical); primarily clinical"
    ]
  },
  {
    "name": "Strep Throat",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J02",
    "icdSpecificCode": "J02.0",
    "doctor": "ENT Specialist",
    "bodyPart": "Throat",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Rapid strep test / Throat culture (clinical)",
      "ASO titer (if complications suspected)"
    ]
  },
  {
    "name": "Sprain Or Strain",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S39",
    "icdSpecificCode": "S39.012",
    "doctor": "Orthopedic",
    "bodyPart": "Muscle/Joint",
    "recommendedTests": [
      "CK (if severe muscle injury)",
      "CBC; primarily clinical; X-ray (clinical to rule out fracture)"
    ]
  },
  {
    "name": "Nose Disorder",
    "category": "General / Other",
    "icdCategoryCode": "J31",
    "icdSpecificCode": "J31.0",
    "doctor": "ENT Specialist",
    "bodyPart": "Nose",
    "recommendedTests": [
      "CBC",
      "IgE (allergic rhinitis)",
      "CRP",
      "TSH; Culture (clinical); Endoscopy (clinical)"
    ]
  },
  {
    "name": "Vaginal Cyst",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N89",
    "icdSpecificCode": "N89.8",
    "doctor": "Gynecologist",
    "bodyPart": "Vagina",
    "recommendedTests": [
      "CBC",
      "Fasting Glucose",
      "STI panel; Biopsy/culture (clinical)"
    ]
  },
  {
    "name": "Diverticulitis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K57",
    "icdSpecificCode": "K57.32",
    "doctor": "Gastroenterologist",
    "bodyPart": "Colon",
    "recommendedTests": [
      "CBC",
      "CRP",
      "BMP",
      "Amylase/Lipase",
      "Blood culture (if systemic)",
      "CT abdomen (clinical)"
    ]
  },
  {
    "name": "Fungal Infection Of The Hair",
    "category": "Dermatology",
    "icdCategoryCode": "B35",
    "icdSpecificCode": "B35.0",
    "doctor": "Dermatologist",
    "bodyPart": "Scalp",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "HIV (if extensive)",
      "IgE; KOH prep / culture (clinical)"
    ]
  },
  {
    "name": "Pneumonia",
    "category": "Respiratory",
    "icdCategoryCode": "J18",
    "icdSpecificCode": "J18.9",
    "doctor": "Pulmonologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Procalcitonin",
      "BMP",
      "LDH",
      "ABG",
      "Blood cultures",
      "Sputum culture (clinical)",
      "Urinary Legionella antigen (clinical)"
    ]
  },
  {
    "name": "Spontaneous Abortion",
    "category": "General / Other",
    "icdCategoryCode": "O03",
    "icdSpecificCode": "O03.9",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "Î²-hCG (serial)",
      "CBC",
      "Blood type & Rh",
      "PT/aPTT",
      "Progesterone",
      "TSH",
      "ANA",
      "Antiphospholipid antibodies"
    ]
  },
  {
    "name": "Abdominal Hernia",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K46",
    "icdSpecificCode": "K46.9",
    "doctor": "General surgeon",
    "bodyPart": "Abdomen",
    "recommendedTests": [
      "CBC",
      "BMP",
      "Amylase/Lipase (if bowel involved); primarily clinical/surgical"
    ]
  },
  {
    "name": "Alcohol Withdrawal",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F10",
    "icdSpecificCode": "F10.239",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC (MCV)",
      "LFTs (AST, ALT, GGT)",
      "BMP (Mg, K, Na)",
      "Ethanol level",
      "PT/INR",
      "Fasting Glucose",
      "Thiamine (B1)",
      "Folate"
    ]
  },
  {
    "name": "Allergy",
    "category": "Allergy / Immunology",
    "icdCategoryCode": "T78",
    "icdSpecificCode": "T78.40",
    "doctor": "Allergist",
    "bodyPart": "Skin/Respiratory",
    "recommendedTests": [
      "IgE (total & specific allergen)",
      "CBC with eosinophils",
      "Skin prick test (clinical)",
      "ESR",
      "CRP"
    ]
  },
  {
    "name": "Autism",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F84",
    "icdSpecificCode": "F84.0",
    "doctor": "Psychiatrist / Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Lead level",
      "Genetic/chromosomal testing (clinical)",
      "Metabolic screen; primarily clinical/developmental"
    ]
  },
  {
    "name": "Bell Palsy",
    "category": "General / Other",
    "icdCategoryCode": "G51",
    "icdSpecificCode": "G51.0",
    "doctor": "Neurologist",
    "bodyPart": "Facial nerve",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Fasting Glucose / HbA1c",
      "Lyme serology",
      "VZV/HSV serology",
      "TSH"
    ]
  },
  {
    "name": "Breast Infection (Mastitis)",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N61",
    "icdSpecificCode": "N61.0",
    "doctor": "Gynecologist / General surgeon",
    "bodyPart": "Breast",
    "recommendedTests": [
      "CBC",
      "CRP",
      "Blood culture (if systemic)",
      "Fasting Glucose / HbA1c",
      "Breast milk culture (clinical)"
    ]
  },
  {
    "name": "Chronic Obstructive Pulmonary Disease (Copd)",
    "category": "Respiratory",
    "icdCategoryCode": "J44",
    "icdSpecificCode": "J44.1",
    "doctor": "Pulmonologist",
    "bodyPart": "Lungs",
    "recommendedTests": [
      "CBC (polycythemia)",
      "ABG (pH, PO2, PCO2, HCO3)",
      "Alpha-1 antitrypsin level",
      "Spirometry (clinical)",
      "CXR (clinical)",
      "BMP"
    ]
  },
  {
    "name": "Chronic Pain Disorder",
    "category": "Neurological",
    "icdCategoryCode": "G89",
    "icdSpecificCode": "G89.29",
    "doctor": "Neurologist",
    "bodyPart": "Body",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "BMP",
      "TSH",
      "Fasting Glucose",
      "Vitamin D",
      "Vitamin B12",
      "Cortisol"
    ]
  },
  {
    "name": "Chronic Sinusitis",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J32",
    "icdSpecificCode": "J32.9",
    "doctor": "ENT Specialist",
    "bodyPart": "Sinus",
    "recommendedTests": [
      "CBC",
      "CRP",
      "IgE",
      "IgA (immune deficiency)",
      "Allergy testing (clinical); CT sinuses (clinical)"
    ]
  },
  {
    "name": "Corneal Disorder",
    "category": "Ophthalmology",
    "icdCategoryCode": "H18",
    "icdSpecificCode": "H18.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "ANA (autoimmune)",
      "Vitamin A; Slit lamp exam (clinical)"
    ]
  },
  {
    "name": "Delirium",
    "category": "General / Other",
    "icdCategoryCode": "F05",
    "icdSpecificCode": "F05",
    "doctor": "Psychiatrist / Neurologist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP (Na, K, Creatinine, Glucose)",
      "LFTs",
      "Ammonia",
      "TSH",
      "Urinalysis",
      "Blood cultures",
      "ABG",
      "Vitamin B12",
      "Folate"
    ]
  },
  {
    "name": "Depression",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F32",
    "icdSpecificCode": "F32.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Vitamin D",
      "Vitamin B12",
      "Folate",
      "Fasting Glucose",
      "Cortisol; primarily clinical/psychiatric"
    ]
  },
  {
    "name": "Deviated Nasal Septum",
    "category": "Infectious / ENT",
    "icdCategoryCode": "J34",
    "icdSpecificCode": "J34.2",
    "doctor": "ENT Specialist",
    "bodyPart": "Nose",
    "recommendedTests": [
      "No specific blood tests; CBC",
      "IgE (if allergic); CT sinuses (clinical)"
    ]
  },
  {
    "name": "Diverticulosis",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K57",
    "icdSpecificCode": "K57.30",
    "doctor": "Gastroenterologist",
    "bodyPart": "Colon",
    "recommendedTests": [
      "CBC",
      "CRP",
      "BMP; Colonoscopy (clinical); Stool occult blood (clinical)"
    ]
  },
  {
    "name": "Drug Reaction",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "T88",
    "icdSpecificCode": "T88.7",
    "doctor": "Allergist",
    "bodyPart": "Skin/Body",
    "recommendedTests": [
      "CBC (eosinophils)",
      "LFTs",
      "BMP (Creatinine)",
      "Urinalysis",
      "CRP",
      "Drug-specific levels (e.g. Lithium, Digoxin)",
      "IgE"
    ]
  },
  {
    "name": "Dysthymic Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F34",
    "icdSpecificCode": "F34.1",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "Vitamin B12",
      "Folate",
      "Vitamin D",
      "BMP",
      "Fasting Glucose; primarily clinical/psychiatric"
    ]
  },
  {
    "name": "Ear Wax Impaction",
    "category": "ENT",
    "icdCategoryCode": "H61",
    "icdSpecificCode": "H61.20",
    "doctor": "ENT Specialist",
    "bodyPart": "Ear",
    "recommendedTests": [
      "No blood tests required; Otoscopy (clinical)"
    ]
  },
  {
    "name": "Eating Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F50",
    "icdSpecificCode": "F50.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "CBC",
      "BMP (Na, K, Cl, HCO3, Mg)",
      "Glucose",
      "Albumin / Total Protein",
      "Prealbumin",
      "Phosphorus",
      "TSH",
      "ECG (clinical â€” QT prolongation)"
    ]
  },
  {
    "name": "Eczema",
    "category": "Dermatology",
    "icdCategoryCode": "L20",
    "icdSpecificCode": "L20.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "IgE (total & specific)",
      "CBC with eosinophils",
      "Skin prick/patch test (clinical)",
      "Fasting Glucose",
      "CRP"
    ]
  },
  {
    "name": "Eye Alignment Disorder",
    "category": "Ophthalmology",
    "icdCategoryCode": "H50",
    "icdSpecificCode": "H50.9",
    "doctor": "Ophthalmologist",
    "bodyPart": "Eye",
    "recommendedTests": [
      "TSH (thyroid eye disease)",
      "CBC",
      "Fasting Glucose; MRI/CT orbit (clinical)"
    ]
  },
  {
    "name": "Fibromyalgia",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M79",
    "icdSpecificCode": "M79.7",
    "doctor": "Rheumatologist",
    "bodyPart": "Muscle",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "TSH",
      "Vitamin D",
      "Vitamin B12",
      "Fasting Glucose",
      "RF",
      "ANA",
      "Calcium",
      "Phosphorus"
    ]
  },
  {
    "name": "Ganglion Cyst",
    "category": "General / Other",
    "icdCategoryCode": "M67",
    "icdSpecificCode": "M67.40",
    "doctor": "Orthopedic",
    "bodyPart": "Wrist",
    "recommendedTests": [
      "No specific labs required; Ultrasound (clinical); Aspiration (clinical)"
    ]
  },
  {
    "name": "Gastroduodenal Ulcer",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K27",
    "icdSpecificCode": "K27.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Stomach/Duodenum",
    "recommendedTests": [
      "CBC (Hemoglobin)",
      "H. pylori serology/breath test (clinical)",
      "LFTs",
      "Iron/Ferritin",
      "BMP",
      "Gastrin level (if ZE syndrome)",
      "PT/aPTT"
    ]
  },
  {
    "name": "Heart Block",
    "category": "Cardiovascular",
    "icdCategoryCode": "I44",
    "icdSpecificCode": "I44.30",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "BMP (K, Ca, Mg)",
      "TSH",
      "Troponin",
      "Digoxin level",
      "CBC",
      "ECG (clinical)",
      "Lyme serology"
    ]
  },
  {
    "name": "Heart Failure",
    "category": "Cardiovascular",
    "icdCategoryCode": "I50",
    "icdSpecificCode": "I50.9",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "BNP/NT-proBNP",
      "CBC",
      "BMP (Na, K, Creatinine, BUN)",
      "LFTs (hepatic congestion)",
      "Troponin",
      "Lipid Panel",
      "TSH",
      "Urinalysis",
      "ECG (clinical)"
    ]
  },
  {
    "name": "Hiatal Hernia",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K44",
    "icdSpecificCode": "K44.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Stomach",
    "recommendedTests": [
      "CBC (if bleeding)",
      "LFTs",
      "BMP; Endoscopy (clinical); Esophageal pH study (clinical)"
    ]
  },
  {
    "name": "Idiopathic Irregular Menstrual Cycle",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "N92",
    "icdSpecificCode": "N92.6",
    "doctor": "Gynecologist",
    "bodyPart": "Uterus",
    "recommendedTests": [
      "Î²-hCG",
      "FSH",
      "LH",
      "Prolactin",
      "TSH",
      "Estradiol",
      "Testosterone",
      "Progesterone",
      "CBC",
      "DHEA-S"
    ]
  },
  {
    "name": "Ileus",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K56",
    "icdSpecificCode": "K56.7",
    "doctor": "Gastroenterologist / Surgeon",
    "bodyPart": "Intestines",
    "recommendedTests": [
      "BMP (K, Na, Cl, HCO3, Creatinine)",
      "CBC",
      "Amylase/Lipase",
      "Lactate",
      "ABG",
      "Albumin"
    ]
  },
  {
    "name": "Impetigo",
    "category": "Dermatology",
    "icdCategoryCode": "L01",
    "icdSpecificCode": "L01.00",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC",
      "CRP",
      "ASO titer (if strep)",
      "Fasting Glucose / HbA1c; Culture (clinical)"
    ]
  },
  {
    "name": "Inguinal Hernia",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K40",
    "icdSpecificCode": "K40.90",
    "doctor": "Surgeon",
    "bodyPart": "Groin",
    "recommendedTests": [
      "CBC",
      "BMP; primarily clinical/surgical; Ultrasound (clinical)"
    ]
  },
  {
    "name": "Injury To The Shoulder",
    "category": "Musculoskeletal",
    "icdCategoryCode": "S40",
    "icdSpecificCode": "S40.919",
    "doctor": "Orthopedic specialist",
    "bodyPart": "Shoulder",
    "recommendedTests": [
      "CBC",
      "BMP",
      "CK (if muscle injury)",
      "PT/aPTT; X-ray/MRI (clinical)"
    ]
  },
  {
    "name": "Insect Bite",
    "category": "General / Other",
    "icdCategoryCode": "T14",
    "icdSpecificCode": "T14.0",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC (eosinophils)",
      "IgE (if severe allergic)",
      "CRP; Lyme serology (if tick bite); primarily clinical"
    ]
  },
  {
    "name": "Iron Deficiency Anemia",
    "category": "Hematological",
    "icdCategoryCode": "D50",
    "icdSpecificCode": "D50.9",
    "doctor": "Hematologist",
    "bodyPart": "Blood",
    "recommendedTests": [
      "CBC (Hemoglobin, MCV, MCH)",
      "Iron",
      "Ferritin",
      "TIBC",
      "Transferrin saturation",
      "Reticulocyte count",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Labyrinthitis",
    "category": "ENT",
    "icdCategoryCode": "H83",
    "icdSpecificCode": "H83.09",
    "doctor": "ENT specialist",
    "bodyPart": "Inner ear",
    "recommendedTests": [
      "CBC",
      "CRP",
      "ESR",
      "Viral serology (HSV, EBV, CMV)",
      "TSH",
      "Glucose; Audiometry (clinical)"
    ]
  },
  {
    "name": "Lymphadenitis",
    "category": "Hematological",
    "icdCategoryCode": "L04",
    "icdSpecificCode": "L04.9",
    "doctor": "Pediatrician",
    "bodyPart": "Lymph nodes",
    "recommendedTests": [
      "CBC with differential",
      "CRP",
      "ESR",
      "LDH",
      "Blood culture",
      "Monospot (EBV)",
      "Uric Acid; Biopsy (clinical)"
    ]
  },
  {
    "name": "Multiple Sclerosis",
    "category": "Neurological",
    "icdCategoryCode": "G35",
    "icdSpecificCode": "G35",
    "doctor": "Neurologist",
    "bodyPart": "Brain/Spinal Cord",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "ANA",
      "Vitamin B12",
      "Vitamin D",
      "TSH",
      "CSF analysis (clinical)",
      "MRI (clinical)"
    ]
  },
  {
    "name": "Neuralgia",
    "category": "Neurological",
    "icdCategoryCode": "M79",
    "icdSpecificCode": "M79.2",
    "doctor": "Neurologist",
    "bodyPart": "Peripheral nerves",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "Vitamin B12",
      "TSH",
      "CBC",
      "BMP",
      "Calcium",
      "VZV serology (if post-herpetic)"
    ]
  },
  {
    "name": "Paroxysmal Ventricular Tachycardia",
    "category": "Cardiovascular",
    "icdCategoryCode": "I47",
    "icdSpecificCode": "I47.2",
    "doctor": "Cardiologist",
    "bodyPart": "Heart",
    "recommendedTests": [
      "BMP (K, Mg, Ca)",
      "Troponin",
      "TSH",
      "Digoxin level",
      "CBC",
      "ECG (clinical)",
      "LFTs"
    ]
  },
  {
    "name": "Personality Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F60",
    "icdSpecificCode": "F60.9",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Fasting Glucose; primarily clinical/psychiatric diagnosis"
    ]
  },
  {
    "name": "Psychotic Disorder",
    "category": "Psychiatric / Behavioral",
    "icdCategoryCode": "F29",
    "icdSpecificCode": "F29",
    "doctor": "Psychiatrist",
    "bodyPart": "Brain",
    "recommendedTests": [
      "TSH",
      "CBC",
      "BMP",
      "Fasting Glucose",
      "Urine drug screen",
      "Prolactin",
      "Vitamin B12",
      "Folate",
      "Cortisol"
    ]
  },
  {
    "name": "Pyelonephritis",
    "category": "Renal / Urological",
    "icdCategoryCode": "N12",
    "icdSpecificCode": "N12",
    "doctor": "Nephrologist / Urologist",
    "bodyPart": "Kidneys",
    "recommendedTests": [
      "Urinalysis",
      "Urine culture & sensitivity",
      "CBC",
      "BMP (Creatinine, BUN)",
      "CRP",
      "Blood culture (if systemic)",
      "Fasting Glucose"
    ]
  },
  {
    "name": "Rectal Disorder",
    "category": "GI / Hepatic",
    "icdCategoryCode": "K62",
    "icdSpecificCode": "K62.9",
    "doctor": "Gastroenterologist",
    "bodyPart": "Rectum",
    "recommendedTests": [
      "CBC (Hemoglobin)",
      "PT/aPTT",
      "Stool culture (clinical)",
      "CEA (if cancer suspected)",
      "Colonoscopy (clinical)"
    ]
  },
  {
    "name": "Rosacea",
    "category": "Dermatology",
    "icdCategoryCode": "L71",
    "icdSpecificCode": "L71.9",
    "doctor": "Dermatologist",
    "bodyPart": "Face",
    "recommendedTests": [
      "CBC",
      "ESR (if systemic)",
      "IgE (if allergic component)",
      "Fasting Glucose",
      "TSH; primarily clinical"
    ]
  },
  {
    "name": "Skin Disorder",
    "category": "Dermatology",
    "icdCategoryCode": "L98",
    "icdSpecificCode": "L98.9",
    "doctor": "Dermatologist",
    "bodyPart": "Skin",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "IgE",
      "ANA",
      "Fasting Glucose",
      "TSH; Biopsy (clinical)"
    ]
  },
  {
    "name": "Spondylolisthesis",
    "category": "Musculoskeletal",
    "icdCategoryCode": "M43",
    "icdSpecificCode": "M43.10",
    "doctor": "Orthopedic",
    "bodyPart": "Spine",
    "recommendedTests": [
      "CBC",
      "ESR",
      "CRP",
      "Calcium",
      "Vitamin D",
      "ALP",
      "Phosphorus; X-ray/MRI (clinical)"
    ]
  },
  {
    "name": "Teething Syndrome",
    "category": "General / Other",
    "icdCategoryCode": "K00",
    "icdSpecificCode": "K00.7",
    "doctor": "Pediatrician",
    "bodyPart": "Teeth / gums",
    "recommendedTests": [
      "No specific labs required; CBC (rule out infection if high fever); primarily clinical"
    ]
  },
  {
    "name": "Thrombophlebitis",
    "category": "Hematological",
    "icdCategoryCode": "I80",
    "icdSpecificCode": "I80.9",
    "doctor": "Vascular Specialist",
    "bodyPart": "Veins",
    "recommendedTests": [
      "CBC",
      "D-dimer",
      "PT/aPTT",
      "CRP",
      "ESR",
      "Hypercoagulability panel (clinical)",
      "Duplex ultrasound (clinical)"
    ]
  },
  {
    "name": "Vaginal Yeast Infection",
    "category": "Obstetrics / Gynecology",
    "icdCategoryCode": "B37",
    "icdSpecificCode": "B37.3",
    "doctor": "Gynecologist",
    "bodyPart": "Vagina",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "HIV (CD4 count if recurrent); Wet prep / culture (clinical)"
    ]
  },
  {
    "name": "Yeast Infection",
    "category": "General / Other",
    "icdCategoryCode": "B37",
    "icdSpecificCode": "B37.9",
    "doctor": "Gynecologist / Dermatologist",
    "bodyPart": "Vagina / skin",
    "recommendedTests": [
      "Fasting Glucose / HbA1c",
      "CBC",
      "HIV (CD4 count if recurrent)",
      "IgA; Culture (clinical)"
    ]
  }
];
