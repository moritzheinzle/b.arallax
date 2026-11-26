import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '../ds/components/Button'
import { EmptyState } from '../ds/components/EmptyState'
import { Stack } from '../ds/components/Stack'

const RELOAD_KEY = 'rcj.chunkReloadAt'
/** A second chunk failure within this window shows the fallback instead of reloading again (no reload loop). */
const RELOAD_WINDOW_MS = 10_000

/** True for the errors browsers and Vite raise when a lazy chunk cannot be fetched (typically after a rebuild). */
export function isChunkLoadError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  return (
    err.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(
      err.message,
    )
  )
}

/** Reload the page once for a stale chunk. Returns false if we already reloaded a moment ago. */
export function reloadOnceForStaleChunk(now = Date.now(), reload = () => location.reload()): boolean {
  let last = 0
  try {
    last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
  } catch {
    // storage unavailable: fall through and reload once
  }
  if (now - last < RELOAD_WINDOW_MS) return false
  try {
    sessionStorage.setItem(RELOAD_KEY, String(now))
  } catch {
    // ignore
  }
  reload()
  return true
}

interface Props {
  /** Section title shown in the fallback. */
  title: string
  children: ReactNode
}

interface State {
  error: Error | null
}

/**
 * Contains a crash to one section: the rail, header, palette and status bar keep working.
 * Mount it with `key={sectionId}` so switching sections clears the error.
 */
export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (isChunkLoadError(error) && reloadOnceForStaleChunk()) return
    console.error(`[${this.props.title}] section crashed`, error, info.componentStack)
  }

  private retry = () => this.setState({ error: null })

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const stale = isChunkLoadError(error)
    return (
      <div role="alert">
        <EmptyState
          icon={<AlertTriangle />}
          title={stale ? 'The app was updated' : `${this.props.title} hit an error`}
          description={
            stale
              ? 'This part of the app could not be loaded. Reload to get the new version.'
              : error.message || 'Something went wrong while rendering this section.'
          }
          action={
            <Stack row justify="center">
              {!stale && (
                <Button icon={<RotateCcw />} onClick={this.retry}>
                  Retry
                </Button>
              )}
              <Button variant={stale ? 'primary' : 'default'} icon={<RefreshCw />} onClick={() => location.reload()}>
                Reload
              </Button>
            </Stack>
          }
        />
      </div>
    )
  }
}
