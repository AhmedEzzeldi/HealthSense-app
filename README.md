

# HealthSense

### A Deep Learning–Enhanced System for Early Disease Identification

A cross-platform mobile and web application where patients describe symptoms in their own words — by text, voice, image, or PDF — and receive an immediate ranked list of likely conditions with calibrated confidence, urgency guidance, and onward care integration.

**B.Sc. Graduation Project · Egypt-Japan University of Science and Technology (E-JUST)**  
Faculty of Computer Science and Information Technology (CSIT) · June 2026

> ⚕️ **Informational triage aid only.** HealthSense never claims diagnostic certainty and is not a substitute for professional medical consultation.



---

## Table of Contents

1. [What HealthSense Does](#1-what-healthsense-does)
2. [System Architecture](#2-system-architecture)
3. [Data Processing & Model Performance](#3-data-processing--model-performance)
4. [Production Reasoning Core vs. AI Edge](#4-production-reasoning-core-vs-ai-edge)
5. [Clinical Guidance & Bioinformatics Pipeline](#5-clinical-guidance--bioinformatics-pipeline)
6. [Full-Stack Implementation](#6-full-stack-implementation)
7. [Verification & Validation](#7-verification--validation)
8. [Getting Started — Demo Accounts](#8-getting-started--demo-accounts)
9. [Roadmap](#9-roadmap)
10. [Team & Supervision](#10-team--supervision)

---

## 1. What HealthSense Does

Many people delay seeking care because they cannot interpret their own symptoms, judge urgency, or access a clinician quickly. Existing digital symptom checkers either rely on rigid rule-based logic that cannot handle overlapping symptoms, or use opaque models that over-claim certainty. No trusted bilingual (Arabic/English) triage tool existed for the region.

HealthSense addresses this gap through a four-step flow:

| Step | Action | Detail |
|---|---|---|
| **1. Describe** | Enter symptoms | Free text, voice, uploaded image, or PDF — Arabic or English |
| **2. Rank** | Receive predictions | Top-3 likely conditions, each with a calibrated confidence score |
| **3. Triage** | Get urgency guidance | Monitor / Advice / Urgent banner, or an explicit "Inconclusive" |
| **4. Act** | Access care | Nearby-hospital discovery and appointment booking with QR check-in |

The system supports three roles — **Patient**, **Doctor**, and **Admin** — with full Arabic/English bilingual operation and native right-to-left (RTL) layout mirroring.

---

## 2. System Architecture

HealthSense is a three-tier application with an external AI edge and two cross-cutting decisions (a monorepo and a contract-first workflow) that hold the tiers together.

```
+-----------------------------------------------------------------------+
|                         CLIENT PRESENTATION                           |
|         Expo / React Native (iOS, Android, Web)  |  i18n & RTL        |
+-----------------------------------------------------------------------+
                                   |
                         HTTPS / REST (JSON)
                                   v
+-----------------------------------------------------------------------+
|                            APPLICATION TIER                           |
|                   Node.js + Express REST API                          |
|         Contract-First Validation via Zod & OpenAPI Spec             |
+-----------------------------------------------------------------------+
        |                                                 |
        v                                                 v
+-----------------------+              +--------------------------------+
|       DATA TIER       |              |            AI EDGE             |
| PostgreSQL + Typed ORM|              | External Transformer Services  |
|  (ACID Transactions)  |              |  (Chat, Vision, Speech-to-Text)|
+-----------------------+              +--------------------------------+
```

**Why three tiers?** Separation of concerns: the client only renders and collects input; the API owns all business logic and is the only layer that touches the database; the data tier guarantees integrity. Any tier can be changed independently as long as the contract between them holds — which is the point of the contract-first workflow described in [Section 6](#6-full-stack-implementation).

---

## 3. Data Processing & Model Performance

### Dataset & Preprocessing

| Parameter | Value |
|---|---|
| Raw dataset size | ~246,000 synthetic patient records |
| Disease classes | 245 |
| Balanced dataset size | 148,348 samples |
| Original symptom features | 377 binary features |
| Features after reduction | 282 binary features |
| Train / test split | 80 / 20 |

Class balancing was applied across all 245 diseases to prevent majority-class bias. Duplicate records and underrepresented classes were removed, and feature selection reduced the symptom space from 377 down to 282. A patient's symptom input is represented as a **282-dimensional binary vector** where each element encodes the presence or absence of a symptom.

### Deep MLP Architecture

The standalone predictive model is a **Multi-Layer Perceptron (MLP)** implemented in TensorFlow/Keras. Each hidden block uses Batch Normalisation + ReLU activation + Dropout (rate 0.3) to stabilise training and prevent overfitting.

```
Input Layer     →  282 binary symptom nodes
Hidden Block 1  →  512 nodes  (BatchNorm + ReLU + Dropout 0.3)
Hidden Block 2  →  256 nodes  (BatchNorm + ReLU + Dropout 0.3)
Hidden Block 3  →  128 nodes  (BatchNorm + ReLU + Dropout 0.3)
Output Layer    →  245 nodes  (Softmax — one per disease class)
```

- **Optimizer:** Adam
- **Loss:** Categorical cross-entropy
- **Epochs:** 20

### Benchmark Results

The Deep MLP was evaluated against 13 other classifiers including Decision Trees, Random Forests, SVMs, Naïve Bayes, and Logistic Regression. It ranked **#1 overall** on every metric:

| Metric | Score |
|---|---|
| Test Accuracy | **92.56%** |
| Macro F1-Score | **92.62%** |
| Cohen's Kappa (κ) | **0.92** |

The train–test loss and accuracy curves show the model converging quickly with a small generalisation gap — no significant overfitting was observed.

---

## 4. Production Reasoning Core vs. AI Edge

> **Key architectural distinction:** The Deep MLP was trained and evaluated as the project's predictive model on a structured symptom–disease dataset. It is **not yet wired into the live prediction endpoint**. Live predictions are served by an interpretable scoring engine, with full MLP integration as the primary next step (see [Roadmap](#9-roadmap)).

### Production Reasoning Core — Interpretable Scoring Engine

The deployed reasoning core is a **precision-weighted scoring engine** over a curated knowledge base of 245 conditions. It was chosen for production because it is fully explainable and requires no labelled clinical training set matching the deployed taxonomy.

**Scoring formula.** For patient symptom set S and textbook disease symptom set R(d), let the matched set be the intersection of S and R(d). The engine computes:

```
precision = |matched| / |S|
recall    = |matched| / |R(d)|

F(0.5) = (1.25 × precision × recall) / (0.25 × precision + recall)
```

Beta is set to 0.5, weighting precision twice as heavily as recall, because patients typically report only 2–4 of a disease's 6–8 textbook symptoms.

**Calibration.** An evidence weight of `min(1, |matched| / 2)` prevents a single coincidental symptom from producing a strong signal. Final confidence is clamped into a believable band:

```
confidence = clamp(0.55 + (F0.5 × evidenceWeight) × 0.38 − 0.08 × rank, 0.30, 0.93)
```

Confidence is deliberately capped at **93%**. When no disease clears the evidence threshold, the engine returns an explicit **"Inconclusive"** result rather than a low-quality guess.

**Urgency escalation.** Conditions such as Pneumonia, Appendicitis, Dengue Fever, Malaria, and Hypertension are escalated to `urgent` when confidence is sufficient.

### AI Edge — Transformer Services

External transformer services handle multimodal input **at the edges only** — they translate raw user input into the structured symptom set consumed by the reasoning core:

| Service | Function |
|---|---|
| Conversational NLP (LLM) | Parses free-text Arabic or English into the canonical symptom set |
| Vision model | Optical extraction from uploaded PDFs and medical report images |
| Speech-to-Text | Voice transcription to canonical symptom input |

**Graceful degradation:** If external transformer APIs are unavailable, the system falls back to local fuzzy string matching (Fuse.js) and rule-based symptom extraction, keeping the core triage engine operational. Chat returns an honest connectivity message rather than a fabricated reply.

---

## 5. Clinical Guidance & Bioinformatics Pipeline

Every prediction is enriched by a physician-validated clinical guidance layer spanning **245 diseases across 17 anatomical categories with ICD-10 codes**.

### Clinical Output Schema

| Output Field | Description |
|---|---|
| Diagnostic Test Panel | Evidence-based labs covering diagnostic confirmation, differential exclusion, and complication screening |
| ICD-10 Code | Internal system mapping and specialist routing; plain-language name shown to the patient |
| Body-System Category | One of 17 anatomical/physiological systems |
| Risk Stratification | Static 4-tier triage: Low / Moderate / High / Critical — based on disease severity and time-criticality |
| Specialist Referral | Deterministically mapped from the ICD-10 category (e.g., cardiologist, nephrologist) |
| Nearby Facilities | Healthcare providers retrieved via patient geolocation at runtime |

> The 4-tier risk stratification is a **static, disease-level attribute** stored in the knowledge base. It is distinct from the 3-level **runtime urgency banner** (monitor / advice / urgent) that the scoring engine attaches to each individual prediction at request time.

### 5-Stage Bioinformatics Pipeline

**Stage 1 — Ontology Mapping**
Each of the 245 conditions is assigned a dual-level ICD-10 code, grouped into one of 17 clinical categories (cardiovascular, neurological, endocrine, musculoskeletal, etc.), tagged with a primary specialist, and labelled with a body-part identifier for anatomical filtering.

**Stage 2 — Evidence-Based Literature Synthesis**
A structured review was conducted per disease, drawing on AHA, WHO, UpToDate, NBME, MCC, Mayo Clinic, and Cleveland Clinic guidelines. Consulting physicians at partner hospitals additionally validated the evidentiary basis within the Egyptian clinical context.

**Stage 3 — Multi-Criteria Panel Construction**
Lab panels are assembled using three simultaneous criteria, all confirmed by physician review:
- **Diagnostic confirmation** — high-sensitivity biomarkers that directly confirm disease presence (e.g., Troponin I/T for myocardial infarction; HbA1c for diabetes mellitus)
- **Differential exclusion** — tests that rule out competing diagnoses (e.g., TSH in anxiety presentations; ANA in joint pain)
- **Complication screening** — panels that monitor downstream organ impact (e.g., eGFR in hypertension; LFTs in sepsis)

**Stage 4 — Cross-Disease Biomarker Normalisation**
A LOINC-inspired controlled vocabulary unified variant test names across all 245 entries. Cross-disease analysis revealed the following high-prevalence anchors:

| Biomarker | Panel Coverage | Clinical Significance |
|---|---|---|
| CBC (Complete Blood Count) | >75% | Universal screening anchor across all disease categories |
| TSH (Thyroid-Stimulating Hormone) | 53% | Thyroid dysregulation — a major confounder across clinical categories |
| Glucose / HbA1c | 52% | Diabetes as the dominant comorbidity to exclude |
| CRP + ESR | Variable | Paired inflammation markers, frequently co-ordered |
| LFTs (Liver Function Tests) | Variable | Ordered even in non-hepatic diseases for drug-metabolism monitoring |

**Stage 5 — Multi-Layer Physician Quality Assurance**

| Layer | Dimension | Procedure |
|---|---|---|
| 1 | Guideline alignment | Every recommendation cross-referenced against AHA, WHO, and UpToDate; verified by consulting physicians at affiliated hospitals |
| 2 | ICD-10 coherence | Test alignment verified against diagnostic criteria implied by the assigned ICD-10 code |
| 3 | Redundancy elimination | Cross-category normalisation applied to remove duplicate and redundant test entries across all 245 panels |
| 4 | Specialist scope | Each panel reviewed for logical consistency with the assigned specialist's clinical scope |

Layers 1 and 4 involved direct physician consultations at hospitals to verify guideline compliance and practical applicability.

### Knowledge Base Distribution

At the category level, General/Other leads with 43 conditions, followed by Musculoskeletal (25), Psychiatric/Behavioural (23), Gastrointestinal/Hepatic (21), and Dermatology (19). At the body-part level, the brain carries the highest disease burden (30 conditions), followed by skin (19) and eye (12).

---

## 6. Full-Stack Implementation

### Tech Stack

| Layer | Technology |
|---|---|
| Monorepo management | pnpm workspaces |
| Frontend | Expo (React Native) + Expo Router + TanStack Query |
| Internationalisation | Full Arabic/English i18n with native RTL layout mirroring |
| Backend | Node.js + Express |
| Schema validation | Zod (runtime) + OpenAPI spec (contract) |
| Database | PostgreSQL + typed ORM (Drizzle/Prisma) |
| Deep learning model | TensorFlow/Keras (Python, evaluated standalone) |
| Deployment | Replit (`healthsense.replit.app`) over HTTPS/TLS |

### Two Key Architectural Decisions

**Monorepo with pnpm workspaces.** The client, API server, and shared type/schema package live in a single git repository. Both tiers import type definitions from one shared package — so when the prediction payload changes, both sides update from a single edit with no copy-paste drift.

**Contract-first development.** The API contract is defined upfront in an OpenAPI (JSON/YAML) specification before any code is written. Zod schemas are declared in the shared package using `z.infer<typeof Schema>` so that the same definition drives both runtime validation and static TypeScript types. Every incoming request is intercepted by Zod middleware — invalid payloads trigger an immediate `400 Bad Request` before any business logic executes, and client/server schemas can never silently drift apart.

### End-to-End Request Trace

A single prediction request flows through every layer:

1. **Client** — the patient submits symptoms; TanStack Query fires a mutation over HTTPS with the JWT in the auth header.
2. **Auth middleware** — verifies the JWT signature and confirms the `patient` role is permitted to call `/predict`.
3. **Zod validation** — the request body is parsed against the shared schema; malformed payloads are rejected immediately.
4. **Business logic** — the API normalises input (optionally calling the AI edge for free text/image/voice), then runs the interpretable scoring engine to produce ranked conditions, calibrated confidence, urgency, and clinical guidance fields.
5. **Database** — the prediction is persisted via the typed ORM inside an ACID transaction.
6. **Response** — a JSON result matching the OpenAPI contract is returned with the appropriate status code.
7. **Client render** — TanStack Query caches the result; React reconciles and the results screen appears, mirrored correctly for Arabic/RTL users.

### Subscription Model

| Tier | Price (EGP/month) | Analyses / month | Attachments / month |
|---|---|---|---|
| Free | 0 | 5 | 5 |
| Plus | 150 | 10 | 10 |
| Pro | 250 | 20 | 12 |

Usage beyond a subscription quota returns `402 Payment Required` with a clear quota summary.

---

## 7. Verification & Validation

### Functional Requirements

| # | Requirement |
|---|---|
| FR-1 | Patient registration, login, and profile management with explicit privacy consents |
| FR-2 | Symptom intake via natural-language text, voice, uploaded images, or PDF documents |
| FR-3 | Ranked top-3 likely conditions, each with a calibrated confidence score |
| FR-4 | Urgency level (monitor / advice / urgent) with medical disclaimers |
| FR-5 | Explicit "Inconclusive" result when evidence is insufficient |
| FR-6 | Consent-based prediction history, reviewable and deletable |
| FR-7 | Nearby-hospital discovery with appointment booking and QR-based check-in |
| FR-8 | Doctor portal for reviewing patients and rating prediction accuracy |
| FR-9 | Admin console for managing users, disease taxonomy, model versions, and audit/safety logs |

### Validation Test Scenarios

| Scenario | Input | Expected Behaviour | Result |
|---|---|---|---|
| Single symptom | Common single symptom (e.g., *"fever"*) | Ranked plausible conditions with calibrated confidence and urgency | ✅ Passed |
| Multi-symptom | Several related symptoms entered together | Ranked top-3 differential with appropriate urgency classification | ✅ Passed |
| Misspelled input | Typo-heavy input (e.g., *"fevr"*) | Fuse.js fuzzy matching resolves typo to canonical symptom | ✅ Passed |
| Bilingual / RTL | Symptoms in Arabic | Correct interpretation; UI renders mirrored RTL layout | ✅ Passed |
| AI edge offline | Symptoms entered while transformer services unavailable | Graceful local parsing fallback; honest connectivity alert in chat | ✅ Passed |
| Weak evidence | Input that clears no evidence threshold | Explicit "Inconclusive" result advising professional consultation | ✅ Passed |
| Quota exceeded | Requests beyond subscription limits | `402 Payment Required` with quota summary | ✅ Passed |

---

## 8. Getting Started — Demo Accounts

The live system is deployed at **`healthsense.replit.app`**. Use the accounts below to explore each role:

| Role | Email | Password |
|---|---|---|
| Patient | `sara@example.com` | `patient123` |
| Doctor | `dr.heba.tawfik.behman@healthsense.ai` | `doctor123` |
| Admin | `admin@healthsense.ai` | `admin123` |

---

## 9. Roadmap

**Primary next steps:**

- Integrate the trained MLP classifier into the live prediction path, retaining the interpretable engine as an explainable fallback
- Add explainable-AI techniques (SHAP / LIME) to make neural predictions transparent to users and doctors
- Broaden the disease taxonomy and add age-, sex-, and history-aware reasoning
- Introduce on-device lightweight models for reduced latency, cost, and offline support in low-connectivity regions
- Add low-bandwidth channels (SMS / USSD) to reach the digitally underserved
- Build out automated end-to-end and regression testing with continuous integration
- Pursue clinical validation and regulatory guidance before making any diagnostic claim

---

## 10. Team & Supervision

**Submitted by**


| Ahmed Ezz Eldin Elaraby | 320220200 |


A paper derived from this project — *"Advancing Early Disease Prediction: Explainable Deep Learning for Symptom-Based, Large-Scale Multi-Class Diagnosis and Clinical Decision Support"* — has been submitted to the Journal of Big Data (Springer, Q1, IF 6.4) and is currently under review.

---

