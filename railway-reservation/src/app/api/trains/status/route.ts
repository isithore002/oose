import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const trainId = searchParams.get('trainId')

  if (!trainId) return NextResponse.json({ error: 'Missing trainId' }, { status: 400 })

  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } catch {}
        }
      }
    }
  )

  const { data: train } = await supabase
    .from('trains')
    .select('name, train_number, source, destination, departure_time')
    .eq('id', trainId)
    .single()

  if (!train) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // Deterministic mock delay 
  const seed = parseInt(train.train_number.replace(/\D/g, '')) + new Date().getHours()
  const delayMinutes = seed % 5 === 0 ? 0 : (seed % 3 === 0 ? Math.floor(seed % 20) : 0)
  const stations = [train.source, 'Junction A', 'Junction B', train.destination]
  const currentStation = stations[Math.floor((Date.now() / 3600000) % stations.length)]

  return NextResponse.json({
    trainName:      train.name,
    trainNumber:    train.train_number,
    status:         delayMinutes === 0 ? 'on_time' : 'delayed',
    delayMinutes,
    currentStation,
    nextStation:    stations[(stations.indexOf(currentStation) + 1) % stations.length],
    lastUpdated:    new Date().toISOString(),
    platforms:      { [train.source]: '3', [train.destination]: '1' },
  })
}
