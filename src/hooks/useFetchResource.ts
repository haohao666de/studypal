import { useCallback, useEffect, useRef, useState } from 'react'

export type FetchResource<T> = {
  data: T | null
  loading: boolean
  error: Error | null
  refetch: () => void
}

type Fetcher<T, D> = (deps: D, signal: AbortSignal) => Promise<T>

export function useFetchResource<T, D>(fetcher: Fetcher<T, D>, deps: D): FetchResource<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetcherRef.current(deps, controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return
        setData(result)
        setLoading(false)
      },
      (err: unknown) => {
        if (controller.signal.aborted) return
        if (err instanceof Error && err.name === 'AbortError') return
        setError(err instanceof Error ? err : new Error(String(err)))
        setLoading(false)
      },
    )
    return () => controller.abort()
    // deps is intentionally serialized via JSON to support primitive + object deps
    // without forcing every caller to memoize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(deps), reloadKey])

  const refetch = useCallback(() => setReloadKey((k) => k + 1), [])
  return { data, loading, error, refetch }
}
