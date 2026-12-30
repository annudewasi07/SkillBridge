# Phase 4 — AI Architecture & Validation Improvements

## 1. Centralized AI Wrapper (`server/services/aiClient.js`)
Every Gemini call across SkillBridge (`aiService.js`, `skillGap.js`, `practice.js`) now routes through a single reliability boundary:
- **Bounded Execution (`withTimeout`):** Enforces explicit per-operation timeouts (8s–25s) using unref'd timers so hung upstream API requests never stall Node/Express threads.
- **Model Cascade & Capacity Handling (`generateWithCascade`):** Immediately switches models on 503 / `MODEL_CAPACITY_EXHAUSTED` / `429` / timeout errors; performs bounded retries only on transient faults.
- **Strict Structured Output & Schema Validation (`callValidatedJson`):**
  1. Extracts object or array JSON cleanly (`parseLooseJson`), tolerating markdown wrappers and trailing commas without crashing.
  2. Executes a caller-defined `validate(parsed)` contract before returning `{ ok: true, mode: 'ai', data }`.
  3. On malformed JSON, missing required fields, missing API key, or timeout, falls back deterministically (`{ ok: false, mode: 'fallback', reason, data }`) or returns an explicit HTTP 503 error so silent empty/fake success is prevented.
- **Prompt Injection Defense (`sanitizeUntrustedText`, `formatUntrustedBlock`):** Strips control sequences, neutralizes instruction-override phrases (`ignore previous instructions`), caps length, and wraps user-supplied text in explicit JSON-encoded `UNTRUSTED DATA` fences.
- **Zero-Secret Telemetry:** Logs `[AI Telemetry] op=... model=... status=... latencyMs=...` without API keys or raw user tokens.
- **Per-User Rate Limiting (`createRateLimiter`):** Fixed-window limiter protecting `/api/ai/*`, `/api/skill-gap/reanalyze`, `/api/skill-gap/upload`, `/api/roadmap/generate`, `/api/practice/generate-*`, `/api/student/projects/generate-recommendations`, and `/api/interview/start|next|evaluate`.

## 2. Canonical Skill Ontology (`server/services/skillOntology.js`)
Replaces ad-hoc substring comparisons across Skill Gap, Resume evaluation, Skill DNA, Opportunity Forge, and GitHub sync:
- **27 Canonical Skill Entries** with boundary-safe regex matching (`C` never matches `CSS`, `Java` never matches `JavaScript`, `Go` never matches `Google`).
- Shared `ROLE_SKILL_MAP` and `COMPANY_WEIGHTS` lookup tables.
- Ensures consistent canonical IDs across evidence collection, gap detection, and adaptive roadmap planning.

## 3. Grounding & AI vs. Deterministic Separation

| Responsibility | Execution Authority | Enforcement Rule |
|---|---|---|
| **Proficiency Estimate, Confidence Tier, Readiness %, Match %, Eligibility, Progress** | **Deterministic Code** (`skillDnaService.js`, `aiService.evaluateResume`, `opportunityMatcher.js`, `communication.js`) | Never read numerical readiness, match percentages, or ATS scores from free-form Gemini text. Zero verified/claimed evidence strictly outputs `null` / `"INSUFFICIENT_EVIDENCE"`. |
| **Course / Opportunity URLs & GitHub Repos** | **Catalog / Verified Public APIs** (`learningModules.ts`, Greenhouse/Lever/Ashby, Devpost/MLH/Unstop, `api.github.com`) | Models may only select catalog IDs (`AILearningSearch`) or official documentation URLs. No AI endpoint can invent application/registration URLs. |
| **Roadmap Plans, Practice Problems, Explanations & Coaching Prose** | **Schema-Validated Gemini AI** (`aiClient.callValidatedJson`) | Outputs validated before saving or rendering; degraded mode uses structured deterministic explanations/fallbacks and never fabricates achievements. |
