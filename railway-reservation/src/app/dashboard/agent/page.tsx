import { redirect } from 'next/navigation'

export default function LegacyAgentDashboardRedirectPage() {
  redirect('/dashboard/ticketagent')
}
