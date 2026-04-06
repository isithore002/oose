'use client'
import { useEffect, useState } from 'react'
import { Search, Printer, AlertTriangle, Train, PlusCircle, UserCircle } from 'lucide-react'
import { generateTicketPDF } from '@/lib/generateTicketPDF'
import Link from 'next/link'
import Navbar from '@/components/Navbar'

type Booking = {
  id: string
  pnr: string
  status: 'confirmed' | 'cancelled' | 'waiting' | 'pending'
  journey_date: string
  total_fare: number
  passenger_name: string
  seat_number?: string
  created_at: string
  trains: {
    name: string
    train_number: string
    source: string
    destination: string
    departure_time: string
    arrival_time: string
  }
}

export default function TicketAgentDashboard() {
  const [searchPnr, setSearchPnr] = useState('')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState<string | null>(null)

  async function fetchBookings(pnr: string = '') {
    setLoading(true)
    try {
      const res = await fetch(`/api/agent/bookings${pnr ? `?pnr=${pnr}` : ''}`)
      const data = await res.json()
      if (Array.isArray(data)) setBookings(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    fetchBookings(searchPnr)
  }

  async function handleCancel(bookingId: string) {
    if (!confirm('Are you sure you want to cancel this booking? This action is irreversible.')) return
    setCancelling(bookingId)
    const res = await fetch('/api/bookings/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId }),
    })
    const data = await res.json()
    if (data.success) {
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: 'cancelled' } : b))
    } else {
      alert(data.error)
    }
    setCancelling(null)
  }

  const printTicket = (b: Booking) => {
    generateTicketPDF({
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
    })
  }

  return (
    <div className="min-h-screen bg-[#111] text-white font-sans">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-8 pt-24">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-10 bg-[#1a1a1a] p-6 rounded-2xl border border-[#2a2a2a] shadow-lg">
          <div className="flex items-center gap-4">
             <div className="w-14 h-14 bg-[#ccaa66]/10 rounded-full flex items-center justify-center">
               <UserCircle className="w-8 h-8 text-[#ccaa66]" />
             </div>
             <div>
               <h1 className="text-2xl font-bold bg-gradient-to-r from-[#ccaa66] to-[#eebb69] bg-clip-text text-transparent">Agent Portal</h1>
               <p className="text-gray-400 text-sm">Issue tickets & manage reservations</p>
             </div>
          </div>
          
          <Link href="/dashboard/passenger" className="flex items-center gap-2 px-6 py-3 bg-[#ccaa66] text-[#111] rounded-xl font-bold hover:bg-[#eebb69] transition-transform active:scale-95 shadow-lg shadow-[#ccaa66]/20">
             <PlusCircle className="w-5 h-5" />
             New Booking
          </Link>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mb-8 relative max-w-xl">
          <input 
            type="text" 
            placeholder="Search by Passenger PNR..." 
            value={searchPnr}
            onChange={(e) => setSearchPnr(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-[#333] rounded-xl px-12 py-4 text-white focus:outline-none focus:border-[#ccaa66] transition-colors"
          />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
          <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 bg-[#333] hover:bg-[#444] text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors">
             Search
          </button>
        </form>

        {/* Results */}
        <div className="space-y-4">
           {loading ? (
             <div className="p-10 text-center text-gray-400">Loading reservations...</div>
           ) : bookings.length === 0 ? (
             <div className="p-10 text-center bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] text-gray-500">
                No recent bookings found.
             </div>
           ) : (
             <div className="grid gap-4">
               {bookings.map((b) => (
                 <div key={b.id} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-6 hover:border-[#444] transition-colors">
                    
                    <div className="flex items-center gap-6 w-full md:w-auto">
                      <div className="flex flex-col items-center justify-center bg-[#2a2a2a] p-3 rounded-lg min-w-[100px]">
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">PNR</p>
                        <p className="text-[#ccaa66] font-black tracking-widest text-lg">{b.pnr}</p>
                      </div>

                      <div className="flex-1">
                        <div className="flex items-baseline gap-3 mb-1">
                          <p className="text-white font-bold text-lg">{b.passenger_name}</p>
                          <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${b.status === 'confirmed' ? 'bg-[#0d2e1a] text-[#4ade80]' : b.status === 'cancelled' ? 'bg-[#2e0d0d] text-[#f87171]' : 'bg-[#2e2200] text-[#fbbf24]'}`}>
                            {b.status}
                          </span>
                        </div>
                        <p className="text-gray-400 text-sm flex items-center gap-2">
                           <Train className="w-3 h-3" /> {b.trains?.name} • {b.trains?.source} to {b.trains?.destination}
                        </p>
                        <p className="text-gray-500 text-xs mt-1">Date: {b.journey_date} • Seat: {b.seat_number || 'Gen'}</p>
                      </div>
                    </div>

                    <div className="flex gap-3 w-full md:w-auto shrink-0">
                      {b.status === 'confirmed' && (
                        <>
                          <button 
                            onClick={() => printTicket(b)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 border border-[#ccaa66] text-[#ccaa66] hover:bg-[#ccaa66]/10 rounded-lg text-sm font-bold transition-colors"
                          >
                             <Printer className="w-4 h-4" /> Print PDF
                          </button>
                          
                          <button 
                            onClick={() => handleCancel(b.id)}
                            disabled={cancelling === b.id}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 border border-red-900 text-red-400 hover:bg-red-950/30 rounded-lg text-sm font-bold transition-colors disabled:opacity-50"
                          >
                             <AlertTriangle className="w-4 h-4" /> {cancelling === b.id ? '...' : 'Cancel'}
                          </button>
                        </>
                      )}
                    </div>

                 </div>
               ))}
             </div>
           )}
        </div>
      </div>
    </div>
  )
}
