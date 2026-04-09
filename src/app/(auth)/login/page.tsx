'use client'

import { Suspense } from 'react'
import RoleLoginForm from '@/components/auth/RoleLoginForm'

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111] flex items-center justify-center text-white">Loading...</div>}>
      <RoleLoginForm />
    </Suspense>
  )
}
