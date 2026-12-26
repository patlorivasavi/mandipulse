import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('MandiPulse ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen botanical-canvas flex items-center justify-center p-6">
          <div className="glass-card-strong rounded-3xl p-8 max-w-md w-full text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">Something interrupted this view</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {this.state.message.startsWith('{')
                ? 'A database permission or session check failed. Please sign in again or contact your administrator.'
                : this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B5E20] text-white font-semibold text-sm hover:bg-[#2E7D32] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload MandiPulse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
