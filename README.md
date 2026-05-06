# Vantage Point: Threat Intelligence Model

**Vantage Point** is an Attack Surface Management and Threat Intelligence dashboard designed to scan input domains (e.g., `abcd.com`) for their overall security posture.

## Architecture
- **Frontend**: HTML5 / CSS3 / Vanilla JS (with modern UI/UX).
- **Backend (Integration Ready)**: Python + TruffleHog (Designed to consume API endpoints or generated JSON from the backend).

## Core Features
1. **Attack Surface Management (Subdomains)**: Discovers and maps subdomains via passive DNS querying and active enumeration to reveal the domain's footprint.
2. **Core Entity Mapping (WHOIS & MX Lookup)**: Extracts domain registration details and validates Mail Exchange servers and DNSSEC records.
3. **Hardcoded Secrets Detection (TruffleHog Scanner)**: Simulates the results of a deep TruffleHog scan, exposing hardcoded API keys (AWS, Slack, Stripe, etc.), internal DB URIs, and sensitive metadata leaked across the domain's footprint.
4. **PDF Reporting**: Generates a well-drafted, professional PDF report of the entire security posture analysis with a single click.

## Running the Dashboard Locally
1. Clone the repository.
2. Open `index.html` directly in your browser.
3. Enter a target domain and click **Start Analysis**.

*(Note: The current frontend uses an internal mock data generator in `app.js` to simulate the analysis flow. This logic is structured to be easily replaced with actual API calls to your Python/TruffleHog backend.)*
