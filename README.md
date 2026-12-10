# BUILDEX

> **Imagine It. Build It. Launch It.**  
> AI-Powered Website and Application Creation Studio.

---

## Overview

**BUILDEX** is an independent full-stack AI website and application creation platform built from scratch. Users can describe an idea or supply reference materials, customize typography, colour palettes, UI styles, UX interactions, animations, technology stack, and pages in real time, generate functional applications, edit them in an integrated Monaco IDE, preview across viewports, and export or push to GitHub.

---

## Centralized AI Orchestration Architecture

BUILDEX coordinates seven unified core capabilities under **Main AI Orchestrator**:

1. **Main AI Orchestrator** — Coordinates the end-to-end creation pipeline (`DESCRIBE → CUSTOMIZE → REVIEW → GENERATE → DEVELOP → PREVIEW`).
2. **Requirement Understanding** — Interprets natural-language ideas, URLs, screenshots, recordings, ZIP archives, source code, and authorized GitHub repositories.
3. **Design Intelligence** — Recommends category-tailored typography, WCAG-checked colour palettes, layouts, UI styles, UX flows, and motion settings.
4. **Architecture Planner** — Plans frontend routes, backend endpoints, relational/document schemas, auth boundaries, and stack compatibility.
5. **Code Generation Engine** — Synthesizes complete multi-file applications across React, Next.js, Vue, Node.js, Python FastAPI, SQLite, PostgreSQL, MySQL, and MongoDB.
6. **Quality and Testing Engine** — Validates syntax, structure, responsive rules, accessibility, and credential hygiene.
7. **AI Development Assistant** — Explains, refactors, fixes errors, styles, and extends files inside Development Studio.

---

## Quick Start

### 1. Install Dependencies
```bash
cd Buildex
npm install
```

### 2. Configure Environment (Optional)
Copy `.env.example` to `.env`:
```env
PORT=4100
APP_ORIGIN=http://localhost:5175

# Optional external LLM API keys (works offline locally without keys)
GEMINI_API_KEY=
OPENAI_API_KEY=
ANTHROPIC_API_KEY=

# Optional OAuth & SMTP credentials
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=
SMTP_HOST=
```

### 3. Start Backend & Frontend
```bash
# Terminal 1: Backend API + WebSocket server (Port 4100)
npm run server

# Terminal 2: Vite Frontend Studio (Port 5175)
npm run dev
```

### 4. Typecheck, Build, & Run Verification Tests
```bash
npm run typecheck
npm run build
npm test
```
