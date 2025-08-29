
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { 
      hasError: false, 
      error: null,
      errorInfo: null 
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('React Error Boundary caught an error:', error, errorInfo);
    this.setState({
      error: error,
      errorInfo: errorInfo
    });

    // Check if it's a context-related error
    if (error.message && error.message.includes('useContext')) {
      console.error('Context error detected - clearing auth state');
      // Clear any problematic auth data
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          const keys = Object.keys(localStorage);
          keys.forEach(key => {
            if (key.includes('auth') || key.includes('token')) {
              localStorage.removeItem(key);
            }
          });
        }
      } catch (e) {
        console.error('Error clearing localStorage:', e);
      }
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleClearAndReload = () => {
    try {
      // Clear localStorage
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.clear();
      }
      // Clear sessionStorage
      if (typeof window !== 'undefined' && window.sessionStorage) {
        sessionStorage.clear();
      }
    } catch (e) {
      console.error('Error clearing storage:', e);
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const isContextError = this.state.error && 
        this.state.error.message && 
        this.state.error.message.includes('useContext');

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900">
          <div className="bg-gray-800 p-8 rounded-lg shadow-md w-full max-w-md text-center">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-white mb-4">App Error</h1>
            <p className="text-gray-400 mb-6">Something went wrong with the application.</p>

            <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-4 text-sm">
              {this.state.error && this.state.error.toString()}
            </div>

            {isContextError && (
              <div className="bg-yellow-500/10 border border-yellow-500 text-yellow-400 px-4 py-3 rounded mb-4 text-sm">
                React Context error detected. This is usually caused by authentication issues.
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={this.handleReload}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition duration-200"
              >
                Try Again
              </button>

              <button
                onClick={this.handleReload}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-semibold transition duration-200"
              >
                Reload App
              </button>

              <button
                onClick={this.handleClearAndReload}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition duration-200"
              >
                Clear Data & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
