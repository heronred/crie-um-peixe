import React from 'react';
import { Utensils, Sparkles, Smile, Zap, HeartPulse } from 'lucide-react';
import { STAGE_AGE_MS } from '../config/gameConfig';
import { STAGE_LABELS, type PetState } from '../types/pet';

interface StatusBarsProps {
  pet: PetState;
}

const DAILY_BARS = [
  {
    key: 'hunger',
    label: 'Fome',
    icon: Utensils,
    gradient: 'from-[#E57C35] to-[#F59E0B]',
    iconBg: 'bg-[#E06D3B]/18 text-[#FDBA74]',
  },
  {
    key: 'cleanliness',
    label: 'Limpeza',
    icon: Sparkles,
    gradient: 'from-[#0891B2] to-[#38BDF8]',
    iconBg: 'bg-[#0891B2]/20 text-[#38BDF8]',
  },
  {
    key: 'fun',
    label: 'Diversão',
    icon: Smile,
    gradient: 'from-[#D97706] to-[#FACC15]',
    iconBg: 'bg-[#D97706]/20 text-[#FCD34D]',
  },
  {
    key: 'energy',
    label: 'Energia',
    icon: Zap,
    gradient: 'from-[#16A34A] to-[#4ADE80]',
    iconBg: 'bg-[#16A34A]/20 text-[#4ADE80]',
  },
] as const;

function getNextStageHint(pet: PetState): string {
  const ageMs = Math.max(0, Date.now() - pet.bornAt);
  if (pet.stage === 'filhote') {
    const remHours = Math.max(1, Math.ceil((STAGE_AGE_MS.jovem - ageMs) / (60 * 60 * 1000)));
    return `Jovem em ${remHours}h`;
  }
  if (pet.stage === 'jovem') {
    const remHours = Math.max(1, Math.ceil((STAGE_AGE_MS.adulto - ageMs) / (60 * 60 * 1000)));
    return `Adulto em ${remHours}h`;
  }
  return `${STAGE_LABELS.adulto} completo`;
}

export const StatusBars: React.FC<StatusBarsProps> = ({ pet }) => {
  const healthVal = Math.round(pet.health);
  const isSick = healthVal < 50;
  const isCriticalHealth = healthVal <= 25;

  return (
    <section
      aria-label="Painel de status do bagre"
      className="bg-[#0D1B24]/95 rounded-2xl border border-white/10 px-2.5 py-2 space-y-1.5 shrink-0"
    >
      {/* Compact Single-Line Health Bar */}
      <div className="flex items-center gap-2">
        <div
          className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${
            isSick ? 'bg-[#EF4444]/20 text-[#FCA5A5]' : 'bg-[#14B8A6]/18 text-[#5EEAD4]'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5" />
        </div>

        <span className="text-[11px] font-bold text-[#E8F1F4] shrink-0">
          Saúde
        </span>

        <div className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden min-w-[40px]">
          <div
            className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r ${
              isCriticalHealth
                ? 'from-[#EF4444] to-[#F87171]'
                : isSick
                ? 'from-[#EA580C] to-[#FBBF24]'
                : 'from-[#0D9488] to-[#2DD4BF]'
            }`}
            style={{ width: `${Math.max(4, Math.min(100, healthVal))}%` }}
          />
        </div>

        <span
          className={`font-mono-num text-[11px] font-bold shrink-0 ${
            isCriticalHealth ? 'text-[#FCA5A5]' : isSick ? 'text-[#FDBA74]' : 'text-[#5EEAD4]'
          }`}
        >
          {healthVal}%
        </span>

        <span className="text-[10px] text-[#8BA6B5] font-medium whitespace-nowrap shrink-0">
          · {isSick ? 'Doente' : getNextStageHint(pet)}
        </span>
      </div>

      {/* 4-Column Compact Needs Strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {DAILY_BARS.map((bar) => {
          const val = Math.round(pet[bar.key]);
          const Icon = bar.icon;
          const isLow = val <= 25;

          return (
            <div
              key={bar.key}
              className={`rounded-xl px-1.5 py-1 border transition-colors ${
                isLow
                  ? 'bg-[#2A1518] border-[#F87171]/40'
                  : 'bg-[#11222D] border-white/6'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${bar.iconBg}`}
                >
                  <Icon className="w-2.5 h-2.5" />
                </span>
                <span
                  className={`font-mono-num text-[10px] font-bold leading-none ${
                    isLow ? 'text-[#FCA5A5]' : 'text-[#E8F1F4]'
                  }`}
                >
                  {val}%
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden mb-1">
                <div
                  className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r ${
                    isLow ? 'from-[#EF4444] to-[#F87171]' : bar.gradient
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, val))}%` }}
                />
              </div>

              <span className="block text-[9.5px] leading-none font-medium text-[#9CB4C2] truncate">
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
