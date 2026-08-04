import { AlertTriangle, Server } from 'lucide-react'

export default function EnvironmentBanner() {
  const env = import.meta.env.VITE_ENV || (import.meta.env.DEV ? 'development' : 'production')

  if (env === 'production') {
    return null
  }

  if (env === 'staging') {
    return (
      <div className="bg-amber-500 text-slate-950 font-bold text-xs py-1.5 px-4 text-center shadow-inner flex items-center justify-center gap-2 border-b border-amber-600 print:hidden z-50 relative">
        <AlertTriangle size={14} className="shrink-0 animate-pulse text-slate-950" />
        <span>STAGING ENVIRONMENT &mdash; Test Data Only (Safe for Testing)</span>
      </div>
    )
  }

  return (
    <div className="bg-blue-600 text-white font-semibold text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 print:hidden z-50 relative">
      <Server size={14} className="shrink-0" />
      <span>LOCAL DEVELOPMENT &mdash; Running on Localhost</span>
    </div>
  )
}
