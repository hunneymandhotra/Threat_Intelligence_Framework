// src/components/RiskGauge.tsx
export default function RiskGauge({ score }: { score: number }) {
  // Logic to change color based on the risk level
  const colorClass = score > 70 ? 'text-red-500' : score > 30 ? 'text-yellow-500' : 'text-green-500';
  const glowClass = score > 70 ? 'shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'shadow-[0_0_15px_rgba(34,211,238,0.4)]';
  
  return (
    <div className={`flex flex-col items-center justify-center p-8 glass-container ${glowClass}`}>
      <div className={`text-6xl font-black font-mono tracking-tighter ${colorClass}`}>
        {score}
      </div>
      <div className="text-[10px] text-slate-500 uppercase tracking-[0.3em] mt-3 font-bold">
        Threat Index
      </div>
      
      {/* Visual Progress Bar */}
      <div className="w-full h-1.5 bg-slate-800 rounded-full mt-6 overflow-hidden">
        <div 
          className={`h-full transition-all duration-1000 ease-out ${score > 70 ? 'bg-red-500' : 'bg-cyan-500'}`}
          style={{ width: `${score}%` }}
        ></div>
      </div>
    </div>
  );
}