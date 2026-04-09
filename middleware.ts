import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const ROLE_ROUTES: Record<string, string[]> = {
  '/dashboard/admin':   ['admin'],
  '/dashboard/manager': ['manager'],
  '/dashboard/ticketagent': ['agent', 'admin'],
  '/dashboard/passenger': ['passenger', 'agent', 'admin', 'manager'],
}

const LOGIN_BY_DASHBOARD_PREFIX: Record<string, string> = {
  '/dashboard/admin': '/login/admin',
  '/dashboard/manager': '/login/manager',
  '/dashboard/ticketagent': '/login/ticket-agent',
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/dashboard/agent')) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = request.nextUrl.pathname.replace(
      '/dashboard/agent',
      '/dashboard/ticketagent'
    )
    return NextResponse.redirect(redirectUrl)
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { session } } = await supabase.auth.getSession()

  // Not logged in → redirect to login
  if (!session && request.nextUrl.pathname.startsWith('/dashboard')) {
    const matchedDashboardPrefix = Object.keys(LOGIN_BY_DASHBOARD_PREFIX)
      .find(prefix => request.nextUrl.pathname.startsWith(prefix))

    const targetLoginPath = matchedDashboardPrefix
      ? LOGIN_BY_DASHBOARD_PREFIX[matchedDashboardPrefix]
      : '/login'

    const loginUrl = new URL(targetLoginPath, request.url)
    loginUrl.searchParams.set('redirectTo', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  if (session) {
    // Fetch the user's role
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single()

    const userRole = profile?.role ?? 'passenger'
    const path = request.nextUrl.pathname

    const matchedPrefix = Object.keys(ROLE_ROUTES)
      .filter(prefix => path.startsWith(prefix))
      .sort((a, b) => b.length - a.length)[0]

    if (matchedPrefix) {
      const allowedRoles = ROLE_ROUTES[matchedPrefix]
      if (!allowedRoles.includes(userRole)) {
        return NextResponse.redirect(new URL('/unauthorized', request.url))
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/admin/:path*',
    '/api/manager/:path*',
    '/api/bookings/:path*',
  ],
}
