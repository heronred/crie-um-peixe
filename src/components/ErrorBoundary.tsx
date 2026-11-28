import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isPermissionError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message;
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error) {
        readable = `${parsed.error}${parsed.operationType ? ` (${parsed.operationType})` : ''}`;
      }
    } catch {
      // Plain error message
    }
    const lower = readable.toLowerCase();
    const isPermissionError =
      lower.includes('permission') || lower.includes('insufficient');
    return { hasError: true, message: readable, isPermissionError };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#071117] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0D1B24] rounded-3xl border border-white/10 p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E06D3B]/18 text-[#FDBA74] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#E8F1F4] mb-2">
              Algo interrompeu a sincronização
            </h2>
            <p className="text-xs text-[#9CB4C2] mb-4 break-words">
              {this.state.message || 'Ocorreu um erro ao comunicar com o Firebase.'}
            </p>
            {this.state.isPermissionError && (
              <p className="text-[11px] text-[#9CB4C2] bg-[#060E13] border border-white/8 rounded-2xl p-3 mb-5 text-left leading-relaxed">
                Se estiver usando um projeto Firebase próprio nas variáveis{' '}
                <code className="font-mono-num text-white">VITE_FIREBASE_*</code>, publique as regras de{' '}
                <code className="font-mono-num text-white">database.rules.json</code> ou{' '}
                <code className="font-mono-num text-white">firestore.rules</code> no Firebase Console.
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#E8F1F4] text-[#071117] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar aquário
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
