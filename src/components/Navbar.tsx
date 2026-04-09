'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { User, LogOut, Ticket } from 'lucide-react'
import type { User as SupabaseUser, Session, AuthChangeEvent } from '@supabase/supabase-js'

export default function Navbar() {
  const pathname = usePathname()
  const [user, setUser] = useState<SupabaseUser | null>(null)

  useEffect(() => {
    // Initial session check
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user ?? null)
    }
    checkSession()

    // Real-time listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  if (pathname.includes('/book')) return null

  return (
    <nav className="absolute top-0 left-0 right-0 z-50 w-full px-8 py-5 flex items-center justify-between text-white/90 font-medium bg-black/10 backdrop-blur-sm">
      <Link href="/" className="flex items-center gap-2">
        <div className="w-8 h-8 rounded bg-[#eebb69] flex flex-col justify-center items-center text-black font-black text-xs leading-none">
          <span>VLT</span>
        </div>
        <span className="text-xl font-bold tracking-wide">
          <span className="text-[#eebb69]">Van Lang</span> Tour
        </span>
      </Link>

      <div className="hidden md:flex items-center gap-8 text-sm uppercase tracking-wider">
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <Link href="/about" className="hover:text-white transition-colors">About us</Link>
        <Link href="/dashboard/passenger" className="hover:text-white transition-colors">Booking</Link>

        {user ? (
          <div className="flex items-center gap-6">
            <Link href="/dashboard/passenger/tickets" className="flex items-center gap-2 text-[#eebb69] hover:text-white transition-colors">
              <Ticket className="w-4 h-4" />
              My Tickets
            </Link>
            <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-full border border-white/10">
               <User className="w-4 h-4 text-[#eebb69]" />
               <span className="normal-case text-xs font-bold truncate max-w-[100px]">{user.email?.split('@')[0] || 'User'}</span>
               <button onClick={handleLogout} title="Logout">
                 <LogOut className="w-4 h-4 hover:text-red-400 transition-colors" />
               </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            <Link href="/register" className="bg-[#eebb69] text-black px-5 py-2 rounded-lg font-bold hover:bg-[#d5a75b] transition-colors">
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </nav>
  )
}

