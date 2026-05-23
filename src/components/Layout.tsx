import { useState, useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, Users, PlusCircle, Settings, LogOut, History, RefreshCw } from 'lucide-react'
import { useBranch } from '../context/BranchContext'
import { useAuth } from '../context/AuthContext'
import { BRANCHES } from '../lib/branches'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const { branch, setBranch } = useBranch()
  const { user, signOut } = useAuth()
  const location = useLocation()

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pullProgress, setPullProgress] = useState(0)

  useEffect(() => {
    let startY = 0
    let pulling = false
    
    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY
        pulling = true
      }
    }
    
    const handleTouchMove = (e: TouchEvent) => {
      if (!pulling) return
      const currentY = e.touches[0].clientY
      const diff = currentY - startY
      
      if (diff > 0) {
        const progress = Math.min((diff / 150) * 100, 100)
        setPullProgress(progress)
        
        if (progress >= 100 && !isRefreshing) {
          pulling = false
          setIsRefreshing(true)
          setPullProgress(0)
          window.location.reload()
        }
      }
    }
    
    const handleTouchEnd = () => {
      pulling = false
      setPullProgress(0)
    }
    
    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: true })
    document.addEventListener('touchend', handleTouchEnd, { passive: true })
    
    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isRefreshing])

  if (!user) return <>{children}</>

  const isAdmin = user.role === 'admin'

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Home },
    { name: 'New Order', path: '/order', icon: PlusCircle },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'History', path: '/history', icon: History },
  ]

  const adminItems = [
    { name: 'Prices', path: '/prices', icon: Settings },
  ]

  const mobileNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: Home },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'History', path: '/history', icon: History },
    ...(isAdmin ? [{ name: 'Prices', path: '/prices', icon: Settings }] : []),
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 relative pb-20 md:pb-0 font-sans text-slate-800">
      
      {/* Pull to Refresh Visual Indicator (Mobile Only) */}
      <div 
        className="md:hidden fixed top-0 left-0 right-0 flex justify-center z-50 pointer-events-none transition-transform"
        style={{ transform: `translateY(${pullProgress > 0 ? pullProgress * 0.5 : -100}px)`, opacity: pullProgress / 100 }}
      >
        <div className="bg-white rounded-full shadow-lg p-2 border border-slate-100 flex items-center justify-center">
          <RefreshCw className={`text-blue-500 ${isRefreshing ? 'animate-spin' : ''}`} size={24} style={{ transform: `rotate(${pullProgress * 3.6}deg)` }} />
        </div>
      </div>


      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r shadow-sm fixed top-0 bottom-0 left-0 print:hidden">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">LPG System</h1>
        </div>

        {isAdmin ? (
          <div className="px-4 mb-6">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
              Current Branch
            </label>
            <div className="relative">
              <select
                className="w-full appearance-none bg-slate-100 border-none rounded-lg py-2.5 pl-4 pr-10 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
                value={branch.id}
                onChange={(e) => {
                  const found = BRANCHES.find((b) => b.id === e.target.value)
                  if (found) setBranch(found)
                }}
              >
                {BRANCHES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
              <div className={`absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${branch.color}`}></div>
            </div>
          </div>
        ) : (
          <div className="px-4 mb-6">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">
              Current Branch
            </label>
            <div className="flex items-center gap-3 p-3 bg-slate-100 rounded-lg">
               <div className={`w-3 h-3 rounded-full shadow-inner ${branch.color}`}></div>
               <span className="text-sm font-bold text-slate-700">{branch.name}</span>
            </div>
          </div>
        )}

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive(item.path)
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <item.icon size={20} className={isActive(item.path) ? 'text-blue-600' : 'text-slate-400'} />
              {item.name}
            </Link>
          ))}
          
          {isAdmin && (
            <>
              <div className="pt-4 pb-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3">
                  Admin Controls
                </p>
              </div>
              {adminItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive(item.path)
                      ? 'bg-purple-50 text-purple-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <item.icon size={20} className={isActive(item.path) ? 'text-purple-600' : 'text-slate-400'} />
                  {item.name}
                </Link>
              ))}
            </>
          )}
        </nav>

        <div className="p-4 border-t mt-auto">
          <div className="flex items-center justify-between px-3 py-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg">
                {user.name.charAt(0)}
              </div>
              <div className="text-sm">
                <p className="font-semibold text-slate-700 leading-tight">{user.name}</p>
                <p className="text-xs text-slate-500 capitalize">{user.role}</p>
              </div>
            </div>
            <button onClick={signOut} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Sign Out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-white border-b sticky top-0 z-20 shadow-sm flex items-center justify-between p-4 print:hidden">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">LPG System</h1>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {isAdmin ? (
              <select
                className="text-xs font-bold bg-slate-100 rounded py-1.5 px-2 border-0 outline-none text-slate-700 max-w-[80px]"
                value={branch.id}
                onChange={(e) => {
                  const found = BRANCHES.find((b) => b.id === e.target.value)
                  if (found) setBranch(found)
                }}
              >
                {BRANCHES.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            ) : (
              <div className="text-xs font-bold text-slate-700 bg-slate-100 rounded py-1.5 px-2">
                {branch.name}
              </div>
            )}
            <div className={`w-2.5 h-2.5 rounded-full shadow-inner ${branch.color}`}></div>
          </div>
          
          <button onClick={signOut} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Sign Out">
            <LogOut size={18} />
          </button>
        </div>
      </header>


      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 w-full max-w-5xl mx-auto pb-8 md:pb-8 print:p-0 print:m-0 print:w-auto print:max-w-none">
        {children}
      </main>

      {/* FAB (Floating Action Button) for Mobile */}
      <div className="md:hidden fixed bottom-24 right-5 z-40 print:hidden">
        <Link 
          to="/order"
          className="flex items-center justify-center w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg shadow-blue-500/30 hover:bg-blue-700 active:scale-95 transition-all"
        >
          <PlusCircle size={28} strokeWidth={2} />
        </Link>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)] z-30 flex justify-around items-center h-[72px] px-1 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] print:hidden">
        {mobileNavItems.map((item) => {
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1.5 transition-colors ${
                isActive(item.path) ? 'text-blue-600' : 'text-slate-400 hover:text-slate-800'
              }`}
            >
              <div className={`p-1.5 rounded-xl ${isActive(item.path) ? 'bg-blue-50' : ''}`}>
                <item.icon size={24} strokeWidth={isActive(item.path) ? 2.5 : 2} />
              </div>
              <span className={`text-[10px] ${isActive(item.path) ? 'font-bold' : 'font-medium'}`}>{item.name}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
