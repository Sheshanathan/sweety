import React from 'react';
import BrandLogo from './BrandLogo';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="full-loader" role="alert" style={{ padding: 24, textAlign: 'center' }}>
          <BrandLogo size={76} />
          <h1 style={{ margin: '8px 0 4px', fontSize: '1.4rem', color: 'var(--text)' }}>
            Something went wrong
          </h1>
          <p style={{ margin: '0 0 12px', maxWidth: 380, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
            Sweety ran into an unexpected display error. Reloading the page should resolve it.
          </p>
          <button type="button" className="btn btn-primary" onClick={this.handleReload}>
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
