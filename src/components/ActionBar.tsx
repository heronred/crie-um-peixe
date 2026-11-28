import React from 'react';
import { Utensils, Sparkles, Heart, Moon, Sun, Pill } from 'lucide-react';
import type { PetState } from '../types/pet';

interface ActionBarProps {
  pet: PetState;
  onFeed: () => void;
  onClean: () => void;
  onPet: () => void;
  onToggleSleep: () => void;
  onMedicine: () => void;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  pet,
  onFeed,
  onClean,
  onPet,
  onToggleSleep,
  onMedicine,
}) => {
  const actions = [
    {
      id: 'feed',
      label: 'Comer',
      icon: Utensils,
      onClick: onFeed,
      disabled: pet.isSleeping || pet.isDead,
      urgent: !pet.isSleeping && pet.hunger <= 25,
      iconBg: 'bg-[#E06D3B]/18 text-[#FDBA74]',
      hoverBg: 'hover:bg-white/8 active:bg-white/14',
    },
    {
      id: 'clean',
      label: 'Limpar',
      icon: Sparkles,
      onClick: onClean,
      disabled: pet.isDead,
      urgent: pet.cleanliness <= 25,
      iconBg: 'bg-[#0891B2]/20 text-[#38BDF8]',
      hoverBg: 'hover:bg-white/8 active:bg-white/14',
    },
    {
      id: 'pet',
      label: 'Carinho',
      icon: Heart,
      onClick: onPet,
      disabled: pet.isSleeping || pet.isDead,
      urgent: !pet.isSleeping && pet.fun <= 25,
      iconBg: 'bg-[#EC4899]/18 text-[#F472B6]',
      hoverBg: 'hover:bg-white/8 active:bg-white/14',
    },
    {
      id: 'sleep',
      label: pet.isSleeping ? 'Acender' : 'Dormir',
      icon: pet.isSleeping ? Sun : Moon,
      onClick: onToggleSleep,
      disabled: pet.isDead,
      urgent: !pet.isSleeping && pet.energy <= 20,
      iconBg: pet.isSleeping
        ? 'bg-[#F59E0B]/20 text-[#FCD34D]'
        : 'bg-[#3B82F6]/20 text-[#93C5FD]',
      hoverBg: 'hover:bg-white/8 active:bg-white/14',
    },
    {
      id: 'medicine',
      label: 'Remédio',
      icon: Pill,
      onClick: onMedicine,
      disabled: pet.isDead,
      urgent: pet.health < 50,
      iconBg: 'bg-[#10B981]/18 text-[#34D399]',
      hoverBg: 'hover:bg-white/8 active:bg-white/14',
    },
  ];

  return (
    <nav
      aria-label="Ações de cuidado"
      style={{ touchAction: 'manipulation' }}
      className="grid grid-cols-5 gap-1 bg-[#0D1B24]/95 rounded-2xl border border-white/10 p-1 shrink-0"
    >
      {actions.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            onClick={item.onClick}
            style={{ touchAction: 'manipulation' }}
            className={`min-h-[50px] py-1 px-1 flex flex-col items-center justify-center rounded-xl transition-all disabled:opacity-35 cursor-pointer active:scale-95 ${
              item.urgent
                ? 'ring-1 ring-[#FB923C]/70 bg-[#2A1810]'
                : item.hoverBg
            }`}
          >
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.iconBg}`}
            >
              <Icon className="w-3.5 h-3.5" />
            </span>
            <span className="text-[10.5px] font-semibold text-[#E2EEF2] mt-0.5 whitespace-nowrap">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
