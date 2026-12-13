import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('NeonVerse 3D Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#050814] p-6 text-center text-slate-100">
          <div className="max-w-md rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-rose-400">
              Unable to render 3D Cinema Hall
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              {this.state.error?.message ||
                'WebGL or the 3D auditorium model failed to initialize.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-400"
            >
              Reload Auditorium
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
