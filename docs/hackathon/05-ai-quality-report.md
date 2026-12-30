# Phase 5 — Automated AI Quality, Regression & Security Report

## 1. Automated Test Suites Executed

| Suite | File | Scope Covered | Observed Result |
|---|---|---|---|
| **Hackathon AI, Security & Integration Suite** | `server/test_hackathon_suite.js` | Canonical Skill Ontology (8 boundary assertions), `aiClient` contract tests (valid JSON, malformed JSON, schema rejection, 60ms timeout abort, prompt injection neutralization), ATS determinism/repeatability, DB+API E2E integration (10 scenarios across Auth/RBAC, empty zero-evidence gap, topic isolation, invalid GitHub username rejection, SkillVault SQLite sync, Roadmap generation + subtopic DB persistence, Communication empty rejection + deterministic scoring, Opportunity Forge prompt injection resilience) | **PASS** (Exit code `0`, all assertions passed) |
| **AI Resilience & Fallback Suite** | `server/test_ai_resilience.js` | Missing `GEMINI_API_KEY` and invalid key (`INVALID_KEY_9999`) across Roadmap, Skill Gap, Resume ATS, Project Recommendations, Interview Question fallback (repaired with strict `assert` failures instead of silent boolean prints) | **PASS** (Exit code `0`) |
| **Opportunity Matcher Suite** | `server/test_opportunities_ingestion.js` | Word-boundary tech skill extraction, zero-evidence `score: null` guarantee, Internship match breakdown, Hackathon eligibility/match math | **PASS** (`ALL OPPORTUNITY MATCHER TESTS PASSED`, Exit code `0`) |
| **Code Execution Security Boundary Suite** | `server/test_code_engine.js` | Empty code checks, `ALLOW_UNSANDBOXED_CODE_EXECUTION !== 'true'` execution block, output comparison | **PASS** (Exit code `0`, execution safely blocked) |

## 2. Measured Reliability Metrics (From Suite Runs)
- **Zero-Evidence Honesty:** Empty candidate profiles return `hasEvidence: false`, `currentReadiness: null`, `evidenceConfidence: "NONE"`, and `atsScore: 0` across 100% of tested scenarios.
- **Boundary False-Positive Prevention:** `skillsMatch("HTML5 & CSS3", "C")` = `false`, `skillsMatch("JavaScript", "Java")` = `false`, and a 90% React assessment credits `React.js` without inflating `System Design` (`proficiencyEstimate: null`).
- **Malformed / Timeout Resilience:** `callValidatedJson` recovers deterministically from non-JSON model responses, schema-invalid MCQ options, and simulated upstream timeouts (`60ms` abort).
- **RBAC Enforcement:** Public non-student signup rejected with `403`; Student JWT blocked with `403` on `/api/recruiter/*`, `/api/college/*`, `/api/mentor/*`, and `/api/admin/*`; unauthenticated `/api/skill-gap` rejected with `401`.

## 3. Dependency Audit (`npm audit --omit=dev`)
Audited without modifying package versions (per dependency freeze rule):
- **`server/`:** `7` advisories (`2` moderate, `4` high, `1` critical — transitive packages `body-parser`, `proxy-addr`, `qs`, `semver`, `tar`, `undici`, `ws`). `tar` is nested under build/sqlite tooling (`sqlite3` optional build deps), not exposed to untrusted user uploads at runtime.
- **`client/`:** `1` high advisory (`es-toolkit` transitive dependency of Recharts).

## 4. Known Residual AI & Security Risks
1. **In-Memory Rate Limiter Scope:** `aiClient.createRateLimiter` operates in Node process memory; a multi-instance deployment requires Redis-backed rate limiting.
2. **Gemini Latency Variance:** Real live Gemini responses (`gemini-3.5-flash-lite` / `gemini-3.1-pro-preview`) vary by upstream capacity; bounded at 12s–25s with deterministic fallback.
3. **Code Execution Sandbox:** Practice Lab compilation/execution stays disabled (`ALLOW_UNSANDBOXED_CODE_EXECUTION=false`) until an isolated container runner (Docker/nsjail) is attached.
4. **Demo Portals (`Recruiter`, `College`, `Admin`):** Sample in-memory/static cohorts are explicitly labeled as demonstration datasets rather than live campus/recruiter telemetry.
