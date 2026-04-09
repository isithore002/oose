'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export type LoginRole = 'passenger' | 'admin' | 'manager' | 'agent'

const ROLE_DASHBOARD_PATH: Record<LoginRole, string> = {
  passenger: '/dashboard/passenger',
  admin: '/dashboard/admin',
  manager: '/dashboard/manager',
  agent: '/dashboard/ticketagent',
}

const ROLE_LABEL: Record<LoginRole, string> = {
  passenger: 'Passenger',
  admin: 'Admin',
  manager: 'Manager',
  agent: 'Ticket Agent',
}

type RoleLoginFormProps = {
  expectedRole?: LoginRole
  title?: string
  subtitle?: string
  allowRegister?: boolean
}

export default function RoleLoginForm({
  expectedRole,
  title = 'Passenger Login',
  subtitle = 'Sign in to continue your booking journey',
  allowRegister = true,
}: RoleLoginFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirectTo')
  const message = searchParams.get('message')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: sbError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (sbError) {
      setError(sbError.message)
      setLoading(false)
      return
    }

    if (data.user) {
      const { data: userData } = await supabase.from('users').select('role').eq('id', data.user.id).single()
      const role = (userData?.role || 'passenger') as LoginRole

      if (expectedRole && role !== expectedRole) {
        await supabase.auth.signOut()
        setError(`This login is only for ${ROLE_LABEL[expectedRole]} (${expectedRole}). Please use the correct portal.`)
        setLoading(false)
        return
      }

      const dashboardPath = ROLE_DASHBOARD_PATH[role] || ROLE_DASHBOARD_PATH.passenger

      if (redirectTo && !expectedRole && redirectTo !== '/dashboard/passenger') {
        router.push(redirectTo)
      } else {
        router.push(dashboardPath)
      }
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        backgroundImage: 'linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.6)), url("https://images.unsplash.com/photo-1557343569-eb8a24300e57?auto=format&fit=crop&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-3xl p-8 shadow-2xl relative z-10 transition-all">
        <div className="flex items-center gap-2 mb-8 mt-2">
          <div className="w-8 h-8 rounded bg-[#eebb69] flex flex-col justify-center items-center text-black font-black text-xs leading-none">
            VLT
          </div>
          <span className="text-xl font-black text-gray-900 tracking-tight">
            <span className="text-[#d8b870]">Van Lang</span> Tour
          </span>
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">{title}</h1>
          <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          {expectedRole && (
            <p className="text-xs text-gray-600 mt-2">
              Role: <span className="font-bold">{expectedRole}</span> | Dashboard: <span className="font-bold">{ROLE_DASHBOARD_PATH[expectedRole]}</span>
            </p>
          )}
        </div>

        {message && (
          <div className="bg-green-50 text-green-700 p-3 rounded-xl text-xs mb-6 font-bold text-center border border-green-100 uppercase tracking-widest shadow-sm">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-6 font-medium text-center border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-8 pb-4">
          <div className="relative">
            <input
              type="email"
              placeholder="Phone Number / Email"
              className="w-full bg-transparent border-0 border-b-2 border-gray-300 focus:border-[#d8b870] focus:ring-0 px-0 py-2 text-gray-900 font-medium placeholder-gray-400 outline-none transition-colors"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="relative">
            <input
              type="password"
              placeholder="Password"
              className="w-full bg-transparent border-0 border-b-2 border-gray-300 focus:border-[#d8b870] focus:ring-0 px-0 py-2 text-gray-900 font-medium placeholder-gray-400 outline-none transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <svg className="absolute right-0 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 cursor-pointer" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>

          <div className="flex items-center justify-between text-xs mt-2 relative top-[-10px]">
            <label className="flex items-center gap-2 cursor-pointer text-gray-600 font-medium">
              <input type="checkbox" className="rounded text-[#d8b870] focus:ring-[#d8b870] border-gray-300" />
              Remember me
            </label>
            <a href="#" className="font-medium text-gray-800 hover:text-[#d8b870]">
              Forgot Password
            </a>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-[#d8b870] text-black font-extrabold px-12 py-3 rounded-full hover:bg-[#c6a45b] focus:ring-2 focus:ring-offset-2 focus:ring-[#d8b870] disabled:opacity-70 disabled:cursor-not-allowed transition-all text-sm uppercase tracking-wider shadow-md"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </div>
        </form>

        <div className="mt-8 space-y-3 text-center text-xs text-gray-500 font-medium">
          {allowRegister && (
            <p>
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-[#d8b870] hover:underline font-bold">
                Sign up
              </Link>
            </p>
          )}
          <p>
            Staff login portals:{' '}
            <Link href="/login/admin" className="text-[#d8b870] hover:underline font-bold">Admin (admin)</Link>
            {' '}|{' '}
            <Link href="/login/manager" className="text-[#d8b870] hover:underline font-bold">Manager (manager)</Link>
            {' '}|{' '}
            <Link href="/login/ticket-agent" className="text-[#d8b870] hover:underline font-bold">Ticket Agent (agent)</Link>
          </p>
          <p className="text-[11px] text-gray-500">
            admin → /dashboard/admin | manager → /dashboard/manager | agent → /dashboard/ticketagent
          </p>
        </div>
      </div>
    </div>
  )
}
