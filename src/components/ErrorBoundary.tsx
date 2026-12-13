import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'Непредвиденная ошибка интерфейса.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error) {
        readable = `Ошибка доступа к данным (${parsed.operationType ?? 'op'} · ${parsed.path ?? 'db'}): ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0B0D] text-[#E6E8EC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#121418] border border-red-500/40 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-display font-bold">Сбой узла портала А.В.И.</h1>
            </div>
            <p className="text-sm text-[#9AA0A6] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4E600] text-[#0A0B0D] text-sm font-semibold rounded-md hover:bg-[#c3d400] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Перезагрузить портал
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
