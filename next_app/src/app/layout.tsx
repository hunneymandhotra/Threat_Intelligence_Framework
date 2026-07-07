import Sidebar from "../components/Sidebar";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col h-screen">
          {/* High-Level Fixed Header */}
          <header className="h-24 border-b border-slate-800/40 flex items-center justify-between px-12 bg-slate-950/80 backdrop-blur-md z-50">
            <div>
              <h1 className="text-2xl font-black tracking-tighter text-white uppercase italic leading-none">
                Threat <span className="text-cyan-500">Intelligence</span>
              </h1>
              <p className="text-[10px] text-slate-500 font-mono tracking-[0.3em] uppercase mt-1">
                Advanced Reconnaissance Framework
              </p>
            </div>
            <div className="flex items-center gap-4 bg-slate-900/50 px-4 py-2 rounded-full border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]"></span>
              <span className="text-[10px] font-mono text-slate-300 uppercase tracking-widest">Node_Alpha: Online</span>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-16 custom-scrollbar bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900/20 via-slate-950 to-slate-950">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}