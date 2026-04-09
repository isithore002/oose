'use client'
import { useEffect, useState } from 'react'
import { Train, Clock } from 'lucide-react'
import { generateTicketPDF } from '@/lib/generateTicketPDF'
import TrainStatusBadge from '@/components/TrainStatusBadge'

type Booking = {
  id: string
  pnr: string
  status: 'confirmed' | 'cancelled' | 'waiting'
  journey_date: string
  total_fare: number
  passenger_name: string
  created_at: string
  seat_number?: string
  train_id?: string
  trains: {
    name: string
    train_number: string
    source: string
    destination: string
    departure_time: string
    arrival_time: string
  }
}

const STATUS_STYLE = {
  confirmed: { bg: 'bg-[#0d2e1a]', text: 'text-[#4ade80]', label: 'Confirmed' },
  cancelled:  { bg: 'bg-[#2e0d0d]', text: 'text-[#f87171]', label: 'Cancelled' },
  waiting:    { bg: 'bg-[#2e2200]', text: 'text-[#fbbf24]', label: 'Waitlisted' },
}

export default function MyTicketsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all')

  useEffect(() => {
    fetch('/api/bookings/mine')
      .then(r => r.json())
      .then(data => { 
        if (Array.isArray(data)) {
          setBookings(data)
        } else {
          setBookings([])
          console.error("API Error or no data:", data)
        }
        setLoading(false) 
      })
      .catch(() => {
        setBookings([])
        setLoading(false)
      })
  }, [])

  async function handleCancel(bookingId: string) {
    if (!confirm('Cancel this booking and request a refund?')) return
    setCancelling(bookingId)
    const res = await fetch('/api/bookings/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId }),
    })
    const data = await res.json()
    if (data.success) {
      setBookings(prev =>
        prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b)
      )
    } else {
      alert(data.error)
    }
    setCancelling(null)
  }

  const filtered = bookings.filter(b => filter === 'all' || b.status === filter)
  const isPast = (date: string) => new Date(date) < new Date()

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-gray-400 text-sm">Loading your tickets…</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-[#eebb69] text-2xl font-bold">My tickets</h1>
        <p className="text-gray-400 text-sm mt-1">
          {bookings.length} booking{bookings.length !== 1 ? 's' : ''} total
        </p>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 mb-8">
        {(['all', 'confirmed', 'cancelled'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
              filter === f 
                ? 'border-[#ccaa66] bg-[#ccaa66]/10 text-[#eebb69]' 
                : 'border-gray-800 bg-transparent text-gray-500 hover:border-gray-600'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Ticket cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500 text-sm border border-gray-800 rounded-xl bg-black/50">
          No tickets found.
        </div>
      ) : (
        filtered.map(b => {
          const s = STATUS_STYLE[b.status]
          const past = isPast(b.journey_date)
          return (
            <div
              key={b.id}
              className={`bg-[#1a1a1a] border border-gray-800 rounded-2xl mb-4 overflow-hidden shadow-lg ${
                past && b.status === 'cancelled' ? 'opacity-50' : 'opacity-100'
              }`}
            >
              {/* Top strip */}
              <div className={`h-1 w-full ${b.status === 'confirmed' ? 'bg-[#ccaa66]' : 'bg-gray-800'}`} />

              <div className="p-5 md:p-6">
                {/* Row 1 */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-white font-bold text-lg">{b.trains?.name || 'Unknown Train'}</p>
                    <p className="text-gray-500 text-xs mt-1">#{b.trains?.train_number}</p>
                  </div>
                  <span className={`${s.bg} ${s.text} text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest`}>
                    {s.label}
                  </span>
                </div>

                {b.status === 'confirmed' && !past && b.train_id && (
                  <div className="mb-4">
                    <TrainStatusBadge trainId={b.train_id} />
                  </div>
                )}

                {/* Row 2 */}
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-20">
                    <p className="text-white text-xl font-bold">{b.trains?.departure_time.slice(0, 5)}</p>
                    <p className="text-gray-500 text-xs font-medium">{b.trains?.source}</p>
                  </div>
                  
                  <div className="flex-1 flex flex-col items-center">
                    <div className="flex items-center w-full gap-2">
                      <div className="w-2 h-2 rounded-full border-2 border-gray-600 space-x-0" />
                      <div className="flex-1 border-t-2 border-dotted border-gray-700" />
                      <Train className="w-4 h-4 text-gray-500" />
                      <div className="flex-1 border-t-2 border-dotted border-gray-700" />
                      <div className="w-2 h-2 rounded-full border-2 border-[#ccaa66] bg-[#ccaa66]" />
                    </div>
                    <p className="text-[#eebb69] text-xs mt-2 font-bold tracking-wide">
                      {b.journey_date}
                    </p>
                  </div>

                  <div className="w-20 text-right">
                    <p className="text-white text-xl font-bold">{b.trains?.arrival_time.slice(0, 5)}</p>
                    <p className="text-gray-500 text-xs font-medium">{b.trains?.destination}</p>
                  </div>
                </div>

                {/* Row 3 */}
                <div className="flex justify-between items-center border-t border-gray-800 pt-4 mt-2">
                  <div>
                    <p className="text-gray-600 text-[10px] uppercase font-bold tracking-widest mb-1">PNR No.</p>
                    <p className="text-[#ccaa66] font-bold tracking-wider">{b.pnr}</p>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-gray-600 text-[10px] uppercase font-bold tracking-widest mb-1">Passenger</p>
                    <p className="text-gray-300 text-sm font-medium">{b.passenger_name}</p>
                    <p className="text-gray-500 text-xs mt-1">Seat: {b.seat_number || 'General'}</p>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-[#ccaa66] text-xl font-bold mb-1">
                       ₫{b.total_fare.toLocaleString()}
                    </p>
                    {b.status === 'confirmed' && !past && (
                      <div className="flex flex-col gap-2 items-end">
                        <button
                          onClick={() => generateTicketPDF({
                            pnr:           b.pnr,
                            passengerName: b.passenger_name,
                            trainName:     b.trains?.name || 'VLT',
                            trainNumber:   b.trains?.train_number || 'N/A',
                            source:        b.trains?.source || 'N/A',
                            destination:   b.trains?.destination || 'N/A',
                            journeyDate:   b.journey_date,
                            departureTime: b.trains?.departure_time || '',
                            arrivalTime:   b.trains?.arrival_time || '',
                            seatNumber:    b.seat_number || 'General',
                            fare:          b.total_fare,
                          })}
                          className="w-full whitespace-nowrap px-3 py-1.5 border border-[#ccaa66] text-[#ccaa66] rounded-md text-xs font-bold hover:bg-[#ccaa66]/10 transition-colors"
                        >
                          Download PDF
                        </button>
                        <button
                          onClick={() => handleCancel(b.id)}
                          disabled={cancelling === b.id}
                          className="w-full text-red-400 border border-red-900/50 hover:bg-red-950/30 px-3 py-1.5 rounded-md text-xs font-bold transition-all disabled:opacity-50"
                        >
                          {cancelling === b.id ? 'Cancelling…' : 'Cancel Booking'}
                        </button>
                      </div>
                    )}
                    {past && b.status === 'confirmed' && (
                      <p className="text-gray-500 text-xs mt-1 font-bold">Journey completed</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
