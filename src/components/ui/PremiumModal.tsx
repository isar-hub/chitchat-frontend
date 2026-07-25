import React from 'react';
import { X, Sparkles, ShieldCheck, Zap, Users2 } from 'lucide-react';
import { GlowButton } from '@/components/ui/GlowButton';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dim overlay */}
      <div className="fixed inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />
      
      {/* Premium Modal Card */}
      <div className="bg-[#6B1A3B] w-full max-w-sm rounded-[32px] p-6 shadow-[0_0_50px_rgba(216,61,117,0.4)] relative border border-[#D83D75]/30 z-10 animate-in zoom-in-95 duration-200 text-center">
        
        {/* Sparkles effect */}
        <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-[#D83D75] text-white px-4 py-2 rounded-full flex items-center gap-1 text-xs font-bold tracking-widest uppercase shadow-glow-primary">
          <Sparkles size={14} className="animate-spin duration-3000" />
          POPULAR VIP
        </div>

        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute right-4 top-4 text-white/40 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        {/* Title */}
        <h2 className="text-3xl font-extrabold text-white mt-6 mb-2 tracking-tight">ABC Premium</h2>
        <p className="text-[#FFB0CD] text-sm font-semibold uppercase tracking-wider mb-6">Upgrade to Unlock Gender Filters</p>

        {/* Feature List */}
        <div className="flex flex-col gap-4 text-left mb-8">
          <div className="flex items-center gap-3 bg-[#4A1128]/50 p-3.5 rounded-2xl border border-white/5">
            <div className="w-10 h-10 rounded-xl bg-[#D83D75]/20 flex items-center justify-center text-[#D83D75]">
              <Users2 size={20} />
            </div>
            <div>
              <h4 className="text-white font-bold text-sm">Gender Matching</h4>
              <p className="text-white/60 text-xs">Connect only with males or females.</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-[#4A1128]/50 p-3.5 rounded-2xl border border-white/5">
            <div className="w-10 h-10 rounded-xl bg-[#D83D75]/20 flex items-center justify-center text-[#D83D75]">
              <Zap size={20} />
            </div>
            <div>
              <h4 className="text-white font-bold text-sm">Instant Connection</h4>
              <p className="text-white/60 text-xs">Skip the waiting queue instantly.</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-[#4A1128]/50 p-3.5 rounded-2xl border border-white/5">
            <div className="w-10 h-10 rounded-xl bg-[#D83D75]/20 flex items-center justify-center text-[#D83D75]">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h4 className="text-white font-bold text-sm">VIP Badge</h4>
              <p className="text-white/60 text-xs">Stand out with a glowing pink star badge.</p>
            </div>
          </div>
        </div>

        {/* Pricing & CTA */}
        <div className="bg-[#4A1128] rounded-2xl p-4 mb-6 flex justify-between items-center border border-white/5">
          <span className="text-white/60 text-xs font-bold text-left">VIP MATCHING PASS</span>
          <div className="text-right">
            <span className="text-white font-extrabold text-lg">$4.99</span>
            <span className="text-white/40 text-xs block">/ Month</span>
          </div>
        </div>

        <GlowButton 
          size="full" 
          onClick={onClose}
          className="uppercase tracking-widest font-extrabold h-14"
        >
          Upgrade Now
        </GlowButton>

      </div>
    </div>
  );
}
