import React from 'react';
import { X } from 'lucide-react';

export type FoodKind = 'racao' | 'tilapia';

interface FoodMenuModalProps {
  petName: string;
  onSelectFood: (kind: FoodKind) => void;
  onClose: () => void;
}

export const FoodMenuModal: React.FC<FoodMenuModalProps> = ({
  petName,
  onSelectFood,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="food-menu-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#040C11]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
    >
      <div className="w-full max-w-md bg-[#0D1B24] rounded-3xl border border-white/12 p-4 text-[#E8F1F4] shadow-2xl space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="food-menu-title"
              className="font-display text-base font-bold text-[#E8F1F4]"
            >
              Escolher comida para {petName}
            </h2>
            <p className="text-[11px] text-[#9CB4C2]">
              Selecione o que jogar no rio agora.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fechar seleção de comida"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/8 text-[#CBD9E0] hover:bg-white/14 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Option 1: Ração */}
          <button
            type="button"
            onClick={() => onSelectFood('racao')}
            style={{ touchAction: 'manipulation' }}
            className="group rounded-2xl bg-[#11222D] hover:bg-[#162C3A] border border-white/10 hover:border-[#F59E0B]/45 p-3.5 text-left flex flex-col items-center text-center transition-all active:scale-[0.97] cursor-pointer"
          >
            <div className="w-16 h-14 rounded-2xl bg-[#09151C] border border-white/8 flex items-center justify-center mb-2.5">
              <svg viewBox="0 0 64 52" className="w-12 h-10" fill="none">
                <circle cx="22" cy="30" r="7" fill="#C76528" stroke="#1E180F" strokeWidth="2.2" />
                <circle cx="20" cy="28" r="2" fill="#F5C58E" opacity="0.7" />
                <circle cx="36" cy="22" r="7.5" fill="#D97732" stroke="#1E180F" strokeWidth="2.2" />
                <circle cx="34" cy="20" r="2.2" fill="#FDE68A" opacity="0.7" />
                <circle cx="42" cy="34" r="6.5" fill="#B4531E" stroke="#1E180F" strokeWidth="2.2" />
                <circle cx="40" cy="32" r="1.8" fill="#F5C58E" opacity="0.65" />
              </svg>
            </div>
            <span className="font-display text-sm font-bold text-[#E8F1F4]">
              Ração
            </span>
            <span className="text-[11px] text-[#FDBA74] font-semibold mt-0.5">
              +18% Fome
            </span>
            <span className="text-[10px] text-[#8BA6B5] mt-1">
              Grãos nutritivos · suja pouco
            </span>
          </button>

          {/* Option 2: Filézinho de Tilápia */}
          <button
            type="button"
            onClick={() => onSelectFood('tilapia')}
            style={{ touchAction: 'manipulation' }}
            className="group rounded-2xl bg-[#11222D] hover:bg-[#162C3A] border border-white/10 hover:border-[#FB7185]/45 p-3.5 text-left flex flex-col items-center text-center transition-all active:scale-[0.97] cursor-pointer"
          >
            <div className="w-16 h-14 rounded-2xl bg-[#09151C] border border-white/8 flex items-center justify-center mb-2.5">
              <svg viewBox="0 0 72 52" className="w-14 h-10" fill="none">
                <path
                  d="M 10 32 C 12 20, 26 12, 44 14 C 55 15, 62 21, 61 28 C 60 36, 48 40, 32 40 C 19 40, 9 37, 10 32 Z"
                  fill="#F6B8A4"
                  stroke="#1E180F"
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                />
                <path
                  d="M 15 31 C 20 22, 33 17, 48 19 C 54 20, 56 24, 54 29 C 50 34, 36 36, 22 35 Z"
                  fill="#FDE2D8"
                  opacity="0.7"
                />
                {/* Muscle flake lines */}
                <g stroke="#E07D67" strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
                  <path d="M 22 22 C 25 27, 25 32, 23 36" />
                  <path d="M 31 18 C 35 24, 35 31, 32 36" />
                  <path d="M 41 18 C 44 23, 44 30, 41 35" />
                  <path d="M 50 20 C 52 24, 52 28, 50 32" />
                </g>
              </svg>
            </div>
            <span className="font-display text-sm font-bold text-[#E8F1F4]">
              Filézinho de Tilápia
            </span>
            <span className="text-[11px] text-[#FDA4AF] font-semibold mt-0.5">
              +38% Fome · +8% Diversão
            </span>
            <span className="text-[10px] text-[#8BA6B5] mt-1">
              Petisco fresco favorito
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
