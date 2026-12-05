import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { RefreshCw, X } from 'lucide-react'

const CHECK_INTERVAL_MS = 60_000

export default function VersionUpdateBanner() {
  const { pathname } = useLocation()
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const checkVersion = useCallback(async () => {
    try {
      const response = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
      })
      if (!response.ok) return
      const data: unknown = await response.json()
      if (
        typeof data === 'object' &&
        data !== null &&
        'version' in data &&
        typeof (data as { version?: unknown }).version === 'string' &&
        (data as { version: string }).version !== __APP_VERSION__
      ) {
        setUpdateAvailable(true)
      }
    } catch {
      // Ignore transient network errors so offline staff are never interrupted.
    }
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) void checkVersion()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pathname, checkVersion])

  useEffect(() => {
    const intervalId = window.setInterval(checkVersion, CHECK_INTERVAL_MS)

    const handleFocus = () => {
      checkVersion()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkVersion()
      }
    }
    const handleDevTrigger = () => {
      setDismissed(false)
      checkVersion()
    }

    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('dev-check-version', handleDevTrigger)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('dev-check-version', handleDevTrigger)
    }
  }, [checkVersion])

  if (!updateAvailable || dismissed) {
    return null
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 bg-slate-900 text-white border-b border-slate-700 shadow-md px-4 py-2.5 print:hidden"
    >
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2.5 font-medium">
          <RefreshCw size={16} className="text-blue-400 shrink-0" />
          <span>A newer version of the app is available. Refresh to load the latest update.</span>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-xs px-3 py-1.5 rounded-md transition-colors cursor-pointer"
          >
            <RefreshCw size={13} />
            Refresh Now
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update notice"
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
