import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  failed: boolean;
}

export default class RouteBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('RouteBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <main
          role="alert"
          className="min-h-screen bg-[#FDFDFC] flex flex-col items-center justify-center gap-4 p-8 text-center"
        >
          <h1 className="font-heading text-2xl font-semibold text-[#0A0A0A]">
            This page couldn’t open.
          </h1>
          <p className="text-sm text-gray-600 max-w-md">
            A temporary connection hiccup interrupted loading this view. Reload or return home to continue.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <button
              type="button"
              className="h-11 px-6 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-sm font-semibold cursor-pointer transition-colors"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <a
              href="/"
              className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] text-sm font-semibold text-[#0A0A0A] transition-colors"
            >
              Go home
            </a>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
