import { Component } from 'react'
import { CabzyMark } from './CabzyBrand'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('[Cabzy UI Error]', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-dvh-screen flex flex-col items-center justify-center bg-obsidian-950 px-6 text-center text-white">
          <CabzyMark className="mb-6 h-12 w-12" />
          <h1 className="text-[24px] font-semibold tracking-tight">We hit a quick detour</h1>
          <p className="mt-2 max-w-sm text-[14px] text-white/60 leading-relaxed">
            Something unexpected interrupted this screen. Refresh to get back on your route.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="apple-btn-primary-lg mt-7"
          >
            Reload Cabzy
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
