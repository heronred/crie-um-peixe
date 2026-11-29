import React, { useState } from 'react';
import { ArrowRight, Fish, ShieldAlert, Sparkles, UserCheck, Waves } from 'lucide-react';
import { CatfishVector } from './CatfishVector';
import { computeAgeDays, sanitizePetName, type PetState } from '../types/pet';

export const EnvSetupScreen: React.FC = () => {
  return (
    <div className="min-h-[100dvh] bg-[#071117] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0D1B24] rounded-3xl border border-white/10 p-6 text-[#E8F1F4]">
        <div className="w-11 h-11 rounded-2xl bg-[#E06D3B]/18 text-[#FDBA74] flex items-center justify-center mb-4">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h1 className="font-display text-xl font-bold text-[#E8F1F4]">
          Configurar Firebase (.env)
        </h1>
        <p className="text-sm text-[#9CB4C2] mt-2 leading-relaxed">
          As variáveis de ambiente do Firebase ainda não foram preenchidas. Crie um arquivo{' '}
          <code className="font-mono-num bg-white/10 px-1.5 py-0.5 rounded text-xs text-white">.env</code>{' '}
          na raiz do projeto usando o modelo de <code className="font-mono-num bg-white/10 px-1.5 py-0.5 rounded text-xs text-white">.env.example</code>:
        </p>
        <pre className="mt-4 p-3.5 rounded-2xl bg-[#060E13] border border-white/8 text-[#D8E6EC] text-[11px] font-mono-num overflow-x-auto leading-relaxed">
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...`}
        </pre>
        <p className="text-xs text-[#8BA6B5] mt-4">
          Após salvar o arquivo, reinicie o servidor de desenvolvimento.
        </p>
      </div>
    </div>
  );
};

interface AuthScreenProps {
  onGoogleLogin: () => Promise<void>;
  onAnonymousLogin: () => Promise<void>;
  authError: string | null;
  needsAnonymousHint: boolean;
  needsGoogleDomainHint: boolean;
  isUsingEnvOverride: boolean;
  hasProvisionedAppletConfig: boolean;
  provisionedProjectId: string;
  onUseProvisionedProject: () => void;
  isAuthenticating: boolean;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onGoogleLogin,
  onAnonymousLogin,
  authError,
  needsAnonymousHint,
  needsGoogleDomainHint,
  isUsingEnvOverride,
  hasProvisionedAppletConfig,
  provisionedProjectId,
  onUseProvisionedProject,
  isAuthenticating,
}) => {
  const [copiedDomain, setCopiedDomain] = useState(false);

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText(window.location.hostname);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-between p-4 overflow-y-auto">
      <div className="relative rounded-3xl bg-gradient-to-b from-[#246F59] via-[#175040] to-[#0E3127] p-5 text-white overflow-hidden border border-emerald-300/20 shadow-[0_0_28px_rgba(28,125,94,0.22)] shrink-0">
        <div className="flex items-center justify-between text-xs text-[#BCEAD6]">
          <span className="font-display text-base font-bold text-white">PetBabilho</span>
          <span>Filhote · Jovem · Adulto</span>
        </div>

        <div className="my-4 flex justify-center">
          <CatfishVector
            stage="filhote"
            isSleeping={false}
            isSick={false}
            isHungry={false}
            isDead={false}
            isEating={false}
            isExcited={true}
            facingLeft={true}
            tiltDeg={-3}
          />
        </div>

        <h1 className="font-display text-2xl font-bold leading-tight text-balance">
          Adote seu bagre e cuide do rio
        </h1>
        <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
          Ciclo dia e noite automático, interações em 60fps e progresso salvo na nuvem.
        </p>
      </div>

      <div className="bg-[#0D1B24] rounded-3xl border border-white/10 p-5 mt-3 flex-1 flex flex-col justify-center">
        <h2 className="font-display text-lg font-bold text-[#E8F1F4]">
          Entrar no aquário
        </h2>
        <p className="text-xs text-[#9CB4C2] mt-1">
          Escolha uma conta para sincronizar seu pet virtual.
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={isAuthenticating}
            onClick={onGoogleLogin}
            style={{ touchAction: 'manipulation' }}
            className="w-full min-h-[50px] px-4 rounded-2xl bg-[#E8F1F4] text-[#071117] font-semibold text-sm flex items-center justify-between hover:bg-white active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>Entrar com Google (Gmail)</span>
            </span>
            <ArrowRight className="w-4 h-4 opacity-80" />
          </button>

          <button
            type="button"
            disabled={isAuthenticating}
            onClick={onAnonymousLogin}
            style={{ touchAction: 'manipulation' }}
            className="w-full min-h-[50px] px-4 rounded-2xl bg-[#132531] text-[#E8F1F4] border border-white/12 font-semibold text-sm flex items-center justify-between hover:bg-[#19303F] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <UserCheck className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>Modo Anônimo</span>
            </span>
            <ArrowRight className="w-4 h-4 text-[#8BA6B5]" />
          </button>
        </div>

        {authError && (
          <div className="mt-4 rounded-2xl bg-[#2A1810] border border-[#E06D3B]/40 p-3.5 text-xs text-[#FED7AA] space-y-2">
            <p className="font-semibold leading-snug">{authError}</p>
            {needsAnonymousHint && (
              <p className="text-[11px] leading-relaxed">
                No Firebase Console, acesse <strong>Authentication &gt; Sign-in method</strong> e ative o provedor <strong>Anônimo</strong>.
              </p>
            )}
            {needsGoogleDomainHint && (
              <div className="space-y-1.5 text-[11px] leading-relaxed">
                <p>
                  No Firebase Console: <strong>Authentication &gt; Settings &gt; Authorized domains &gt; Add domain</strong> e cole o domínio abaixo:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate bg-black/35 px-2 py-1 rounded-lg font-mono-num text-[10px] text-white">
                    {typeof window !== 'undefined' ? window.location.hostname : ''}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyDomain}
                    className="px-2.5 py-1 rounded-lg bg-white/12 text-white font-semibold text-[11px] hover:bg-white/20 shrink-0 cursor-pointer"
                  >
                    {copiedDomain ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>
            )}
            {isUsingEnvOverride && hasProvisionedAppletConfig && (
              <button
                type="button"
                onClick={onUseProvisionedProject}
                style={{ touchAction: 'manipulation' }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#E06D3B] text-white font-semibold text-xs hover:bg-[#C95A2B] cursor-pointer"
              >
                Usar projeto já sincronizado ({provisionedProjectId})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface AdoptionScreenProps {
  onAdopt: (name: string) => Promise<void>;
}

export const AdoptionScreen: React.FC<AdoptionScreenProps> = ({ onAdopt }) => {
  const [name, setName] = useState('Babilho');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onAdopt(sanitizePetName(name));
    setSubmitting(false);
  };

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#0D1B24] rounded-3xl border border-white/10 p-6 text-center"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#0891B2]/20 text-[#38BDF8] flex items-center justify-center mx-auto mb-3">
          <Fish className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#E8F1F4]">
          Adote seu Bagre Filhote
        </h1>
        <p className="text-xs text-[#9CB4C2] mt-1.5">
          Dê um nome ao seu novo companheiro de aquário.
        </p>

        <div className="my-5 py-4 rounded-2xl bg-gradient-to-b from-[#246F59] to-[#0E3127] border border-emerald-300/20 flex justify-center">
          <CatfishVector
            stage="filhote"
            isSleeping={false}
            isSick={false}
            isHungry={false}
            isDead={false}
            isEating={false}
            isExcited={true}
            facingLeft={true}
            tiltDeg={-3}
          />
        </div>

        <label htmlFor="adopt-name" className="sr-only">
          Nome do bagre
        </label>
        <input
          id="adopt-name"
          type="text"
          maxLength={24}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Babilho"
          className="w-full min-h-[48px] px-4 rounded-2xl bg-[#071117] border border-white/18 text-center text-base font-semibold text-white placeholder:text-[#6B8594] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        />

        <button
          type="submit"
          disabled={submitting}
          style={{ touchAction: 'manipulation' }}
          className="mt-4 w-full min-h-[50px] rounded-2xl bg-[#E06D3B] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#C95A2B] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>{submitting ? 'Preparando aquário...' : 'Adotar Filhote'}</span>
        </button>
      </form>
    </div>
  );
};

interface MemorialScreenProps {
  pet: PetState;
  onRestart: (newName: string) => Promise<void>;
}

export const MemorialScreen: React.FC<MemorialScreenProps> = ({ pet, onRestart }) => {
  const [nextName, setNextName] = useState('Babilho');
  const [submitting, setSubmitting] = useState(false);
  const daysLived = computeAgeDays(pet.bornAt, pet.lastUpdated);

  const handleRestart = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await onRestart(sanitizePetName(nextName));
    setSubmitting(false);
  };

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center p-4">
      <div className="bg-[#0D1B24] rounded-3xl border border-white/10 p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#3B82F6]/18 text-[#93C5FD] flex items-center justify-center mx-auto mb-3">
          <Waves className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#E8F1F4]">
          {pet.name} partiu para o Grande Rio
        </h1>
        <p className="text-xs text-[#9CB4C2] mt-1.5">
          Geração #{pet.generation} · Viveu {daysLived}{' '}
          {daysLived === 1 ? 'dia' : 'dias'} no aquário
        </p>

        <div className="my-5 py-4 rounded-2xl bg-gradient-to-b from-[#1E3A5F] to-[#0D1E33] border border-white/10 flex justify-center opacity-85">
          <CatfishVector
            stage={pet.stage}
            isSleeping={false}
            isSick={false}
            isHungry={false}
            isDead={true}
            isEating={false}
            isExcited={false}
            facingLeft={true}
            tiltDeg={0}
          />
        </div>

        <form onSubmit={handleRestart} className="space-y-3 text-left">
          <label
            htmlFor="new-gen-name"
            className="block text-xs font-semibold text-[#CBD9E0]"
          >
            Nome do novo filhote (Geração #{pet.generation + 1})
          </label>
          <input
            id="new-gen-name"
            type="text"
            maxLength={24}
            value={nextName}
            onChange={(e) => setNextName(e.target.value)}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-[#071117] border border-white/18 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
          />
          <button
            type="submit"
            disabled={submitting}
            style={{ touchAction: 'manipulation' }}
            className="w-full min-h-[50px] rounded-2xl bg-[#E06D3B] text-white font-semibold text-sm hover:bg-[#C95A2B] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Adotando...' : 'Reiniciar e adotar novo filhote'}
          </button>
        </form>
      </div>
    </div>
  );
};

interface PermissionRulesScreenProps {
  projectId: string;
  isUsingEnvOverride: boolean;
  hasProvisionedAppletConfig: boolean;
  provisionedProjectId: string;
  onUseProvisionedProject: () => void;
  onLogout: () => Promise<void>;
}

const RTDB_RULES_SNIPPET = `{
  "rules": {
    "users": {
      "$uid": {
        "pet": {
          ".read": "auth != null && auth.uid == $uid",
          ".write": "auth != null && auth.uid == $uid"
        }
      }
    }
  }
}`;

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/pet/{petDocId} {
      allow read, write: if request.auth != null && request.auth.uid == userId && petDocId == 'current';
    }
  }
}`;

export const PermissionRulesScreen: React.FC<PermissionRulesScreenProps> = ({
  projectId,
  isUsingEnvOverride,
  hasProvisionedAppletConfig,
  provisionedProjectId,
  onUseProvisionedProject,
  onLogout,
}) => {
  const [copied, setCopied] = useState<'rtdb' | 'firestore' | null>(null);

  const handleCopy = async (kind: 'rtdb' | 'firestore', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-md mx-auto flex flex-col justify-center p-4">
      <div className="bg-[#0D1B24] rounded-3xl border border-white/10 p-5 space-y-4 text-[#E8F1F4]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E06D3B]/18 text-[#FDBA74] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-[#E8F1F4]">
              Publicar Regras no Firebase
            </h1>
            <p className="text-xs text-[#9CB4C2] mt-0.5 leading-relaxed">
              O projeto <code className="font-mono-num font-semibold text-white">{projectId}</code> bloqueou a leitura por falta de regras publicadas no Console.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#E2EEF2]">
            <span>Realtime Database &gt; Regras</span>
            <button
              type="button"
              onClick={() => handleCopy('rtdb', RTDB_RULES_SNIPPET)}
              className="text-[#38BDF8] hover:underline cursor-pointer"
            >
              {copied === 'rtdb' ? 'Copiado!' : 'Copiar JSON'}
            </button>
          </div>
          <pre className="p-3 rounded-2xl bg-[#060E13] border border-white/8 text-[#D8E6EC] text-[10px] font-mono-num overflow-x-auto leading-relaxed">
            {RTDB_RULES_SNIPPET}
          </pre>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#E2EEF2]">
            <span>ou Firestore Database &gt; Regras</span>
            <button
              type="button"
              onClick={() => handleCopy('firestore', FIRESTORE_RULES_SNIPPET)}
              className="text-[#38BDF8] hover:underline cursor-pointer"
            >
              {copied === 'firestore' ? 'Copiado!' : 'Copiar Regras'}
            </button>
          </div>
          <pre className="p-3 rounded-2xl bg-[#060E13] border border-white/8 text-[#D8E6EC] text-[10px] font-mono-num overflow-x-auto leading-relaxed">
            {FIRESTORE_RULES_SNIPPET}
          </pre>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ touchAction: 'manipulation' }}
            className="w-full min-h-[48px] rounded-2xl bg-[#E8F1F4] text-[#071117] font-semibold text-sm hover:bg-white cursor-pointer"
          >
            Já publiquei as regras, tentar novamente
          </button>

          {isUsingEnvOverride && hasProvisionedAppletConfig && (
            <button
              type="button"
              onClick={onUseProvisionedProject}
              style={{ touchAction: 'manipulation' }}
              className="w-full min-h-[46px] rounded-2xl bg-[#2A1810] text-[#FED7AA] border border-[#E06D3B]/40 font-semibold text-xs hover:bg-[#382015] cursor-pointer"
            >
              Usar banco já sincronizado ({provisionedProjectId})
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            style={{ touchAction: 'manipulation' }}
            className="w-full min-h-[42px] rounded-2xl text-xs font-semibold text-[#8BA6B5] hover:bg-white/6 cursor-pointer"
          >
            Trocar de conta
          </button>
        </div>
      </div>
    </div>
  );
};
