'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { generateReport } from '../../lib/mockData';

const KEY_MAPPINGS: Record<string, { title: string; desc: string }> = {
  spf: {
    title: 'SPF (Sender Policy Framework)',
    desc: 'Specifies which mail servers are authorized to send email on behalf of your domain.'
  },
  dmarc: {
    title: 'DMARC (Domain-based Message Authentication)',
    desc: 'Instructs receiving mail servers how to handle emails that fail SPF or DKIM checks.'
  },
  dkim: {
    title: 'DKIM (DomainKeys Identified Mail)',
    desc: 'Adds a cryptographic signature to emails, verifying the email was indeed sent by the domain owner.'
  },
  reg: {
    title: 'SSL Registrar & Cryptography',
    desc: 'Validates the SSL certificate authority, encryption strength, and active secure registration status.'
  },
  mx: {
    title: 'MX (Mail Exchange Records)',
    desc: 'Verifies the configuration of host routes handling inbound mail servers to prevent domain hijacking.'
  },
  dnssec: {
    title: 'DNSSEC (DNS Security Extensions)',
    desc: 'Verifies if Domain Name System Security Extensions cryptographically protect DNS queries from poisoning.'
  }
};

function EmailSecurityContent() {
  const searchParams = useSearchParams();
  const domain = searchParams.get('domain');

  if (!domain) {
    return (
      <div className="max-w-md mx-auto text-center space-y-6 py-20 animate-in fade-in duration-500">
        <div className="text-red-500 font-mono text-xs uppercase tracking-widest">[!] Target Scope Required</div>
        <h2 className="text-2xl font-black text-white">No active domain scope locked.</h2>
        <p className="text-slate-500 text-xs font-mono">
          Please run a scan from the main console first to view Email Security Verification.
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

  const emailSecurityRecord = reportData.emailSecurity || {};
  const recordKeys = Object.keys(emailSecurityRecord);

  const formattedRecords = recordKeys.map(key => {
    const info = KEY_MAPPINGS[key] || {
      title: `${key.toUpperCase()} Verification`,
      desc: `Vantage passive profiling verification check for ${key.toUpperCase()} configurations.`
    };
    return {
      key,
      title: info.title,
      desc: info.desc,
      data: emailSecurityRecord[key]
    };
  });

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-black text-white tracking-tight">
              Email & DNS <span className="text-cyan-500">Security Check</span>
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
            Authentication records check to prevent spoofing, phishing, and brand impersonation
          </p>
        </div>
        <span className="text-[10px] font-mono text-cyan-500/80 bg-cyan-950/20 px-3 py-1.5 rounded-full border border-cyan-500/20 uppercase tracking-widest align-middle self-start sm:self-center">
          Target: {domain}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {formattedRecords.map((rec, i) => {
          const isSecure = rec.data?.isSecure;
          return (
            <div 
              key={i} 
              className={`glass-container p-6 flex flex-col justify-between min-h-[220px] relative overflow-hidden border transition-all duration-300 hover:scale-[1.02] ${
                isSecure ? 'border-green-500/10' : 'border-red-500/10'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                  <h3 className="font-bold text-sm text-slate-200">{rec.title}</h3>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
                  {rec.desc}
                </p>
                <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg font-mono text-[10px] text-slate-400 break-all min-h-[48px] flex items-center">
                  <code>{rec.data?.value || 'No configurations found.'}</code>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-900 flex items-center gap-2">
                {isSecure ? (
                  <>
                    <svg className="w-4 h-4 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-[10px] font-mono text-green-400 font-bold uppercase tracking-wider">
                      Secure Configuration
                    </span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 text-red-500 flex-shrink-0 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="text-[10px] font-mono text-red-500 font-bold uppercase tracking-wider">
                      Vulnerable / Misconfigured
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="glass-container p-6 space-y-4">
        <h4 className="font-mono text-xs text-slate-400 uppercase tracking-widest">Protocol Vulnerability Summary</h4>
        <div className="text-xs text-slate-400 space-y-3 leading-relaxed font-mono">
          <p>
            <span className="text-cyan-400 font-semibold">[SPF/SSL]</span> verification ensures that only your trusted servers send outbound emails, and connection endpoints are encrypted properly with TLS parameters.
          </p>
          <p>
            <span className="text-cyan-400 font-semibold">[DKIM/MX]</span> signs outgoing mail cryptographically, verifying it was not altered in transit, and checks the network pathways handling email routes.
          </p>
          <p>
            <span className="text-cyan-400 font-semibold">[DMARC/DNSSEC]</span> binds domain mapping checks together and enforces secure cryptographical responses to DNS queries, preventing domain hijack spoofing.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function EmailSecurityPage() {
  return (
    <Suspense fallback={
      <div className="max-w-6xl mx-auto py-20 text-center font-mono text-xs text-slate-500 uppercase tracking-widest">
        Loading Email Security Records...
      </div>
    }>
      <EmailSecurityContent />
    </Suspense>
  );
}
