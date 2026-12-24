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
    console.error('NFLHub render error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card err-card" role="alert">
          <h2>Something went wrong</h2>
          <p>{this.state.error.message || 'An unexpected error occurred while rendering this view.'}</p>
          <div className="err-actions">
            <button
              type="button"
              className="signin-btn"
              onClick={() => this.setState({ error: null })}
            >
              Try again
            </button>
            <a href="/" className="prof-outline-btn">Back to Scores</a>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
