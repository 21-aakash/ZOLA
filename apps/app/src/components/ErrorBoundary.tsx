import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="zc-shell" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="zc-card" style={{ textAlign: 'center', padding: 24 }}>
            <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>Something went wrong</h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--zc-text-muted)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              className="zc-btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
