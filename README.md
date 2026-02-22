it # Bug Hunter - AI Security Analyst 🛡️

**Bug Hunter** is a professional Chrome Extension designed for security researchers, bug bounty hunters, and developers. It automates the detection of common web vulnerabilities, performs deep DOM analysis, and provides a suite of OSINT & QA tools directly in the browser.

> **New in v1.0**: AI-Powered Root Cause Analysis, Session Timeline, and Privacy Trust Dashboard.

## ✨ Key Features

### 🧠 AI Reasoning Engine
*Go beyond simple detection. Understand the "Why".*
- **Root Cause Analysis**: Explains technical defects (e.g., "Missing Input Validation").
- **Privacy Impact**: Assesses risks to user data (GDPR/CCPA/PII).
- **Smart Fixes**: Generates code patches and config corrections.
- **Verification Steps**: Provides safe steps to reproduce findings manually.

### ⏱️ Session Timeline
*Visualize your attack surface over time.*
- **Event Stream**: Tracks Page Loads, API Requests, and Cookie Changes in real-time.
- **Attack Surface**: See exactly when a vulnerability was triggered during your session.

### 🔍 Automated Scanning
- **DOM XSS**: Analyzes sources and sinks in real-time.
- **Secrets & Tokens**: Detects exposed API keys (AWS, Google, Stripe) and JWTs.
- **API Discovery**: Maps hidden API endpoints from network traffic.
- **Privacy Monitor**: Flags third-party trackers and cross-site cookies.
- **Shadow DOM**: Inspects encapsulated components.

### 🌍 OSINT & Recon
- **Passive Intel**: One-click lookups on Wayback Machine, CRT.sh, Shodan, and VirusTotal.
- **Google Dorks**: Instant queries for exposed logs, backups, and config files.
- **Tech Stack**: Integrated BuiltWith analysis.

### 🛡️ Trust & Transparency
- **Trust Dashboard**: View exactly what permissions (ActiveTab, WebRequest) are used and why.
- **Data Preview**: Inspect the exact JSON payload sent to AI providers before it leaves your browser.
- **Local-First**: All scanning happens locally. No data is sent to our servers.

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-repo/bug-hunter.git
   cd bug-hunter
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the extension**
   ```bash
   npm run build
   ```
   This will generate a `dist` folder.

4. **Load in Chrome**
   - Open `chrome://extensions/`
   - Enable **Developer mode** (top right).
   - Click **Load unpacked**.
   - Select the `dist` folder.

## 📖 Usage Guide

For a detailed walkthrough of the new AI and Timeline features, see [WALKTHROUGH.md](docs/WALKTHROUGH.md).

1. **Dashboard**: 
   - Open the extension popup to see a live "Risk Score".
   - Switch between **Findings**, **Timeline**, and **Settings** tabs.
   
2. **AI Remediation**:
   - Click on any finding to expand it.
   - Select the **Smart Fix** tab (Sparkles icon) to request AI analysis.

3. **Recon Module**:
   - Returns deeper insights into the target domain using external tools.
   
4. **Exporting**:
   - Export findings as **SARIF** (for GitHub Security), **JSON**, or **PDF**.

## 🤝 Contributing
Pull requests are welcome! Please ensure you run type checks before submitting:
```bash
npm run build
```

---
*Built for the security community.*
