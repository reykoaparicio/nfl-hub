import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'

export type SkeletonVariant = 'scores' | 'table' | 'cards' | 'detail'

export function PageSkeleton({ variant = 'detail' }: { variant?: SkeletonVariant }) {
  if (variant === 'scores') {
    return (
      <div className="skel-wrap" aria-busy="true" aria-label="Loading scores">
        {Array.from({ length: 5 }, (_, i) => (
          <div className="skel-card" key={i}>
            <div className="skel-row"><span className="skel-circle" /><span className="skel-line md" /></div>
            <div className="skel-row"><span className="skel-circle" /><span className="skel-line sm" /></div>
          </div>
        ))}
      </div>
    )
  }
  if (variant === 'table') {
    return (
      <div className="skel-wrap" aria-busy="true" aria-label="Loading table">
        <div className="skel-card">
          <div className="skel-line lg" />
          {Array.from({ length: 7 }, (_, i) => (
            <div className="skel-row" key={i}>
              <span className="skel-circle" />
              <span className="skel-line md" />
            </div>
          ))}
        </div>
      </div>
    )
  }
  if (variant === 'cards') {
    return (
      <div className="skel-wrap" aria-busy="true" aria-label="Loading content">
        <div className="skel-card">
          <div className="skel-line lg" />
          <div className="skel-line md" />
        </div>
        <div className="skel-grid">
          {Array.from({ length: 4 }, (_, i) => (
            <div className="skel-card" key={i}>
              <div className="skel-line md" />
              <div className="skel-row"><span className="skel-circle" /><span className="skel-line sm" /></div>
              <div className="skel-row"><span className="skel-circle" /><span className="skel-line md" /></div>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="skel-wrap" aria-busy="true" aria-label="Loading details">
      <div className="skel-card">
        <div className="skel-line lg" />
        <div className="skel-line md" />
        <div className="skel-line sm" />
      </div>
      <div className="skel-card">
        <div className="skel-line md" />
        <div className="skel-line sm" />
        <div className="skel-line md" />
      </div>
    </div>
  )
}

/** Renders shimmer loading / retryable error states, then children once data is ready. */
export default function QueryState<T>({
  query,
  what,
  variant = 'detail',
  children,
}: {
  query: UseQueryResult<T>
  what: string
  variant?: SkeletonVariant
  children: (data: T) => ReactNode
}) {
  if (query.error) {
    const msg = query.error instanceof Error ? query.error.message : String(query.error)
    return (
      <div className="card err-card" role="alert">
        <h2>Couldn’t load {what}</h2>
        <p>{msg}</p>
        <div className="err-actions">
          <button
            type="button"
            className="signin-btn"
            disabled={query.isFetching}
            onClick={() => { void query.refetch() }}
          >
            {query.isFetching ? 'Retrying…' : 'Try again'}
          </button>
        </div>
      </div>
    )
  }
  if (query.isLoading || !query.data) return <PageSkeleton variant={variant} />
  return <>{children(query.data)}</>
}
