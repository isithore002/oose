'use client'

import { Suspense } from 'react'
import RoleLoginForm from '@/components/auth/RoleLoginForm'

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111] flex items-center justify-center text-white">Loading...</div>}>
      <RoleLoginForm
        expectedRole="admin"
        title="Admin Login"
        subtitle="Administrative access portal (role: admin)"
        allowRegister={false}
      />
    </Suspense>
  )
}
