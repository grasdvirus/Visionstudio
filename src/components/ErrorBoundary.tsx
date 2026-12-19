import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="ui-backdrop min-h-screen text-[#111315] flex items-center justify-center p-6">
          <div className="ui-card max-w-md w-full p-8 text-center">
            <p className="text-xs font-medium text-[#7C8591] mb-2">Interruption</p>
            <h1 className="font-display text-2xl font-bold tracking-tight mb-3">
              Impossible d’afficher cette vue
            </h1>
            <p className="text-sm text-[#565F6B] leading-relaxed mb-6">
              Une erreur technique s’est produite. Rechargez la page pour reprendre normalement.
            </p>
            <details className="mb-6 text-left text-xs text-[#7C8591] bg-[#F4F6F8] rounded-2xl p-3">
              <summary className="cursor-pointer font-medium text-[#111315]">Détails</summary>
              <p className="mt-2 break-all">{this.state.message}</p>
            </details>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-6 py-2.5 rounded-full bg-[#111315] text-white text-sm font-medium hover:bg-[#272A2E] transition-colors cursor-pointer"
            >
              Recharger
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
