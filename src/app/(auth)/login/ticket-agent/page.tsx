'use client'

import { Suspense } from 'react'
import RoleLoginForm from '@/components/auth/RoleLoginForm'

export default function TicketAgentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#111] flex items-center justify-center text-white">Loading...</div>}>
      <RoleLoginForm
        expectedRole="agent"
        title="Ticket Agent Login"
        subtitle="Booking operations and ticket management portal (role: agent)"
        allowRegister={false}
      />
    </Suspense>
  )
}
