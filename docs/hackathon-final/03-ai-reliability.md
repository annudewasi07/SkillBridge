# Phase 4 — AI Reliability Audit (`03-ai-reliability.md`)

## Verified AI Integration Inventory

| AI Workflow | Entry Point | Validation & Prompt-Injection Controls | Fallback Behavior | Status |
|---|---|---|---|---|
| **Skill Gap Resume Extraction** | `POST /api/skill-gap/upload` | `formatUntrustedBlock`, `callValidatedJson`, cross-checked against canonical ontology + substring presence in resume text | Deterministic canonical extractor (`extractCanonicalSkillsFromText`) | **Verified Safe** |
| **Skill Gap Coaching Narrative** | `POST /api/skill-gap/reanalyze` | Deterministic scoring/confidence computed in `skillDnaService.js`; AI writes bounded coaching text only via `callValidatedJson` | Deterministic template summary (`narrativeMode: 'deterministic'`) | **Verified Safe** |
| **Adaptive Roadmap Generation** | `POST /api/roadmap/generate` | Reads verified skills & gaps from SQLite; schema check (`stages` array) | 3-stage deterministic role-aware fallback | **Verified Safe** |
| **Roadmap Certifications Notes** | `GET /api/roadmap/certifications` | Catalog & relevance scores 100% deterministic; optional AI rationales grounded to provided IDs via `callValidatedJson` | Deterministic relevance cues | **Verified Safe** |
| **Practice Coding & MCQ Generators** | `POST /api/practice/generate-coding-set`, `/generate-mcq` | `formatUntrustedBlock` on topic strings, `callValidatedJson` array/option/correctIndex schema validation, `createRateLimiter` | Honest `503` retry error (never fabricates fake problems) | **Verified Safe** |
| **Practice Complexity Analysis** | `POST /api/practice/evaluate-solution` | `formatUntrustedBlock('Code', code, 4000)`, `callValidatedJson` | Deterministic test-case scoring still runs; complexity falls back to `"Not analyzed (AI offline)"` | **Verified Safe** |
| **AI Mock Interview** | `/api/interview/start`, `/next`, `/evaluate`, `/summary` | Zero-score non-answer gate, `compactResumeContext`, Gemini cascade + deterministic rubric heuristic | Static bank + offline heuristic evaluator | **Verified Safe (Needs `requireRoles` + Transcribe timeout)** |
| **AI Career Assistant & Learn Search** | `POST /api/ai/assistant`, `/learning-search` | `/learning-search` strictly restricts IDs to caller's catalog whitelist; `/assistant` uses `formatUntrustedBlock` | `/learning-search` falls back to deterministic token ranking; `/assistant` needs `message` max-length bound + role guard | **Fix Needed (P1-4)** |
| **Open-Source Issue Prep & Match** | `/api/open-source/repositories`, `/prepare` | `formatUntrustedBlock` on issue body/CONTRIBUTING; `relevantFiles` filtered against verified repo root paths + mentioned paths | Structured grounded fallback prep | **Verified Safe** |

## Fixes Scheduled in Stabilization Phase
1. Add explicit `requireRoles('STUDENT')` and `message` length validation (`<= 4,000` chars) on `/api/ai/*` (`routes/ai.js`).
2. Add `AbortSignal.timeout(15000)` to Whisper upstream `fetch` in `routes/interview.js`.
3. Validate `questions` & `selectedAnswers` structure strictly in `POST /api/practice/evaluate-mcq` and disable fake-pass behavior in legacy `POST /api/practice/submit` (`410 Gone` or explicit redirect error instead of returning fake `"All 3 test cases passed"`).
