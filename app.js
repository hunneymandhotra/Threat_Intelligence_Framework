document.addEventListener('DOMContentLoaded', () => {
    // Current year for footer
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const domainInput = document.getElementById('domainInput');
    const scanBtn = document.getElementById('scanBtn');
    const errorMsg = document.getElementById('errorMsg');
    
    const loadingSection = document.getElementById('loadingSection');
    const resultsSection = document.getElementById('resultsSection');
    
    const loaderTextList = document.getElementById('loaderTextList');
    const progressBar = document.getElementById('progressBar');
    
    const btnExportPdf = document.getElementById('btnExportPdf');

    // Tab switching logic
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            // Remove active class from all tabs
            tabs.forEach(t => t.classList.remove('active'));
            // Hide all tab contents
            tabContents.forEach(c => c.classList.add('hidden'));
            
            // Add active class to clicked tab
            tab.classList.add('active');
            // Show corresponding content
            const contentId = tab.getAttribute('data-tab');
            const contentEl = document.getElementById(contentId);
            if (contentEl) contentEl.classList.remove('hidden');
        });
    });

    // Handle scan start
    if (scanBtn) scanBtn.addEventListener('click', startScan);
    if (domainInput) domainInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') startScan();
    });

    function isValidTransaction(tx) {
        // Basic validation for transaction ID (e.g. TXN-12345 or just digits)
        return tx.length > 3;
    }

    async function startScan() {
        if (!domainInput) return;
        const targetTx = domainInput.value.trim().toUpperCase();
        if (!targetTx || !isValidTransaction(targetTx)) {
            if (errorMsg) errorMsg.classList.remove('hidden');
            return;
        }
        
        if (errorMsg) errorMsg.classList.add('hidden');
        const scanSection = document.querySelector('.scan-section');
        if (scanSection) scanSection.classList.add('hidden');
        if (resultsSection) resultsSection.classList.add('hidden');
        if (loadingSection) loadingSection.classList.remove('hidden');
        
        // Simulating the multi-layered analysis steps
        const steps = [
            "[*] Initializing ensemble learning models...",
            `[*] Target locked: ${targetTx}`,
            "[*] Fetching transaction history and context...",
            "[*] Running Random Forest classifier...",
            "[*] Running Gradient Boosting analysis (XGBoost)...",
            "[*] Cross-validating with Isolation Forest...",
            "[*] Evaluating transaction behavioral patterns...",
            "[*] Checking against known fraud signatures...",
            "[*] Aggregating risk scores...",
            "[+] Analysis complete."
        ];

        if (loaderTextList) loaderTextList.innerHTML = '';
        if (progressBar) progressBar.style.width = '0%';

        for (let i = 0; i < steps.length; i++) {
            await simulateDelay(600 + Math.random() * 800);
            if (!loaderTextList) continue;
            const li = document.createElement('li');
            li.textContent = steps[i];
            
            // Highlight specific lines
            if(steps[i].includes("[+]") && li.style) li.style.color = "var(--success)";
            if(steps[i].includes("locked") && li.style) li.style.color = "var(--accent)";
            
            loaderTextList.appendChild(li);
            
            // Scroll to bottom
            const ulElement = loaderTextList.parentElement;
            if (ulElement) ulElement.scrollTop = ulElement.scrollHeight;
            
            if (progressBar) progressBar.style.width = `${((i + 1) / steps.length) * 100}%`;
        }

        await simulateDelay(500);
        showResults(targetTx);
    }

    function simulateDelay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function showResults(tx) {
        if (loadingSection) loadingSection.classList.add('hidden');
        if (resultsSection) resultsSection.classList.remove('hidden');
        
        // Populate header
        const targetEl = document.getElementById('targetDomainDisplay');
        if (targetEl) targetEl.textContent = tx;
        const now = new Date();
        const dateEl = document.getElementById('scanDateDisplay');
        if (dateEl) dateEl.textContent = `Analyzed on ${now.toLocaleDateString()} at ${now.toLocaleTimeString()}`;

        // Generate synthetic mock data based on domain
        const mockData = generateMockData(tx);
        
        // Update stats
        const statSub = document.getElementById('statSubdomains');
        const statEmail = document.getElementById('statEmailRisks');
        const statExp = document.getElementById('statExposures');
        if (statSub) {
            statSub.textContent = mockData.riskScore;
            if (mockData.riskScore > 80) statSub.className = "stat-value danger";
            else if (mockData.riskScore > 50) statSub.className = "stat-value warning";
            else statSub.className = "stat-value";
        }
        if (statEmail) statEmail.textContent = mockData.anomalies;
        if (statExp) statExp.textContent = mockData.confidence + "%";
        
        // Populate tables and cards
        populateTransactionDetails(mockData.details);
        populateModelPredictions(mockData.models);
        populateRiskFactors(mockData.riskFactors);
    }

    function generateMockData(tx) {
        const isHighRisk = Math.random() > 0.5;
        const riskScore = isHighRisk ? Math.floor(Math.random() * 20 + 80) : Math.floor(Math.random() * 30 + 10);
        const anomalies = isHighRisk ? Math.floor(Math.random() * 4 + 2) : 0;
        const confidence = (Math.random() * 5 + 94).toFixed(1);

        const details = [
            { field: 'Amount', value: '$1,249.99', type: 'Financial', status: isHighRisk ? 403 : 200 },
            { field: 'Merchant Category', value: 'Electronics', type: 'Categorical', status: 200 },
            { field: 'Location', value: 'IP: 192.168.1.45 (New Device)', type: 'Contextual', status: isHighRisk ? 401 : 200 },
            { field: 'Time', value: '03:14 AM Local Time', type: 'Temporal', status: isHighRisk ? 403 : 200 },
            { field: 'Distance from Home', value: '450 Miles', type: 'Geospatial', status: isHighRisk ? 401 : 200 }
        ];

        const models = [
            {
                rf: { value: `Score: ${(riskScore + Math.random()*5 - 2).toFixed(1)} / 100`, isSecure: !isHighRisk },
                xgb: { value: `Score: ${(riskScore + Math.random()*5 - 2).toFixed(1)} / 100`, isSecure: !isHighRisk },
                iforest: { value: isHighRisk ? 'Anomaly Detected (Outlier)' : 'Normal Transaction', isSecure: !isHighRisk }
            }
        ];

        const riskFactors = isHighRisk ? [
            { feature: 'Time of Day', value: '03:14 AM', expected: '08:00 AM - 10:00 PM', impact: 'High' },
            { feature: 'IP Location', value: 'Unknown IP', expected: 'Known Home/Work IP', impact: 'Critical' },
            { feature: 'Transaction Amount', value: '$1,249.99', expected: '< $500.00 (Historical)', impact: 'Medium' }
        ] : [
            { feature: 'Merchant', value: 'Familiar', expected: 'Familiar', impact: 'Low' }
        ];

        return { riskScore, anomalies, confidence, details, models: models[0], riskFactors };
    }

    function populateTransactionDetails(details) {
        const tbody = document.querySelector('#subdomainTable tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        details.forEach(det => {
            let statusBadge = '';
            if (det.status === 200) statusBadge = `<span class="badge badge-success">Normal</span>`;
            else if (det.status === 403) statusBadge = `<span class="badge badge-warning">Unusual</span>`;
            else if (det.status === 401) statusBadge = `<span class="badge badge-danger">Suspicious</span>`;
            else statusBadge = `<span class="badge badge-neutral">${det.status}</span>`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${det.field}</strong></td>
                <td><span class="code-snippet" style="color:var(--text-main); border:none; padding:0;">${det.value}</span></td>
                <td>${det.type}</td>
                <td>${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    function populateModelPredictions(modelsData) {
        const container = document.getElementById('emailSecurityCards');
        if (!container) return;
        container.innerHTML = '';

        const records = [
            { title: 'Random Forest', tooltip: 'Ensemble decision trees model', data: modelsData.rf },
            { title: 'XGBoost', tooltip: 'Extreme Gradient Boosting', data: modelsData.xgb },
            { title: 'Isolation Forest', tooltip: 'Anomaly detection model', data: modelsData.iforest }
        ];

        records.forEach(rec => {
            const icon = rec.data.isSecure ? `<i class="fa-solid fa-check-circle warning" style="color:var(--success)"></i>` : `<i class="fa-solid fa-triangle-exclamation danger"></i>`;
            const statusMsg = rec.data.isSecure ? `<span style="color:var(--success)">Low Risk</span>` : `<span style="color:var(--danger)">High Risk Flag</span>`;
            
            const card = document.createElement('div');
            card.className = 'record-card';
            card.innerHTML = `
                <div class="record-header">
                    <h4>${rec.title}</h4>
                    <span title="${rec.tooltip}"><i class="fa-regular fa-circle-question" style="color:var(--text-muted)"></i></span>
                </div>
                <div class="record-value">${rec.data.value}</div>
                <div class="record-status">
                    ${icon} ${statusMsg}
                </div>
            `;
            container.appendChild(card);
        });
    }

    function populateRiskFactors(riskFactors) {
        const tbody = document.querySelector('#exposureTable tbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        if (riskFactors.length === 0 || riskFactors[0].impact === 'Low') {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="4" style="text-align:center; color:var(--text-muted);">No significant risk factors found.</td>`;
            tbody.appendChild(tr);
            return;
        }
        
        riskFactors.forEach(rf => {
            let severityBadge = '';
            if (rf.impact === 'Critical') severityBadge = `<span class="badge badge-danger">Critical</span>`;
            else if (rf.impact === 'High') severityBadge = `<span class="badge badge-warning" style="background:rgba(239,68,68,0.5); color:#fff;">High</span>`;
            else severityBadge = `<span class="badge badge-warning">Medium</span>`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><span style="word-break: break-all;">${rf.feature}</span></td>
                <td><strong>${rf.value}</strong></td>
                <td><span class="code-snippet">${escapeHtml(rf.expected)}</span></td>
                <td>${severityBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/\"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }

    // PDF Export functionality utilizing html2pdf
    if (btnExportPdf) {
        btnExportPdf.addEventListener('click', () => {
            // Force all tabs to display logic for print context handled by CSS.
            // Wait, html2pdf requires standard display rules. We will temporarily remove 'hidden' class 
            // from all tab-content blocks right before converting, then restore them.
            
            const element = document.getElementById('report-container');
            if (!element) return;
            
            // Prepare DOM for PDF
            const tabContents = document.querySelectorAll('.tab-content');
            tabContents.forEach(c => c.classList.remove('hidden'));
            
            // Hide UI buttons 
            document.querySelectorAll('.hide-on-print').forEach(el => el.classList.add('hidden'));

            // Options for PDF
            const filename = `Fraud_Analysis_Report_${document.getElementById('targetDomainDisplay').textContent}.pdf`;
            const opt = {
                margin:       10,
                filename:     filename,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            // Generate PDF
            html2pdf().set(opt).from(element).save().then(() => {
                // Restore UI state
                document.querySelectorAll('.hide-on-print').forEach(el => el.classList.remove('hidden'));
                
                // Restore tab visibility states 
                // the active tab should remain active
                const activeTab = document.querySelector('.tab-btn.active');
                const activeTabId = activeTab ? activeTab.getAttribute('data-tab') : null;
                tabContents.forEach(c => {
                    if (activeTabId && c.id !== activeTabId) {
                        c.classList.add('hidden');
                    }
                });
            });
        });
    }
});
