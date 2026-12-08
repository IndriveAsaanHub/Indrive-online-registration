import React from 'react';
import { BrandLogo } from './BrandLogo';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected application error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[#f1f5ec] dark:bg-[#141414] text-[#141414] dark:text-white">
          <div className="glass-card rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5">
            <div className="flex justify-center">
              <BrandLogo size="lg" variant="dark" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight dark:text-white">
                inDrive AsaanHub (IAH)
              </h2>
              <p className="text-sm text-[#141414]/70 dark:text-white/75">
                Something interrupted the page view. Please reload to continue safely.
              </p>
              <p className="text-xs font-mono text-[#141414]/55 dark:text-white/65 break-words bg-[#141414]/5 dark:bg-white/10 rounded-xl p-2.5">
                {this.state.errorMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#C0F11C] hover:bg-[#aee008] text-[#141414] font-bold text-sm transition-colors cursor-pointer"
            >
              Reload Portal / دوبارہ لوڈ کریں
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
