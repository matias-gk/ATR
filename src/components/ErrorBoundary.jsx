import React from "react";

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white p-6">
          <h1 className="text-2xl font-bold mb-2">Se cayó la app 😵</h1>
          <p className="text-slate-300 mb-4">Mira consola para el error real. Mensaje:</p>
          <pre className="bg-black/40 p-4 rounded-xl overflow-auto text-sm">
            {String(this.state.error)}
          </pre>
        </div>
      );
    }

    return this.props.children;
  }
}