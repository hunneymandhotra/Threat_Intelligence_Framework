'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { generateReport } from '../../lib/mockData';

function LeaksContent() {
  const searchParams = useSearchParams();
  const domain = searchParams.get('domain');

  if (!domain) {
    return (
      <div className="max-w-md mx-auto text-center space-y-6 py-20 animate-in fade-in duration-500">
        <div className="text-red-500 font-mono text-xs uppercase tracking-widest">[!] Target Scope Required</div>
        <h2 className="text-2xl font-black text-white">No active domain scope locked.</h2>
        <p className="text-slate-500 text-xs font-mono">
          Please run a scan from the main console first to view sensitive exposures.
        </p>
        <Link 
          href="/" 
          className="inline-block bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs px-6 py-3 rounded-xl uppercase tracking-wider transition-all"
        >
          Return to Console
        </Link>
      </div>
    );
  }

  // Load from localStorage or mockData fallback
  let reportData: any = null;
  let isLive = false;

  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(`live_report_${domain}`);
    if (cached) {
      try {
        reportData = JSON.parse(cached);
        isLive = true;
      } catch (e) {
        // Fallback
      }
    }
  }

  if (!reportData) {
    reportData = generateReport(domain);
  }

  const exposures = reportData.exposures || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-black text-white tracking-tight">
              Sensitive <span className="text-red-500">Exposures</span>
            </h2>
            <span className={`text-[9px] font-mono border font-bold px-2 py-0.5 rounded ${
              isLive 
                ? 'border-green-500/30 text-green-400 bg-green-500/5' 
                : 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5'
            }`}>
              {isLive ? 'LIVE DATA' : 'SIMULATED DATA'}
            </span>
          </div>
          <p className="text-xs text-slate-500 font-mono mt-1">
            Exposed API keys, config settings, database credentials, and environments
          </p>
        </div>
        <span className="text-[10px] font-mono text-red-400 bg-red-950/20 px-3 py-1.5 rounded-full border border-red-500/20 uppercase tracking-widest align-middle self-start sm:self-center">
          Target: {domain}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {exposures.length === 0 ? (
          <div className="glass-container p-8 text-center text-slate-500 font-mono text-xs">
            [+] No sensitive credential exposures or backup files found in passive indexes.
          </div>
        ) : (
          exposures.map((leak: any, i: number) => {
            const severity = leak.severity || 'High';
            const isCritical = severity.toLowerCase() === 'critical';
            const isHigh = severity.toLowerCase() === 'high';
            
            let severityBadge = 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5';
            let cardBorder = 'border-white/5';
            let glow = '';

            if (isCritical) {
              severityBadge = 'border-red-500/30 text-red-500 bg-red-500/5';
              cardBorder = 'border-red-500/20';
              glow = 'shadow-[0_0_20px_rgba(239,68,68,0.03)]';
            } else if (isHigh) {
              severityBadge = 'border-orange-500/30 text-orange-400 bg-orange-500/5';
              cardBorder = 'border-orange-500/20';
              glow = 'shadow-[0_0_20px_rgba(249,115,22,0.02)]';
            }

            return (
              <div 
                key={i} 
                className={`p-6 bg-slate-950/50 backdrop-blur-xl border rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:scale-[1.01] transition-all duration-300 ${cardBorder} ${glow}`}
              >
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-mono border font-black px-2 py-0.5 rounded ${severityBadge}`}>
                      {severity.toUpperCase()} PRIORITY
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">{leak.type}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-200 truncate font-mono" title={leak.path}>
                    {leak.path}
                  </h3>
                  
                  {/* Code snippet display */}
                  <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg font-mono text-[11px] text-red-400/90 overflow-x-auto custom-scrollbar max-w-full">
                    <code>{leak.snippet}</code>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function LeaksPage() {
  return (
    <Suspense fallback={
      <div className="max-w-6xl mx-auto py-20 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
        Loading Sensitive Leaks...
      </div>
    }>
      <LeaksContent />
    </Suspense>
  );
}