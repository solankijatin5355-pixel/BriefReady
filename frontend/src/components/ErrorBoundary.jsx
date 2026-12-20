import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[BriefReady UI Error]', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: '#f4f6fb',
          }}
        >
          <div className="card" style={{ maxWidth: 460, textAlign: 'center', padding: 36 }}>
            <div
              className="empty-icon"
              style={{ margin: '0 auto 16px', background: '#fef2f2', color: '#dc2626' }}
            >
              <AlertTriangle size={28} />
            </div>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 8 }}>Something went wrong</h2>
            <p className="text-secondary text-sm" style={{ marginBottom: 20 }}>
              {this.state.error?.message || 'An unexpected rendering error occurred in BriefReady.'}
            </p>
            <button className="btn btn-primary" onClick={this.handleReset}>
              <RotateCcw size={16} /> Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
