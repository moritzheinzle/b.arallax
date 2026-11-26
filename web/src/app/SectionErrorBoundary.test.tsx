// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isChunkLoadError, reloadOnceForStaleChunk, SectionErrorBoundary } from './SectionErrorBoundary'

let shouldThrow = true
function Bomb() {
  if (shouldThrow) throw new Error('kaboom')
  return <p>section content</p>
}

beforeEach(() => {
  shouldThrow = true
  sessionStorage.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('SectionErrorBoundary', () => {
  it('shows the error inline and recovers on Retry', async () => {
    const user = userEvent.setup()
    render(
      <SectionErrorBoundary title="Arena">
        <Bomb />
      </SectionErrorBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Arena hit an error')
    expect(screen.getByRole('alert').textContent).toContain('kaboom')
    shouldThrow = false
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(screen.getByText('section content')).toBeTruthy()
  })

  it('resets when the key (section) changes', async () => {
    const user = userEvent.setup()
    function Host() {
      const [id, setId] = useState('arena')
      return (
        <>
          <button onClick={() => setId('maze')}>go</button>
          <SectionErrorBoundary key={id} title={id}>
            <Bomb />
          </SectionErrorBoundary>
        </>
      )
    }
    render(<Host />)
    expect(screen.getByRole('alert')).toBeTruthy()
    shouldThrow = false
    await user.click(screen.getByRole('button', { name: 'go' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('chunk load errors', () => {
  it('recognises browser chunk-load messages', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Arena-abc.js'))).toBe(true)
    expect(isChunkLoadError(new TypeError('error loading dynamically imported module'))).toBe(true)
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('kaboom'))).toBe(false)
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false)
  })

  it('reloads once, then not again within the window', () => {
    const reload = vi.fn()
    expect(reloadOnceForStaleChunk(1_000_000, reload)).toBe(true)
    expect(reloadOnceForStaleChunk(1_005_000, reload)).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(reloadOnceForStaleChunk(1_020_000, reload)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
