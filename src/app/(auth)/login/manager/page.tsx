'use client'

import { Suspense } from 'react'
import RoleLoginForm from '@/components/auth/RoleLoginForm'

export default function ManagerLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111] flex items-center justify-center text-white">Loading...</div>}>
      <RoleLoginForm
        expectedRole="manager"
        title="Manager Login"
        subtitle="Operations and analytics management portal (role: manager)"
        allowRegister={false}
      />
    </Suspense>
  )
}
