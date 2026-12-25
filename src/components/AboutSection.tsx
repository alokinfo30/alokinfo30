import React from 'react';
import { 
  Bot, 
  Brain, 
  Network, 
  Server, 
  Layout, 
  Cloud, 
  Zap, 
  ShieldCheck, 
  GraduationCap,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { PROFILE_INFO } from '../data/profileData';

const iconMap: Record<string, React.ReactNode> = {
  Bot: <Bot className="w-5 h-5 text-pink-400" />,
  Brain: <Brain className="w-5 h-5 text-purple-400" />,
  Network: <Network className="w-5 h-5 text-blue-400" />,
  Server: <Server className="w-5 h-5 text-emerald-400" />,
  Layout: <Layout className="w-5 h-5 text-amber-400" />,
  Cloud: <Cloud className="w-5 h-5 text-cyan-400" />,
  Zap: <Zap className="w-5 h-5 text-yellow-400" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5 text-rose-400" />,
  GraduationCap: <GraduationCap className="w-5 h-5 text-indigo-400" />,
};

export const AboutSection: React.FC = () => {
  return (
    <section className="pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">

        {/* Focus Areas Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
              <span>Key Areas of Focus & Specialization</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">9 Domains</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {PROFILE_INFO.focusAreas.map((area, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/40 hover:bg-slate-800/50 hover:border-pink-500/30 transition-all group"
              >
                <div className="p-2 rounded-lg bg-slate-800/90 border border-slate-700/60 group-hover:scale-110 transition-transform">
                  {iconMap[area.icon] || <Sparkles className="w-5 h-5 text-pink-400" />}
                </div>
                <span className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
                  {area.label}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};
