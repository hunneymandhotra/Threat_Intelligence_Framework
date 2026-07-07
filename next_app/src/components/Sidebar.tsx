'use client';
import { useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';

function SidebarContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const domain = searchParams.get('domain');
  
  const [isBackendOnline, setIsBackendOnline] = useState<boolean | null>(null);

  // Check health periodically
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
    
    // Check every 10 seconds
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const queryStr = domain ? `?domain=${encodeURIComponent(domain)}` : '';

  const links = [
    { name: 'Dashboard', path: `/${queryStr}`, base: '/' },
    { name: 'Subdomain Map', path: `/subdomains${queryStr}`, base: '/subdomains' },
    { name: 'Sensitive Leaks', path: `/leaks${queryStr}`, base: '/leaks' },
    { name: 'Email Security', path: `/email-security${queryStr}`, base: '/email-security' },
  ];

  return (
    <aside className="w-64 border-r border-white/5 bg-slate-950/50 backdrop-blur-xl h-screen flex flex-col p-6 pt-24 shrink-0">
      <nav className="space-y-2">
        <div className="text-[10px] text-slate-500 font-mono tracking-widest uppercase mb-4 px-3">
          Navigation Control
        </div>
        {links.map((link) => {
          const isActive = pathname === link.base;
          return (
            <Link
              key={link.name} 
              href={link.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-mono text-xs uppercase tracking-wider transition-all duration-200 ${
                isActive 
                  ? 'text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.05)]' 
                  : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-900/40 border border-transparent'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                isActive ? 'bg-cyan-400 shadow-[0_0_8px_#06b6d4]' : 'bg-slate-600/50'
              }`}></span>
              {link.name}
            </Link>
          );
        })}
      </nav>
      
      <div className="mt-auto space-y-4">
        {domain && (
          <div className="p-4 rounded-xl bg-slate-900/40 border border-white/5 font-mono text-[10px] text-slate-500">
            <div className="uppercase tracking-widest text-[9px] mb-1">Target Scope</div>
            <div className="text-cyan-400 truncate font-semibold" title={domain}>{domain}</div>
          </div>
        )}

        {/* Engine status indicator */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-slate-900 font-mono text-[9px] text-slate-500 uppercase tracking-widest">
          <span>Vantage Node</span>
          <span className="flex items-center gap-1.5 font-semibold">
            <span className={`w-1.5 h-1.5 rounded-full ${
              isBackendOnline === null 
                ? 'bg-slate-600' 
                : isBackendOnline 
                  ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' 
                  : 'bg-yellow-500 shadow-[0_0_8px_#eab308]'
            }`}></span>
            <span className={isBackendOnline ? 'text-green-400/95' : 'text-yellow-500/95'}>
              {isBackendOnline === null ? 'SYNCING' : isBackendOnline ? 'LIVE' : 'SIMULATED'}
            </span>
          </span>
        </div>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  return (
    <Suspense fallback={
      <aside className="w-64 border-r border-white/5 bg-slate-950/50 backdrop-blur-xl h-screen flex flex-col p-6 pt-24 shrink-0">
        <div className="text-slate-600 font-mono text-xs uppercase tracking-widest px-3">
          Loading Scope...
        </div>
      </aside>
    }>
      <SidebarContent />
    </Suspense>
  );
}