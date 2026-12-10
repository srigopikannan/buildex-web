# BUILDEX Technical Architecture

## 1. System Overview

```mermaid
flowchart TD
    UI["React 19 Studio UI (Vite + Tailwind CSS + Framer Motion + Monaco)"] --> API["Express REST API + WebSocket (/ws)"]
    API --> AUTH["Auth & Session Engine (scrypt + HTTP-only Cookies)"]
    API --> ORCH["Main AI Orchestrator"]
    ORCH --> REQ["Requirement Understanding & Reference Inspector"]
    ORCH --> DES["Design Intelligence & Contrast Validator"]
    ORCH --> ARCH["Architecture Planner & Compatibility Engine"]
    ORCH --> GEN["Code Generation Engine"]
    ORCH --> QUAL["Quality and Testing Engine"]
    ORCH --> ASSIST["AI Development Assistant"]
    ORCH --> LLM["AI Provider Service (Gemini / OpenAI / Anthropic / Local)"]
    API --> PREV["Live Preview Compiler (React Babel + Vue 3)"]
    API --> SANDBOX["Sandboxed Test & Command Executor"]
    API --> EXPORT["Export & GitHub Deploy Service"]
    API --> DB[("SQLite WAL (node:sqlite)")]
```

## 2. Database Schema
- `users`: Account identity, `scrypt` hashed credentials, verification flags.
- `sessions`: Server-persisted hashed session tokens for HTTP-only cookies and Bearer tokens.
- `password_reset_tokens` & `email_verification_tokens`: Single-use time-limited SHA-256 hashed tokens.
- `user_settings`: Provider selection, server-side API keys, UI preferences.
- `projects`: Isolated by `user_id`, storing category, status, stack summary, and full `config_json`.
- `project_files`: Virtual workspace files (`UNIQUE(project_id, path)`).
- `project_versions`: Full file-tree restore snapshots.
- `analysis_reports`, `pipeline_runs`, `audit_reports`, `export_history`, `uploaded_assets`.
