'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ChevronLeft, Share2, AlertTriangle, Train, Bookmark, Ticket, Settings, X, ChevronUp, ChevronDown } from 'lucide-react'
import type { Train as TrainType } from '../page'
import RazorpayButton from '@/components/RazorpayButton'
import { supabase } from '@/lib/supabase'

// Custom Barcode Graphic Component
function BarcodeMock() {
  return (
    <div className="flex h-16 w-full justify-between items-end my-4 opacity-80 gap-[1px]">
       {[...Array(40)].map((_, i) => (
         <div key={i} className={`bg-black h-full ${Math.random() > 0.5 ? 'w-1' : (Math.random() > 0.8 ? 'w-2' : 'w-[2px]')}`} />
       ))}
    </div>
  )
}

function BookTrainContent() {
  const searchParams = useSearchParams()
  const trainId = searchParams.get('trainId')
  const dateStr = searchParams.get('date')
  const router = useRouter()

  const [train, setTrain] = useState<TrainType | null>(null)
  const [loading, setLoading] = useState(true)

  // Booking Flow State
  const [step, setStep] = useState<'seatSelection' | 'details' | 'payment' | 'ticket'>('seatSelection')
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null)
  
  // Real dynamic taken seats state
  const [takenSeats, setTakenSeats] = useState<string[]>([])

  // Details
  const [passengerName, setPassengerName] = useState('')

  // Confirmation Details
  const [bookingId, setBookingId] = useState('')
  const [pnr, setPnr] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success'>('idle')
  const [paymentError, setPaymentError] = useState('')
  const [userEmail, setUserEmail] = useState('')

  function handleRazorpaySuccess(paymentId: string) {
    if (selectedSeat) {
      setTakenSeats(prev => (prev.includes(selectedSeat) ? prev : [...prev, selectedSeat]))
    }
    setPaymentStatus('success')
    setTimeout(() => {
      setStep('ticket')
      setPaymentStatus('idle')
    }, 1000)
  }

  function handleRazorpayFailure(error: string) {
    setPaymentStatus('idle')
    setPaymentError(error)
  }

  useEffect(() => {
    async function fetchTrainAndSeats() {
      if (!trainId) return
      try {
        const res = await fetch(`/api/admin/trains`)
        const data = await res.json()
        const found = data.trains?.find((t: any) => t.id === trainId)
        if (found) setTrain(found)
        
        // Fetch taken seats using our new API route
        const dateParam = dateStr || new Date().toISOString().split('T')[0]
        const seatsRes = await fetch(`/api/seats?trainId=${trainId}&date=${dateParam}`)
        if (seatsRes.ok) {
           const seatData = await seatsRes.json()
           if (seatData.takenSeats) {
             setTakenSeats(seatData.takenSeats)
           }
        }
      } catch (e) {
      } finally {
        setLoading(false)
      }
    }
    fetchTrainAndSeats()
  }, [trainId, dateStr])

  useEffect(() => {
    async function fetchUserEmail() {
      const { data } = await supabase.auth.getUser()
      setUserEmail(data.user?.email || '')
    }
    fetchUserEmail()
  }, [])

  async function handleCreateBooking() {
    if (!train || !selectedSeat || !passengerName) return
    setLoading(true)
    
    try {
      const res = await fetch('/api/bookings/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          train_id: train.id,
          journey_date: dateStr || new Date().toISOString().split('T')[0],
          passenger_name: passengerName,
          passenger_age: 25,
          passenger_gender: 'Other',
          total_fare: train.fare_per_seat,
          seat_number: selectedSeat,
          status: 'waiting' // Enums usually accept waiting, confirmed, cancelled.
        })
      })
      if (res.ok) {
        const data = await res.json()
        setBookingId(data.booking.id)
        setPnr(data.booking.pnr)
        setPaymentError('')
        setPaymentStatus('idle')
        // Now safely show Razorpay modal
        setStep('payment')
      } else {
         const errData = await res.json()
         alert(`Booking Failed: ${errData.error || 'Server error'}`)
      }
    } catch (e: any) {
         alert(`Booking Error: ${e.message}`)
    }
    setLoading(false)
  }

  if (loading && !train) return <div className="min-h-screen bg-[#fef7f6] flex items-center justify-center">Loading...</div>
  if (!train) return <div className="min-h-screen bg-[#fef7f6]">Train not found</div>

  const durationStr = train.duration || "16 h 10 m"

  // -------------------------
  // Render Seat Selection
  // -------------------------
  if (step === 'seatSelection' || step === 'details' || step === 'payment') {
    return (
      <div className="min-h-screen bg-[#fef7f6] text-black font-serif pb-64 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-center p-6 relative">
          <button onClick={() => router.back()} className="absolute left-6">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-medium">{train.source} Station</h1>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 py-2 text-sm">
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-md bg-[#e59d9c]" /> Selected</div>
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-md border-2 border-[#e59d9c] bg-white" /> Available</div>
          <div className="flex items-center gap-1.5"><div className="w-5 h-5 rounded-md bg-[#dcdcdc] flex items-center justify-center"><X className="w-4 h-4 text-white"/></div> Unavailable</div>
        </div>

        {/* Seat Grid Area */}
        <div className="flex justify-center mt-6 px-4">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex gap-4 pr-16 relative">
            <div className="flex gap-8">
              {/* Left Side (A, B) */}
              <div>
                <div className="grid grid-cols-2 gap-x-4 text-center text-sm text-gray-400 font-bold mb-4">
                  <span>A</span><span>B</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {[...Array(8)].map((_, r) => (
                    ['A', 'B'].map((col) => {
                      const seatId = `${r+1}${col}`
                      const isTaken = takenSeats.includes(seatId)
                      const isSelected = selectedSeat === seatId
                      
                      return (
                        <button 
                          key={seatId} 
                          disabled={isTaken}
                          onClick={() => setSelectedSeat(seatId)}
                          className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center
                            ${isTaken ? 'bg-[#dcdcdc]' : ''}
                            ${!isTaken && !isSelected ? 'bg-white border-2 border-[#e59d9c]' : ''}
                            ${isSelected ? 'bg-[#e59d9c] border-2 border-[#e59d9c]' : ''}
                          `}
                        >
                           {isTaken && <X className="w-6 h-6 text-white" strokeWidth={3}/>}
                        </button>
                      )
                    })
                  ))}
                </div>
              </div>

              {/* Middle row numbers */}
              <div className="flex flex-col justify-end pb-0 text-gray-400 font-medium">
                 {/* Empty space matching the A B header */}
                 <div className="h-4 mb-4" /> 
                 {[1,2,3,4,5,6,7,8].map(n => (
                   <div key={n} className="h-10 mb-3 flex items-center justify-center -translate-y-[2px]">{n}</div>
                 ))}
              </div>

              {/* Right Side (C, D) */}
              <div>
                <div className="grid grid-cols-2 gap-x-4 text-center text-sm text-gray-400 font-bold mb-4">
                  <span>C</span><span>D</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {[...Array(8)].map((_, r) => (
                    ['C', 'D'].map((col) => {
                      const seatId = `${r+1}${col}`
                      const isTaken = takenSeats.includes(seatId)
                      const isSelected = selectedSeat === seatId
                      
                      return (
                        <button 
                          key={seatId} 
                          disabled={isTaken}
                          onClick={() => setSelectedSeat(seatId)}
                          className={`w-10 h-10 rounded-xl transition-colors flex items-center justify-center
                            ${isTaken ? 'bg-[#dcdcdc]' : ''}
                            ${!isTaken && !isSelected ? 'bg-white border-2 border-[#e59d9c]' : ''}
                            ${isSelected ? 'bg-[#e59d9c] border-2 border-[#e59d9c]' : ''}
                          `}
                        >
                           {isTaken && <X className="w-6 h-6 text-white" strokeWidth={3}/>}
                        </button>
                      )
                    })
                  ))}
                </div>
              </div>
            </div>

            {/* Coach Label */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-8">
               <ChevronUp className="w-6 h-6 text-black"/>
               <div className="[writing-mode:vertical-lr] text-lg font-medium tracking-widest text-black/80 rotate-180">
                 Executive 5
               </div>
               <ChevronDown className="w-6 h-6 text-black"/>
            </div>

          </div>
        </div>

        {/* Bottom Bar */}
        <div className="fixed bottom-0 left-0 w-full bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.05)] p-6 z-50 transition-all">
           
           {step === 'details' ? (
             <div className="mb-6 animate-fade-in text-sans">
               <label className="text-sm text-gray-500 block mb-1">Passenger Full Name</label>
               <input 
                 autoFocus
                 type="text" 
                 value={passengerName} 
                 onChange={e=>setPassengerName(e.target.value)} 
                 className="w-full border-b-2 border-gray-200 focus:border-[#e59d9c] text-lg py-2 outline-none font-sans"
                 placeholder="e.g. Anudeep"
               />
             </div>
           ) : (
            <div className="flex justify-between items-center mb-6 text-sans">
              <div className="text-gray-400 font-medium">
                <p className="mb-1">Your Seat</p>
                <p>Total Price</p>
              </div>
              <div className="text-right font-bold text-black">
                <p className="mb-1">{selectedSeat ? `Exec5 / Seat ${selectedSeat}` : '-'}</p>
                <p>{train.fare_per_seat} INR /-</p>
              </div>
            </div>
           )}
           
           <button 
             disabled={!selectedSeat || loading}
             onClick={() => {
               if (step === 'seatSelection') setStep('details')
               else if (step === 'details') handleCreateBooking()
             }}
             className="w-full bg-[#e59d9c] text-black/80 font-bold text-lg py-4 rounded-xl hover:bg-[#d68c8b] disabled:opacity-50 transition-all shadow-md font-sans tracking-wide"
           >
             {loading ? 'Creating Booking...' : (step === 'details' ? 'Proceed to Payment' : 'Continue')}
           </button>
           
           {step === 'details' && (
             <button onClick={()=>setStep('seatSelection')} className="w-full mt-2 text-center text-gray-400 text-sm py-2">Back to seat selection</button>
           )}
        </div>

        {/* Payment Gateway Modal */}
        {step === 'payment' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
             <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative border border-gray-100">
                <div className="bg-[#111] p-6 text-white flex justify-between items-center text-sans">
                   <div>
                     <p className="text-xs text-gray-400 tracking-widest uppercase mb-1">VLT Secure UPI</p>
                     <p className="text-2xl font-black text-[#e59d9c]">{train.fare_per_seat.toLocaleString()} INR</p>
                   </div>
                   <div className="flex gap-2 items-center">
                     <span className="text-[10px] font-bold tracking-wider text-gray-400 uppercase">Powered by</span>
                     <div className="w-10 h-5 bg-white rounded flex items-center justify-center text-[10px] font-black text-[#111]">UPI</div>
                   </div>
                </div>
                
                <div className="p-6 font-sans flex flex-col items-center justify-center min-h-[400px]">
                    {paymentStatus !== 'success' && (
                        <>
                            <p className="text-gray-500 mb-4 font-semibold text-lg text-center">
                              Pay securely with Razorpay. Choose UPI inside checkout to show dynamic QR.
                            </p>

                            {paymentError && (
                              <div className="w-full mb-4 bg-red-50 border border-red-100 text-red-600 rounded-lg p-3 text-sm text-center">
                                {paymentError}
                              </div>
                            )}

                            <div className="w-full">
                              <RazorpayButton
                                amount={train.fare_per_seat}
                                bookingId={bookingId}
                                passengerName={passengerName}
                                email={userEmail}
                                onSuccess={handleRazorpaySuccess}
                                onFailure={handleRazorpayFailure}
                              />
                            </div>

                            <button 
                              onClick={() => setStep('details')}
                              disabled={paymentStatus === 'processing'}
                              className="mt-4 text-sm text-gray-500 font-semibold underline underline-offset-2 hover:text-[#111] disabled:opacity-50"
                            >
                              Cancel Payment
                            </button>
                        </>
                    )}

                    {paymentStatus === 'success' && (
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-green-500 text-white rounded-full flex items-center justify-center mb-4">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <p className="text-green-600 font-black text-xl mb-1">Payment Successful!</p>
                            <p className="text-gray-500">Generating PNR...</p>
                        </div>
                    )}
                 </div>
              </div>
          </div>
        )}
      </div>
    )
  }

  // -------------------------
  // Render Ticket / Itinerary
  // -------------------------

  if (step === 'ticket') {
    return (
      <div className="min-h-screen bg-[#fef7f6] text-black font-serif pb-24 relative">
        {/* Header */}
        <div className="flex items-center justify-between p-6">
          <button onClick={() => router.push('/dashboard/passenger')}><ChevronLeft className="w-6 h-6" /></button>
          <h1 className="text-xl font-medium">ID {bookingId.slice(0, 8).toUpperCase()}</h1>
          <button><Share2 className="w-5 h-5" /></button>
        </div>

        <div className="px-6 font-sans">
          {/* Ticket Card */}
          <div className="bg-[#e59d9c] rounded-2xl p-3 shadow-lg relative overflow-hidden">
             
             {/* Cutouts */}
             <div className="absolute w-8 h-8 rounded-full bg-[#fef7f6] -left-4 top-1/2 -translate-y-1/2 z-10" />
             <div className="absolute w-8 h-8 rounded-full bg-[#fef7f6] -right-4 top-1/2 -translate-y-1/2 z-10" />

             <div className="bg-white rounded-xl p-5 relative z-0 pl-8 pr-8 shadow-sm">
                <div className="flex justify-between border-b border-gray-100 pb-4 mb-2">
                   <div>
                     <p className="text-gray-400 text-sm font-serif">Full Name</p>
                     <p className="font-bold text-black mt-1 text-lg">{passengerName}</p>
                   </div>
                   <div className="text-right">
                     <p className="text-gray-400 text-sm font-serif">Seat Place</p>
                     <p className="font-bold text-black mt-1 text-lg">Exec 5 / Seat {selectedSeat}</p>
                   </div>
                </div>
                
                <BarcodeMock />
                
                <p className="text-center font-bold tracking-wide mt-2">Booking Code {pnr}</p>
             </div>
          </div>

          <h2 className="text-lg font-serif mt-8 mb-4 px-1 text-black/90">Train Itinerary</h2>

          {/* Itinerary Box */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-50">
             <div className="flex justify-between items-center mb-6">
               <h3 className="font-bold text-black">Train Journey</h3>
               <ChevronUp className="w-5 h-5 text-gray-400" />
             </div>

             <div className="flex gap-4">
               {/* Timeline graphic */}
               <div className="flex flex-col items-center mt-1">
                 <div className="w-5 h-5 rounded-full border-2 border-purple-800 bg-white" />
                 <div className="w-px h-16 border-l-[2px] border-dotted border-gray-300 my-1" />
                 <div className="w-5 h-5 rounded-full bg-purple-800" />
               </div>
               
               {/* Timeline info */}
               <div className="flex-1 flex flex-col justify-between">
                 <div>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xl font-bold">{train.departure_time.slice(0,5)}</p>
                      <p className="font-medium text-black">{train.source}</p>
                    </div>
                    <div className="flex justify-between text-sm text-gray-400 mt-1">
                      <p>Sun, 21 Jan</p>
                      <p>{train.source} Station</p>
                    </div>
                 </div>

                 <div className="text-purple-800 font-medium py-1">
                    {durationStr}
                 </div>

                 <div>
                    <div className="flex items-baseline justify-between">
                      <p className="text-xl font-bold">{train.arrival_time.slice(0,5)}</p>
                      <p className="font-medium text-black">{train.destination}</p>
                    </div>
                    <div className="flex justify-between text-sm text-gray-400 mt-1">
                      <p>Mon, 22 Jan</p>
                      <p>{train.destination} Station</p>
                    </div>
                 </div>
               </div>
             </div>
          </div>

          {/* Requirements alert */}
          <div className="bg-white rounded-xl p-4 mt-4 shadow-sm border border-gray-50 flex items-center justify-between mb-20">
             <div className="flex items-center gap-3">
               <AlertTriangle className="w-6 h-6 text-red-500 fill-red-500/20" />
               <span className="font-bold text-black font-serif text-lg">Requirement to Board</span>
             </div>
             <ChevronDown className="w-5 h-5 text-gray-600" />
          </div>

        </div>

        {/* Fixed Bottom Icon Nav */}
        <div className="fixed bottom-0 left-0 w-full bg-[#fef7f6] pt-4 pb-6 px-10 flex justify-between items-center border-t border-gray-200 text-black z-50">
            <button onClick={() => router.push('/dashboard/passenger')} aria-label="Go to passenger dashboard">
              <Train className="w-7 h-7" />
            </button>
            <button onClick={() => router.push('/dashboard/passenger/tickets')} aria-label="Go to booking history">
              <Bookmark className="w-7 h-7 fill-black" />
            </button>
            <button onClick={() => router.push('/dashboard/passenger/tickets')} aria-label="Go to my tickets">
              <Ticket className="w-7 h-7" />
            </button>
            <button onClick={() => router.push('/')} aria-label="Go to home settings">
              <Settings className="w-7 h-7" />
            </button>
        </div>
      </div>
    )
  }

  return null
}

export default function BookPassengerPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading booking core...</div>}>
      <BookTrainContent />
    </Suspense>
  )
}
