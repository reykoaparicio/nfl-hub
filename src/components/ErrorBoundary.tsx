import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SnapCast render error:', error, info)
  }

  render() {
    if (this.state.error) {
      const msg = this.state.error.message || 'An unexpected error occurred while rendering this view.'
      const isChunkErr = /dynamically imported module|importing a module script|chunk/i.test(msg)
      return (
        <div className="card err-card" role="alert">
          <h2>{isChunkErr ? 'New version available' : 'Something went wrong'}</h2>
          <p>{isChunkErr ? 'The site was just updated. Refresh to load the latest version.' : msg}</p>
          <div className="err-actions">
            <button
              type="button"
              className="signin-btn"
              onClick={() => (isChunkErr ? window.location.reload() : this.setState({ error: null }))}
            >
              {isChunkErr ? 'Reload page' : 'Try again'}
            </button>
            <a href="/" className="prof-outline-btn">Back to Scores</a>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
