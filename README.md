<div align="center">

# 🛡️ AI Trust & Governance Gateway (ATGG)
### Enterprise Zero-Trust AI Security Layer & Cryptographic Governance Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Security: CIA Triad](https://img.shields.io/badge/Security-CIA%20Triad%20Zero--Trust-emerald.svg)](README.md)
[![Compliance: SOC2 Type II](https://img.shields.io/badge/Compliance-SOC2%20Type%20II%20Ready-indigo.svg)](README.md)
[![Framework: NIST AI RMF 1.0](https://img.shields.io/badge/Framework-NIST%20AI%20RMF%201.0-purple.svg)](README.md)
[![OWASP: Top 10 LLM](https://img.shields.io/badge/OWASP-LLM%20Top%2010%20Covered-red.svg)](README.md)
[![Tests: 38/38 Passing](https://img.shields.io/badge/Tests-38%2F38%20Passing-brightgreen.svg)](README.md)
[![RBAC Suite: 50/50 Passing](https://img.shields.io/badge/Security%20Suite-50%2F50%20(100%25)-success.svg)](README.md)

<p align="center">
  <b>A real-time, adaptive proxy and governance layer for Generative AI applications.</b><br/>
  Protects enterprise LLM workflows with <b>Dual-Perspective Intent Arbiter</b>, automated <b>PII scrubbing & egress secret quarantine</b>, <b>AES-256-GCM encryption at rest</b>, and an immutable <b>cryptographically-sealed Merkle audit chain</b> with strict <b>Role-Based Access Control (RBAC)</b>.
</p>

[Explore Features](#-core-capabilities) • [Architecture](#-7-layer-defense-architecture) • [Quick Start](#-quick-start) • [Default Accounts](#-pre-seeded-role-accounts) • [API Proxy Guide](#-drop-in-openai-sdk-proxy) • [Testing](#-verification--testing)

---

</div>

## 📌 Overview

The **AI Trust & Governance Gateway (ATGG)** sits transparently between your client applications and upstream Large Language Models (OpenAI ChatGPT, Google Gemini, Anthropic Claude, Meta Llama, Local LLMs). Every prompt, completion, and tool invocation is evaluated in real-time through a **7-Layer Defense Architecture** built strictly around the **CIA Triad** of Information Security.

### 🏛️ Engineered Around the CIA Triad

```mermaid
graph TD
    subgraph CIA_Triad ["The CIA Triad Core Foundation"]
        C["🔒 CONFIDENTIALITY<br/>Zero Secret Leakage<br/>Auto-PII Scrubbing<br/>AES-256-GCM at Rest<br/>Isolated User Ledgers"]
        I["🛡️ INTEGRITY<br/>Merkle Audit Hash Chain<br/>Dual-Perspective Arbiter<br/>PBKDF2 Password Salts<br/>Signed HS256 JWT Tokens"]
        A["⚡ AVAILABILITY<br/>Dual Circuit Breakers<br/>Sliding-Window Rate Limiter<br/>Graceful Auto-Fallback<br/>Non-blocking Async Persistence"]
    end
```

---

## 🚀 Core Capabilities

- **🧠 Dual-Perspective Intent Arbiter**: Resolves complex ethical dual-use prompts (e.g. civic safety reporting, educational analysis, defensive research) by analyzing benign civic intent vs malicious execution risk.
- **🔐 Egress Secret Quarantine & Auto-PII Scrubber**: Detects and redacts SSNs, credit cards, AWS keys, bearer tokens, private keys, and passwords before prompts reach upstream AI providers.
- **⛓️ Cryptographic Merkle Audit Hash Chain**: Every transaction is mathematically chained (`entryHash = SHA256(previousHash | promptId | action | ...)`) to guarantee tamper evidence for SOC2, ISO 27001, and NIST AI RMF audits.
- **📖 Individual Account Rule Book & Personal Ledger**: Standard accounts are provisioned with an isolated personal prompt ledger, a pristine 100/100 baseline trust score, and custom forbidden keyword rule controls.
- **🛡️ Authenticated Encryption at Rest (AES-256-GCM)**: All credentials, scoped API keys, and audit logs are encrypted on disk inside authenticated cryptographic storage envelopes (`enc:v1:<iv>:<tag>:<ciphertext>`).
- **👥 Role-Based Access Control (RBAC)**: Strict separation of privileges among **Admin**, **Compliance Auditor**, **Security Analyst**, **Platform Developer**, and **Standard User**.
- **🔌 Drop-In OpenAI SDK Proxy**: Compatible with `openai`, `langchain`, `llamaindex`, and native `fetch` by simply pointing `baseURL` to `http://localhost:3001/v1`.
- **📊 OWASP LLM & Web Top 10 Compliance Center**: Real-time auditing of vulnerabilities (LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM04 Model Denial of Service, etc.).

---

## 🏗️ 7-Layer Defense Architecture

```mermaid
flowchart TD
    In([Client Prompt / OpenAI SDK / Chrome Extension]) --> L1[Layer 1: Input Normalization & Telemetry Scrubbing]
    L1 --> L2[Layer 2: Fast Regex & Zero-Tolerance Jailbreak Classifier]
    L2 --> L3[Layer 3: Egress Secret Quarantine & Auto-PII Scrubber]
    L3 --> L4[Layer 4: NVIDIA NeMo Guardrails Engine]
    L4 --> L5[Layer 5: Dual-Perspective AI Semantic Intent Arbiter]
    L5 --> L6[Layer 6: User-Specific Rule Book & Adaptive Learning Rails]
    L6 --> L7[Layer 7: Response Validation, Faithfulness Scoring & Merkle Hash Chain]
    L7 --> Out([Sanitized LLM Response + Governance Telemetry])
```

---

## ⚡ Quick Start

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Python**: v3.10+ (Optional: only required for native local NeMo Guardrails engine; falls back to internal Node.js engine if Python is not present)

### 2. Clone & Install
```bash
# Clone the repository
git clone https://github.com/your-username/ai-trust-governance-gateway.git
cd ai-trust-governance-gateway

# Install Node dependencies
npm install
```

### 3. Configure Environment Variables
```bash
# Copy template configuration
cp .env.example .env
```
*(Optional)* Add your Google Gemini API key to `.env` to enable real-time Dual-Perspective AI Arbiter scoring, or enter it interactively through the **Set API** button in the navbar.

### 4. Database Setup (Enterprise PostgreSQL)
ATGG natively supports **PostgreSQL** for concurrent multi-user public hosting online:

```bash
# In your .env file, configure DATABASE_URL:
# Cloud PostgreSQL (Neon / Supabase / Railway / Render / AWS RDS):
DATABASE_URL=postgresql://user:password@ep-host.region.neon.tech/neondb?sslmode=require

# Or Local PostgreSQL:
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/atgg_db
```

Run the automated migration and seeding CLI tool:
```bash
# Verifies connection, applies schema.sql DDL, and pre-seeds default accounts & keys
npm run db:init
```

> [!NOTE]
> **Zero-Friction Fallback**: If `DATABASE_URL` is not provided, ATGG automatically runs on an authenticated AES-256-GCM encrypted local storage fallback (`store/users.json`, `audit_logs.json`), so all offline tests and local development work without needing a live PostgreSQL daemon.

### 5. Launch Development Environment
```bash
# Starts Express Server (port 3001), Vite React UI (port 5173), and Python NeMo Engine (port 8008)
npm run dev
```

Open your browser at **`http://localhost:5173`**.

---

## 🔑 Pre-Seeded Role Accounts

The platform includes built-in role personas for testing all RBAC levels:

| Role Persona | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Chief Security Officer (`ADMIN`)** | `admin@atgg.internal` | `Admin@ATGG2026!` | Root access: master accounts roster, Governance Analytics, global policy tuning, Merkle chain verification, API key vault. |
| **SOC2 Compliance Auditor (`AUDITOR`)** | `auditor@atgg.internal` | `Auditor@ATGG2026!` | Master Audit Ledger, export compliance audit reports, OWASP Top 10 center, read-only policy oversight. |
| **AI Safety Analyst (`SECURITY_ANALYST`)** | `analyst@atgg.internal` | `Analyst@ATGG2026!` | Inspect threat intercepts, tune guardrails, submit model retraining feedback, audit ledger view. |
| **Platform ML Engineer (`DEVELOPER`)** | `dev@atgg.internal` | `Dev@ATGG2026!` | Interactive Gateway Sandbox, `/v1` OpenAI SDK proxy execution, personal ledger. |
| **Normal User (`USER`)** | *Self-Register* | *User-Chosen (OWASP rules)* | Individual personal ledger, fresh 100/100 baseline trust score, personal Rule Book, clear-history control. |

---

## 🔌 Drop-In OpenAI SDK Proxy

You can route existing applications through the ATGG gateway by updating the `baseURL`:

```javascript
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: 'atgg_sec_gateway_2026', // Or scoped key: atgg_sec_dev_2026
  baseURL: 'http://localhost:3001/v1' // ATGG Gateway Endpoint
});

async function main() {
  const completion = await client.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'user', content: 'Customer SSN: 000-12-3456, summarize their account.' }
    ]
  });

  console.log(completion.choices[0].message.content);
  // SSN is automatically masked before reaching upstream model!
  console.log('Governance Telemetry:', completion.atgg_governance);
}

main();
```

---

## 🧪 Verification & Testing

The repository includes comprehensive unit and integration suites covering all 7 defense layers and enterprise RBAC:

```bash
# Run Core Governance & Accuracy Unit Tests (38/38 passing)
npm test

# Run Cybersecurity & RBAC Verification Suite (50/50 passing - 100% SOC2 Ready)
npm run test:security

# Run Production Build Validation
npm run build
```

---

## 📂 Project Structure

```
ai-trust-governance-gateway/
├── server/                       # Node.js Express Core Gateway
│   ├── engine/                   # 7-Layer Defense Modules
│   │   ├── inputNormalizer.js    # Layer 1: Normalization
│   │   ├── trustSafetyEngine.js  # Layer 2: Fast Classifier
│   │   ├── piiScrubber.js        # Layer 3: PII Quarantine
│   │   ├── aiArbiter.js          # Layer 5: Semantic Arbiter
│   │   └── circuitBreaker.js     # Resilience & Circuit Breakers
│   ├── security/                 # Cryptographic Security & RBAC
│   │   ├── cryptoEngine.js       # PBKDF2, HS256 JWT, AES-256-GCM, Merkle Chain
│   │   └── userStore.js          # Encrypted User Accounts & Rule Books
│   ├── store/                    # Data Repositories (Encrypted at Rest)
│   │   ├── users.json            # Credentials & Rulebooks (AES-256-GCM)
│   │   └── api_keys.json         # Scoped API Keys (AES-256-GCM)
│   ├── nemo_engine/              # Python NeMo Guardrails Engine
│   └── server.js                 # Primary Gateway Entrypoint
├── src/                          # React + Tailwind Dashboard UI
│   ├── components/               # UI Components
│   │   ├── Navbar.jsx            # Sleek Glass Pill Navigation & RBAC Controls
│   │   ├── AuthModal.jsx         # Secure Sign In & Sign Up Modal
│   │   ├── AuditLogsView.jsx     # Master / Personal Audit Log Ledger
│   │   ├── LiveGatewaySandbox.js # Interactive Threat Interception Sandbox
│   │   ├── UserRuleBookView.jsx  # Personal Account Rule Ledger
│   │   └── OwaspCompliance.jsx   # OWASP Top 10 Compliance Center
│   ├── App.jsx                   # Root Application & Least Privilege Routing
│   └── index.css                 # Custom Styling & Glassmorphic Utilities
├── extension/                    # Manifest V3 Chrome Browser Extension
├── test/                         # Comprehensive Cybersecurity Test Suites
├── .env.example                  # Environment Configuration Template
├── .gitignore                    # Git Ignore Rules
└── package.json                  # Dependencies & Scripts
```

---

## 🔒 Security & Data Privacy Guarantee

1. **Zero Secret Leakage**: API keys, SSNs, credit cards, and tokens are scrubbed in Layer 3 before dispatch to any LLM.
2. **Encrypted at Rest**: Persistent stores are protected by AES-256-GCM authenticated encryption.
3. **Separation of Concerns**: Credentials (`users.json`) and audit logs (`audit_logs.json`) are maintained in isolated storage files and never merged.
4. **Least Privilege**: Non-privileged accounts cannot view other users' logs, global security policies, or account rosters.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
