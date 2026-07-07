'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { generateReport } from '../../lib/mockData';

function SubdomainsContent() {
  const searchParams = useSearchParams();
  const domain = searchParams.get('domain');

  if (!domain) {
    return (
      <div className="max-w-md mx-auto text-center space-y-6 py-20 animate-in fade-in duration-500">
        <div className="text-red-500 font-mono text-xs uppercase tracking-widest">[!] Target Scope Required</div>
        <h2 className="text-2xl font-black text-white">No active domain scope locked.</h2>
        <p className="text-slate-500 text-xs font-mono">
          Please run a scan from the main console first to view the Attack Surface Mapping.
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

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-black text-white tracking-tight">
              Attack Surface: <span className="text-cyan-500">Subdomains</span>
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
            Enumerated host addresses and network servers
          </p>
        </div>
        <span className="text-[10px] font-mono text-cyan-500/80 bg-cyan-950/20 px-3 py-1.5 rounded-full border border-cyan-500/20 uppercase tracking-widest align-middle self-start sm:self-center">
          Target: {domain}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/5 bg-slate-950/50 backdrop-blur-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/40 text-slate-500 text-[10px] uppercase tracking-widest font-mono border-b border-white/5">
              <th className="px-6 py-4">Host Address</th>
              <th className="px-6 py-4">IP Address</th>
              <th className="px-6 py-4">Server / Tech</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Observed Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono text-xs">
            {(reportData.subdomains || []).map((item: any, i: number) => {
              let statusColor = 'border-slate-500/30 text-slate-400 bg-slate-500/5';
              let statusText = `${item.status} OK`;
              
              if (item.status === 200) {
                statusColor = 'border-green-500/30 text-green-400 bg-green-500/5';
                statusText = '200 OK';
              } else if (item.status === 401) {
                statusColor = 'border-red-500/30 text-red-400 bg-red-500/5';
                statusText = '401 Auth Req';
              } else if (item.status === 403) {
                statusColor = 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5';
                statusText = '403 Forbidden';
              }

              return (
                <tr key={i} className="hover:bg-cyan-500/5 transition-colors">
                  <td className="px-6 py-4 text-cyan-400 font-semibold">{item.name}</td>
                  <td className="px-6 py-4 text-slate-400">{item.ip}</td>
                  <td className="px-6 py-4 text-slate-300">{item.server}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] border font-bold ${statusColor}`}>
                      {statusText}
                    </span>
                  </td>
                  <td className={`px-6 py-4 ${item.risk && item.risk !== 'N/A' ? 'text-yellow-500' : 'text-slate-500'}`}>
                    {item.risk || 'N/A'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SubdomainsPage() {
  return (
    <Suspense fallback={
      <div className="max-w-6xl mx-auto py-20 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
        Loading Subdomain Mapping...
      </div>
    }>
      <SubdomainsContent />
    </Suspense>
  );
}