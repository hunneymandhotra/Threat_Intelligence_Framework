# Ensemble Fraud Detection System - Dashboard

This is the frontend dashboard for the **Ensemble Fraud Detection System**, built to analyze credit card transactions in real-time and provide risk assessments based on machine learning ensemble models (Random Forest, XGBoost, Isolation Forest).

## Features
- **Real-Time Analysis Simulation**: Watch the terminal seamlessly execute ML analysis steps as it pulls transaction data and aggregates model scores.
- **Risk Assessment Grid**: Clean, glanceable metrics for the transaction's overall Risk Score, Anomalies Detected, and Model Confidence.
- **Detailed Breakdowns**: 
  - **Transaction Details**: Understand the specific financial, categorical, and geospatial features of the transaction.
  - **Model Predictions**: See how each individual ML model voted on the transaction.
  - **Risk Factors**: Identify exactly which features triggered anomaly alerts (e.g., unusual time, suspicious IP location).
- **PDF Export**: Generate an instant, formatted "Fraud Analysis Report" with a click of a button.

## Tech Stack
- **HTML5 & CSS3**: Custom-built with modern, dark-mode styling and glassmorphism elements. No heavy CSS frameworks used.
- **Vanilla JavaScript**: Handles all the dynamic rendering, mock data generation, tab switching, and terminal animations without the need for external libraries like React or Vue.
- **FontAwesome & Google Fonts**: Inter (UI font) and Fira Code (monospace terminal font).
- **html2pdf.js**: Used for client-side PDF report generation.

## How to Run Locally
1. Clone the repository.
2. Open `index.html` directly in your favorite web browser (no build steps or package installations required).
3. Alternatively, serve it via a local development server:
   ```bash
   python3 -m http.server 8000
   ```
   Then navigate to `http://localhost:8000`.

## Usage
Simply enter any Transaction ID (e.g., `TXN-82914`) into the search bar and click **Analyze Transaction**. The dashboard will simulate the analysis and present a complete risk breakdown. Note that the data currently generated is randomized mock data intended to demonstrate both "Normal" and "High Risk" UI states.
