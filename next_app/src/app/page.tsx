'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { generateReport } from '../lib/mockData';
import RiskGauge from '../components/RiskGuage';

function DashboardHome() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainParam = searchParams.get('domain');

  const [inputVal, setInputVal] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  // Health status
  const [isBackendOnline, setIsBackendOnline] = useState<boolean | null>(null);

  // Scanning state
  const [isScanning, setIsScanning] = useState(false);
  const [scanLogs, setScanLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const logsEndRef = useRef<HTMLDivElement | null>(null);

  // Check backend status on mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        setIsBackendOnline(data.online);
      } catch (err) {
        setIsBackendOnline(false);
      }
    };
    checkHealth();
  }, [domainParam]);

  // Auto scroll terminal logs
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [scanLogs]);

  // Handle URL change
  useEffect(() => {
    if (domainParam) {
      setInputVal(domainParam);
    } else {
      setInputVal('');
    }
  }, [domainParam]);

  const isValidDomain = (val: string) => {
    const regex = /^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9]\.[a-zA-Z]{2,}$/;
    return regex.test(val);
  };

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const domain = inputVal.trim().toLowerCase();
    
    if (!domain || !isValidDomain(domain)) {
      setErrorMsg('Please enter a valid domain name (e.g., target.com).');
      return;
    }

    setErrorMsg('');
    
    if (isBackendOnline) {
      startRealBackendScan(domain);
    } else {
      startScanningAnimation(domain);
    }
  };

  // 1. REAL BACKEND SCAN ENGINE
  const startRealBackendScan = async (domain: string) => {
    setIsScanning(true);
    setProgress(10);
    setScanLogs(["[*] Contacting Vantage security orchestrator...", "[*] Initializing Docker containers..."]);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain })
      });

      if (!res.ok) {
        throw new Error(await res.text());
      }

      const { job_id } = await res.json();
      setScanLogs(prev => [...prev, `[+] Job queued successfully. Identifier: ${job_id}`]);

      // Start polling status
      let pollCount = 0;
      const pollInterval = setInterval(async () => {
        try {
          pollCount++;
          const statusRes = await fetch(`/api/status/${job_id}`);
          if (!statusRes.ok) return;

          const job = await statusRes.json();
          
          // Set progress percentage estimates
          if (job.status === 'running') {
            setProgress(Math.min(90, 15 + pollCount * 5));
          }

          // Append new logs if different
          if (job.progress) {
            setScanLogs(prev => {
              if (prev[prev.length - 1] !== job.progress) {
                return [...prev, job.progress];
              }
              return prev;
            });
          }

          if (job.status === 'completed') {
            clearInterval(pollInterval);
            setProgress(100);
            setScanLogs(prev => [...prev, "[+] Scrapes structured. Master security audit finished.", "[+] Analysis complete."]);
            
            // Cache findings in localStorage
            localStorage.setItem(`live_report_${domain}`, JSON.stringify(job.result));
            
            setTimeout(() => {
              setIsScanning(false);
              router.push(`/?domain=${encodeURIComponent(domain)}`);
            }, 800);
          } else if (job.status === 'failed') {
            clearInterval(pollInterval);
            setIsScanning(false);
            setErrorMsg(`Scan Failed: ${job.error || 'Unknown orchestrator error.'}`);
          }
        } catch (pollErr) {
          // Ignore transient network glitches during scan
        }
      }, 1500);

    } catch (err: any) {
      setIsScanning(false);
      setErrorMsg(`Orchestrator Connection Error: ${err.message || 'Check if FastAPI is running.'}`);
    }
  };

  // 2. SIMULATED MOCK SCAN FALLBACK
  const startScanningAnimation = (domain: string) => {
    setIsScanning(true);
    setProgress(0);
    setScanLogs([]);

    const steps = [
      "[*] Initializing analysis engine...",
      `[*] Target locked: ${domain}`,
      "[*] Performing passive DNS querying...",
      "[*] Discovering subdomains via public certificate logs...",
      "[*] Fuzzing for active subdomains...",
      "[*] Verifying SMTP servers and email DNS records (SPF/DKIM/DMARC)...",
      "[*] Scraping exposed endpoints for JavaScript files...",
      "[*] Running pattern-matching algorithms for API keys & credentials...",
      "[*] Aggregating and classifying threat vectors...",
      "[+] Analysis complete."
    ];

    let currentStep = 0;
    
    const runNextStep = () => {
      if (currentStep < steps.length) {
        setScanLogs(prev => [...prev, steps[currentStep]]);
        currentStep++;
        const nextProgress = Math.round((currentStep / steps.length) * 100);
        setProgress(nextProgress);
        
        const delay = 400 + Math.random() * 500;
        setTimeout(runNextStep, delay);
      } else {
        setTimeout(() => {
          setIsScanning(false);
          // Clear any historical live cache to ensure it reads mock data cleanly
          localStorage.removeItem(`live_report_${domain}`);
          router.push(`/?domain=${encodeURIComponent(domain)}`);
        }, 600);
      }
    };

    setTimeout(runNextStep, 200);
  };

  // If scanning, show the console
  if (isScanning) {
    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-black tracking-tight text-white uppercase italic">
            RECON<span className="text-cyan-500">_SCANNING</span>
          </h2>
          <p className="text-slate-500 font-mono text-[10px] uppercase tracking-widest">
            {isBackendOnline ? 'Vantage OSINT Engine: Live Scan' : 'Vantage Engine: Simulated Scan'}
          </p>
        </div>

        <div className="glass-container p-6 overflow-hidden border border-cyan-500/20 shadow-[0_0_30px_rgba(6,182,212,0.05)]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping"></span>
              Console Output
            </span>
            <span className="text-[10px] font-mono text-slate-500">{progress}%</span>
          </div>

          <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-900 font-mono text-[11px] h-64 overflow-y-auto custom-scrollbar space-y-2 text-cyan-500/80">
            {scanLogs.map((log, index) => {
              let color = 'text-cyan-400/80';
              if (log.includes('[+]') || log.includes('complete')) color = 'text-green-400 font-semibold';
              if (log.includes('[ERROR]')) color = 'text-red-500 font-bold';
              if (log.includes('locked')) color = 'text-cyan-300 font-semibold';
              
              return (
                <div key={index} className={color}>
                  {log}
                </div>
              );
            })}
            <div ref={logsEndRef}></div>
          </div>

          <div className="w-full h-1.5 bg-slate-900 rounded-full mt-6 overflow-hidden">
            <div 
              className="h-full bg-cyan-500 transition-all duration-300 ease-out shadow-[0_0_10px_#06b6d4]"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>
      </div>
    );
  }

  // If a domain has been scanned, show results
  if (domainParam) {
    // Read from localStorage (live) or generate mock data
    let reportData;
    let isLiveResult = false;
    
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(`live_report_${domainParam}`);
      if (cached) {
        try {
          reportData = JSON.parse(cached);
          isLiveResult = true;
        } catch (e) {
          // Fallback to mock
        }
      }
    }

    if (!reportData) {
      reportData = generateReport(domainParam);
    }

    // Dynamic risk score calculation for live data if not present
    const riskScore = reportData.riskScore !== undefined 
      ? reportData.riskScore 
      : (90 - (reportData.subdomains?.length || 0) * 2 - (reportData.exposures?.length || 0) * 10);

    const safeRiskScore = Math.max(10, Math.min(98, riskScore));
    const dateStr = new Date().toLocaleDateString();

    return (
      <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6 print:border-none">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-4xl font-black text-white tracking-tight">
                Target Scope: <span className="text-cyan-500 font-mono">{domainParam}</span>
              </h2>
              <span className={`text-[9px] font-mono border font-bold px-2 py-0.5 rounded ${
                isLiveResult 
                  ? 'border-green-500/30 text-green-400 bg-green-500/5' 
                  : 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5'
              }`}>
                {isLiveResult ? 'LIVE PROFILE' : 'SIMULATED PROFILE'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-1">
              Assessment generated on {dateStr}
            </p>
          </div>
          <div className="flex gap-3 print:hidden">
            <button 
              onClick={() => window.print()}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs px-6 py-3 rounded-xl font-bold font-mono text-slate-300 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              PDF Report
            </button>
            <button 
              onClick={() => router.push('/')}
              className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs px-6 py-3 rounded-xl font-black tracking-wider transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-cyan-900/20"
            >
              Scan New
            </button>
          </div>
        </div>

        {/* Stats Grid & Risk Gauge */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <RiskGauge score={safeRiskScore} />

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link 
              href={`/subdomains?domain=${encodeURIComponent(domainParam)}`}
              className="glass-container p-6 flex flex-col justify-between hover:scale-[1.02] cursor-pointer"
            >
              <div className="text-slate-500 font-mono text-[9px] uppercase tracking-wider">Subdomains Map</div>
              <div className="text-4xl font-black text-cyan-400 my-4">{reportData.subdomains?.length || 0}</div>
              <div className="text-[10px] font-mono text-cyan-500 flex items-center gap-1">
                View Host Addresses →
              </div>
            </Link>

            <Link 
              href={`/email-security?domain=${encodeURIComponent(domainParam)}`}
              className={`glass-container p-6 flex flex-col justify-between hover:scale-[1.02] cursor-pointer ${
                reportData.emailRiskCount > 0 ? 'border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.02)]' : ''
              }`}
            >
              <div className="text-slate-500 font-mono text-[9px] uppercase tracking-wider">Email Security</div>
              <div className={`text-4xl font-black my-4 ${reportData.emailRiskCount > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
                {reportData.emailRiskCount || 0}
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                {reportData.emailRiskCount > 0 ? 'Misconfigurations Alerted' : 'All Protocol Secure'}
              </div>
            </Link>

            <Link 
              href={`/leaks?domain=${encodeURIComponent(domainParam)}`}
              className="glass-container p-6 flex flex-col justify-between hover:scale-[1.02] cursor-pointer border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.02)]"
            >
              <div className="text-slate-500 font-mono text-[9px] uppercase tracking-wider">Sensitive Leaks</div>
              <div className="text-4xl font-black text-red-500 my-4">{reportData.exposures?.length || 0}</div>
              <div className="text-[10px] font-mono text-red-400">
                Threat Credentials Exposed
              </div>
            </Link>
          </div>
        </div>

        {/* Live Intelligence Feed summary section */}
        <div className="glass-container p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h3 className="font-mono text-xs text-slate-400 uppercase tracking-widest">Recon Intelligence Feed</h3>
            <span className="flex items-center gap-2">
              <span className="status-pulse"></span>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Engine Active</span>
            </span>
          </div>
          <div className="font-mono text-xs text-cyan-500/80 space-y-3 p-2 h-44 overflow-y-auto custom-scrollbar">
            <p className="text-green-500/90">[+] DNS Record Resolved successfully for: {domainParam}</p>
            <p className="text-slate-400">[+] Discovered {reportData.subdomains?.length || 0} subdomains in active namespaces</p>
            {reportData.emailRiskCount > 0 ? (
              <p className="text-yellow-500">[!] Detected {reportData.emailRiskCount} misconfiguration vulnerabilities in SPF/DMARC/DKIM protocols</p>
            ) : (
              <p className="text-green-500">[+] Email authentication protocols configured correctly</p>
            )}
            {(reportData.exposures || []).map((exp: any, idx: number) => (
              <p key={idx} className="text-red-500">
                [!] EXPOSURE ALERT ({exp.severity || 'HIGH'}): Found {exp.type || 'Secret Leak'} at {exp.path}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Default scan console input page
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-1000 mt-8">
      <div className="text-center space-y-3">
        <h1 className="text-5xl font-black tracking-tighter text-white">
          RECON<span className="text-cyan-500">_INTEL</span>
        </h1>
        <p className="text-slate-500 font-mono text-xs tracking-widest uppercase">Autonomous Threat Profiling System</p>
      </div>

      <div className="glass-container p-8 border border-white/5 relative overflow-hidden">
        <form onSubmit={handleScanSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                Scan Target Domain
              </label>
              
              {/* Health check status indicator */}
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider">
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isBackendOnline === null ? 'bg-slate-600' : isBackendOnline ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : 'bg-yellow-500 shadow-[0_0_8px_#eab308]'
                }`}></span>
                <span className={isBackendOnline ? 'text-green-400' : 'text-yellow-500'}>
                  {isBackendOnline === null ? 'Checking Node...' : isBackendOnline ? 'Engine Online (Live)' : 'Engine Offline (Simulated)'}
                </span>
              </span>
            </div>
            <div className="flex gap-4">
              <input 
                type="text" 
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="ENTER TARGET DOMAIN (E.G. TARGET.COM)..." 
                className="flex-1 bg-slate-950/50 border border-slate-800 rounded-2xl px-6 py-4 font-mono text-cyan-400 placeholder-slate-700 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-all text-sm"
              />
              <button 
                type="submit"
                className="bg-cyan-600 hover:bg-cyan-500 px-10 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all hover:scale-[1.03] active:scale-[0.97] shadow-lg shadow-cyan-900/20 shrink-0"
              >
                Start Profiler
              </button>
            </div>
          </div>
          {errorMsg && (
            <div className="text-red-500 font-mono text-xs animate-pulse">
              [!] {errorMsg}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="max-w-4xl mx-auto py-20 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
        Loading Reconstruct Intel System...
      </div>
    }>
      <DashboardHome />
    </Suspense>
  );
}