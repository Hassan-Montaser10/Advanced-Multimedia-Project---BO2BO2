import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../Navbar.jsx'
import Splash from '../Splash.jsx'

export default function Layout() {
  const [showSplash, setShowSplash] = useState(true)
  const hideSplash = useCallback(() => setShowSplash(false), [])

  if (showSplash) return <Splash onDone={hideSplash} />

  return (
    <div className="min-h-dvh animate-[fade-in_.5s_ease]">
      <Navbar />
      <Outlet />
    </div>
  )
}
