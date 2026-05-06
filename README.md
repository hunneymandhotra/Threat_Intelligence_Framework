# Threat Intel & Recon Framework

Automated Passive Reconnaissance and Attack Surface Analyzer. 

This tool serves as an OSINT (Open Source Intelligence) and attack surface mapping dashboard. It simulates a multi-layered analysis of a target domain by performing passive DNS queries, identifying subdomains, verifying email security records (SPF/DKIM/DMARC), and scanning for exposed sensitive data.

## Features
- **Passive Reconnaissance Simulation**: Simulates the discovery of subdomains via certificate logs and fuzzing.
- **Email Security Assessment**: Validates DNS records critical to preventing email spoofing and phishing.
- **Sensitive Data Exposure Check**: Simulates the scraping of exposed endpoints to detect hardcoded credentials and internal metadata.
- **Dynamic Report Generation**: Clean, interactive UI with tabs to easily filter between Attack Surface Mapping, Email Security Verification, and Sensitive Data Exposure.
- **PDF Export**: Generate an instant "Security Report" PDF.

## Tech Stack
- **HTML5 & CSS3**: Features a responsive layout, modern dark-mode aesthetics, custom CSS variables, and sleek hover animations. No heavy external CSS libraries.
- **Vanilla JavaScript**: Handles state management, UI tab switching, asynchronous task simulation, mock data generation, and DOM manipulation.
- **FontAwesome & Google Fonts**: Integrates 'Inter' and 'Fira Code' fonts with FontAwesome icons.
- **html2pdf.js**: Used for client-side document export.

## Running the Application
1. Clone the repository.
2. Open `index.html` in your browser.
3. Enter a target domain (e.g., `example.com`) and click **Start Analysis** to view the results.

*(Note: Data shown is dynamically generated mock data designed to simulate real-world reconnaissance findings for demonstration purposes.)*
