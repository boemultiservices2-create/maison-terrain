import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-stone-50 text-stone-900">
          <div className="max-w-md w-full bg-white border border-stone-200 rounded-xl p-8 space-y-4">
            <h1 className="text-xl font-semibold">Interruption de session</h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Une erreur s’est produite lors du chargement des données de la boutique.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 text-sm font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition-colors"
            >
              Recharger la boutique
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
