import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  LogOut,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ActionBar } from './components/ActionBar';
import { AquariumScene, type FoodGrain } from './components/AquariumScene';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FoodMenuModal, type FoodKind } from './components/FoodMenuModal';
import {
  AdoptionScreen,
  AuthScreen,
  EnvSetupScreen,
  MemorialScreen,
  PermissionRulesScreen,
} from './components/Screens';
import { StatusBars } from './components/StatusBars';
import { usePetStorage } from './hooks/usePetStorage';
import {
  activeFirebaseMeta,
  isFirebaseConfigured,
  switchToProvisionedAppletProject,
} from './lib/firebase';
import { soundEngine } from './lib/sound';
import {
  computeAgeDays,
  computeTimeOfDay,
  formatDurationPt,
  sanitizePetName,
  STAGE_LABELS,
} from './types/pet';

function PetBabilhoApp() {
  const {
    user,
    authReady,
    isAuthenticating,
    authError,
    dismissAuthError,
    needsAnonymousHint,
    needsGoogleDomainHint,
    hasPendingGoogleSwitch,
    rtdbFallbackNotice,
    dismissRtdbNotice,
    permissionBlocked,
    pet,
    needsAdoption,
    petLoading,
    offlineSummary,
    dismissOfflineSummary,
    fatalError,
    adoptPet,
    restartAfterDeath,
    renamePet,
    applyCareMutation,
    loginWithGoogle,
    loginAnonymously,
    linkGoogleAccount,
    switchToExistingGoogleAccount,
    logout,
  } = usePetStorage();

  const [muted, setMuted] = useState(false);
  const [foodGrains, setFoodGrains] = useState<FoodGrain[]>([]);
  const [showFoodMenu, setShowFoodMenu] = useState(false);
  const [cleanBurstKey, setCleanBurstKey] = useState(0);
  const [medicineBurstKey, setMedicineBurstKey] = useState(0);
  const [heartBurstKey, setHeartBurstKey] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [timeOfDay, setTimeOfDay] = useState(() => computeTimeOfDay());

  if (fatalError) {
    throw fatalError;
  }

  // Update automatic day/night cycle every 20 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeOfDay(computeTimeOfDay());
    }, 20000);
    return () => window.clearInterval(id);
  }, []);

  // Sinking food grain physics
  useEffect(() => {
    if (foodGrains.length === 0) return;
    const id = window.setInterval(() => {
      setFoodGrains((prev) =>
        prev
          .map((g) => ({
            ...g,
            y: Math.min(82, g.y + g.vy),
          }))
          .filter((g) => g.y < 82 || Math.random() > 0.015)
      );
    }, 60);
    return () => window.clearInterval(id);
  }, [foodGrains.length]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleOpenFoodMenu = useCallback(() => {
    if (!pet || pet.isSleeping || pet.isDead) return;
    setShowFoodMenu(true);
  }, [pet]);

  const handleSelectFood = useCallback(
    (kind: FoodKind) => {
      if (!pet || pet.isSleeping || pet.isDead) return;
      setShowFoodMenu(false);
      soundEngine.playBubble();

      if (kind === 'tilapia') {
        const slice: FoodGrain = {
          id: Date.now() + Math.random(),
          kind: 'tilapia',
          x: 34 + Math.random() * 32,
          y: 20,
          vy: 0.56,
        };
        setFoodGrains((prev) => [...prev.slice(-5), slice]);
        applyCareMutation((cur) => ({
          hunger: cur.hunger + 38,
          fun: cur.fun + 8,
          cleanliness: cur.cleanliness - 6,
        }));
      } else {
        const spawned: FoodGrain[] = Array.from({ length: 3 }, (_, i) => ({
          id: Date.now() + i + Math.random(),
          kind: 'racao',
          x: 24 + Math.random() * 52,
          y: 22 + i * 2,
          vy: 0.72 + Math.random() * 0.35,
        }));
        setFoodGrains((prev) => [...prev.slice(-6), ...spawned]);
        applyCareMutation((cur) => ({
          hunger: cur.hunger + 18,
          cleanliness: cur.cleanliness - 3,
        }));
      }
    },
    [pet, applyCareMutation]
  );

  const handleConsumeGrain = useCallback((id: number) => {
    soundEngine.playEat();
    setFoodGrains((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const handleClean = useCallback(() => {
    if (!pet || pet.isDead) return;
    soundEngine.playBubble();
    setCleanBurstKey((k) => k + 1);
    applyCareMutation((cur) => ({
      cleanliness: cur.cleanliness + 32,
    }));
  }, [pet, applyCareMutation]);

  const handlePet = useCallback(() => {
    if (!pet || pet.isSleeping || pet.isDead) return;
    soundEngine.playAffection();
    setHeartBurstKey((k) => k + 1);
    applyCareMutation((cur) => ({
      fun: cur.fun + 16,
    }));
  }, [pet, applyCareMutation]);

  const handleTapWater = useCallback(() => {
    if (!pet || pet.isSleeping || pet.isDead) return;
    soundEngine.playBubble();
    applyCareMutation((cur) => ({
      fun: cur.fun + 4,
    }));
  }, [pet, applyCareMutation]);

  const handleToggleSleep = useCallback(() => {
    if (!pet || pet.isDead) return;
    soundEngine.playBubble();
    if (!pet.isSleeping) {
      setFoodGrains([]);
    }
    applyCareMutation((cur) => ({
      isSleeping: !cur.isSleeping,
    }));
  }, [pet, applyCareMutation]);

  const handleMedicine = useCallback(() => {
    if (!pet || pet.isDead) return;
    soundEngine.playEvolve();
    setMedicineBurstKey((k) => k + 1);
    applyCareMutation((cur) => ({
      health: cur.health + 38,
    }));
  }, [pet, applyCareMutation]);

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditingName(false);
    await renamePet(sanitizePetName(nameDraft));
  };

  if (!isFirebaseConfigured) {
    return <EnvSetupScreen />;
  }

  if (!authReady) {
    return (
      <div className="h-[100dvh] w-full max-w-md mx-auto flex items-center justify-center p-4">
        <p className="text-sm font-medium text-[#9CB4C2]">Conectando ao aquário...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onGoogleLogin={loginWithGoogle}
        onAnonymousLogin={loginAnonymously}
        authError={authError}
        needsAnonymousHint={needsAnonymousHint}
        needsGoogleDomainHint={needsGoogleDomainHint}
        isUsingEnvOverride={activeFirebaseMeta.isUsingEnvOverride}
        hasProvisionedAppletConfig={activeFirebaseMeta.hasProvisionedAppletConfig}
        provisionedProjectId={activeFirebaseMeta.provisionedProjectId}
        onUseProvisionedProject={switchToProvisionedAppletProject}
        isAuthenticating={isAuthenticating}
      />
    );
  }

  if (permissionBlocked) {
    return (
      <PermissionRulesScreen
        projectId={activeFirebaseMeta.projectId}
        isUsingEnvOverride={activeFirebaseMeta.isUsingEnvOverride}
        hasProvisionedAppletConfig={activeFirebaseMeta.hasProvisionedAppletConfig}
        provisionedProjectId={activeFirebaseMeta.provisionedProjectId}
        onUseProvisionedProject={switchToProvisionedAppletProject}
        onLogout={logout}
      />
    );
  }

  if (petLoading) {
    return (
      <div className="h-[100dvh] w-full max-w-md mx-auto flex items-center justify-center p-4">
        <div className="bg-[#0D1B24] rounded-3xl border border-white/10 px-6 py-5 text-center">
          <p className="font-display text-base font-bold text-[#E8F1F4]">
            Sincronizando aquário...
          </p>
        </div>
      </div>
    );
  }

  if (needsAdoption || !pet) {
    return <AdoptionScreen onAdopt={adoptPet} />;
  }

  if (pet.isDead) {
    return <MemorialScreen pet={pet} onRestart={restartAfterDeath} />;
  }

  const ageDays = computeAgeDays(pet.bornAt);
  const stageLabel = STAGE_LABELS[pet.stage];

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col gap-2 p-2.5 overflow-hidden">
      {/* Compact Header with Name Edit, Stage/Days, Google Link & Logout */}
      <header className="bg-[#0D1B24]/95 rounded-2xl border border-white/10 px-3 py-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {editingName ? (
              <form onSubmit={handleNameSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={24}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  autoFocus
                  className="w-32 min-h-[36px] px-2.5 rounded-lg bg-[#071117] border border-white/25 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
                />
                <button
                  type="submit"
                  aria-label="Salvar nome"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-[#E8F1F4] text-[#071117] flex items-center justify-center cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-display text-base font-bold text-[#E8F1F4] truncate">
                  {pet.name}
                </h1>
                <button
                  type="button"
                  aria-label="Editar nome do bagre"
                  onClick={() => {
                    setNameDraft(pet.name);
                    setEditingName(true);
                  }}
                  className="min-h-[32px] min-w-[32px] rounded-lg text-[#8BA6B5] hover:text-white hover:bg-white/8 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <p className="text-[11px] text-[#8BA6B5] font-medium truncate">
              {stageLabel} · Dia {ageDays} · Ger. #{pet.generation}
              {!user.isAnonymous && user.email ? ` · ${user.email}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {user.isAnonymous && (
              <button
                type="button"
                onClick={linkGoogleAccount}
                style={{ touchAction: 'manipulation' }}
                className="min-h-[38px] px-2.5 rounded-xl bg-[#E06D3B]/18 text-[#FDBA74] border border-[#E06D3B]/35 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E06D3B]/28 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Vincular Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/8 text-[#E2EEF2] flex items-center justify-center hover:bg-white/14 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Sair"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/8 text-[#E2EEF2] flex items-center justify-center hover:bg-white/14 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Discrete Offline Welcome-Back Banner */}
      {offlineSummary && (
        <div className="bg-[#122633] border border-white/12 text-[#E8F1F4] rounded-2xl px-3.5 py-2 text-xs flex items-center justify-between gap-2 shrink-0">
          <p className="leading-snug">
            Você ficou fora por{' '}
            <strong className="font-semibold text-white">
              {formatDurationPt(offlineSummary.awayMs)}
            </strong>
            .
            {offlineSummary.evolvedTo
              ? ` ${pet.name} cresceu para ${STAGE_LABELS[offlineSummary.evolvedTo]}!`
              : ' Saúde protegida durante sua ausência.'}
          </p>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={dismissOfflineSummary}
            className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {rtdbFallbackNotice && (
        <div className="bg-[#2A1810] border border-[#E06D3B]/40 text-[#FED7AA] rounded-2xl px-3.5 py-2 text-[11px] flex items-center justify-between gap-2 shrink-0">
          <span>{rtdbFallbackNotice}</span>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={dismissRtdbNotice}
            className="min-h-[28px] min-w-[28px] rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {authError && (
        <div className="bg-[#2A1810] border border-[#E06D3B]/40 text-[#FED7AA] rounded-2xl px-3.5 py-2 text-xs flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="leading-snug font-semibold">{authError}</p>
            {needsGoogleDomainHint && (
              <div className="space-y-1.5 text-[11px] leading-snug">
                <p>
                  Autorize em <strong>Authentication &gt; Settings &gt; Authorized domains</strong> ou use o projeto sincronizado:
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(window.location.hostname);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/12 text-white text-[11px] font-semibold hover:bg-white/20 cursor-pointer"
                  >
                    Copiar domínio
                  </button>
                  {activeFirebaseMeta.isUsingEnvOverride &&
                    activeFirebaseMeta.hasProvisionedAppletConfig && (
                      <button
                        type="button"
                        onClick={switchToProvisionedAppletProject}
                        className="px-2.5 py-1 rounded-lg bg-[#E06D3B] text-white text-[11px] font-semibold hover:bg-[#C95A2B] cursor-pointer"
                      >
                        Usar projeto {activeFirebaseMeta.provisionedProjectId}
                      </button>
                    )}
                </div>
              </div>
            )}
            {hasPendingGoogleSwitch && (
              <button
                type="button"
                onClick={switchToExistingGoogleAccount}
                className="px-2.5 py-1 rounded-lg bg-[#E06D3B] text-white text-[11px] font-semibold hover:bg-[#C95A2B] cursor-pointer"
              >
                Entrar com essa conta Google salva
              </button>
            )}
          </div>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={dismissAuthError}
            className="min-h-[28px] min-w-[28px] rounded-lg hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Animated SVG Aquarium (grows to fill remaining height) */}
      <AquariumScene
        pet={pet}
        timeOfDay={timeOfDay}
        foodGrains={foodGrains}
        cleanBurstKey={cleanBurstKey}
        medicineBurstKey={medicineBurstKey}
        heartBurstKey={heartBurstKey}
        onConsumeGrain={handleConsumeGrain}
        onTapWater={handleTapWater}
        onTapCatfish={handlePet}
      />

      {/* 5 Status Bars */}
      <StatusBars pet={pet} />

      {/* Bottom 5-Action Thumb Bar */}
      <ActionBar
        pet={pet}
        onFeed={handleOpenFoodMenu}
        onClean={handleClean}
        onPet={handlePet}
        onToggleSleep={handleToggleSleep}
        onMedicine={handleMedicine}
      />

      {showFoodMenu && (
        <FoodMenuModal
          petName={pet.name}
          onSelectFood={handleSelectFood}
          onClose={() => setShowFoodMenu(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <div className="min-h-[100dvh] bg-[#071117]">
        <PetBabilhoApp />
      </div>
    </ErrorBoundary>
  );
}
