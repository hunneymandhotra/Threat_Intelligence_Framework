# Vantage Point: Threat Intelligence & OSINT Framework

**Vantage Point** is an advanced, high-performance Attack Surface Management and Threat Intelligence framework. It is designed to automatically map a target organization's digital footprint, analyze infrastructure for vulnerabilities, and scrape both live and historical assets for leaked secrets and API keys using a Dockerized security engine.

![Vantage Point Dashboard](https://img.shields.io/badge/Status-Production_Ready-brightgreen)
![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue)
![Docker](https://img.shields.io/badge/Docker-Required-2496ED)

## 🚀 Enterprise-Level Architecture
Unlike standard recon scripts, Vantage Point operates a fully decoupled, highly concurrent architecture:
- **Frontend Dashboard**: A sleek, dark-mode vanilla HTML/CSS/JS dashboard that polling a FastAPI backend.
- **Backend Orchestrator (Python/FastAPI)**: A high-concurrency engine using `asyncio` to manage parallel sub-tasks.
- **Headless Browser Engine (Playwright)**: Employs network interception to drop heavy visual assets (images/CSS) while exclusively scraping JavaScript files and API endpoints for lightning-fast analysis.
- **Historical Analysis (Wayback CDX)**: Dynamically fetches years of archived endpoints to catch rotated or forgotten API keys.
- **Dockerized Security Auditing (TruffleHog)**: Implements bulk-batching to execute a single, master security audit across thousands of scraped assets simultaneously, completely eliminating container-spinup overhead.
- **Reporting Engine**: Utilizes `jsPDF` and `jsPDF-AutoTable` to generate professional, vector-based PDF security reports instantly.

## 🕵️ Core Reconnaissance Phases
1. **Subdomain Enumeration**: Discovers domain footprints via passive DNS querying (crt.sh, HackerTarget).
2. **Security & DNS Checks**: Validates Mail Exchange (MX) servers, DNSSEC records, SPF, DMARC, and HTTP security headers.
3. **IP Concentration Analysis**: Resolves IPs and identifies infrastructure clusters (e.g., Cloudflare, AWS) to determine which subdomains expose origin IP addresses.
4. **Live Site Secret Scraping**: Deploys throttled, headless Playwright browsers to capture client-side code.
5. **Wayback Machine Deep-Dive**: Bypasses rate limits dynamically to scrape historical web archives.
6. **Master Security Audit**: Mounts all aggregated recon data into a temporary TruffleHog container, identifying hardcoded secrets (AWS, Stripe, Slack tokens, etc.) via deep regex and entropy analysis.

## ⚙️ Installation & Usage

### Prerequisites
- Docker & Docker Compose (Required for TruffleHog engine)
- Python 3.10+

### Quick Start
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/vantage-point.git
   cd vantage-point/frnt_end_cyber
   ```
2. Build and start the infrastructure via Docker:
   ```bash
   docker compose up --build -d
   ```
3. Open your browser and navigate to the dashboard:
   ```text
   http://localhost:8000
   ```
4. Enter a target domain (e.g., `example.com`) and click **Start Analysis**.

## 🛡️ Responsible Use
This tool is built for educational purposes, security researchers, and authorized bug bounty hunting. Do not use Vantage Point against targets without explicit, authorized permission.
