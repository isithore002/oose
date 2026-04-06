'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import TrainCard from '@/components/TrainCard'
import SearchBar from '@/components/SearchBar'
import TourPackageCard from '@/components/TourPackageCard'

export type Train = {
  id: string
  train_number: string
  name: string
  source: string
  destination: string
  departure_time: string
  arrival_time: string
  available_seats: number
  fare_per_seat: number
  duration?: string
}

export default function PassengerSearchPage() {
  const router = useRouter()
  const [trains, setTrains] = useState<Train[]>([])
  const [tours, setTours] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [query, setQuery] = useState({ source: '', destination: '', date: '' })

  useEffect(() => {
    fetch('/api/tours').then(r => r.json()).then(setTours)
  }, [])

  async function handleSearch(source: string, destination: string, date: string) {
    setLoading(true)
    setQuery({ source, destination, date })
    try {
      const res = await fetch(
        `/api/trains/search?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&date=${date}`
      )
      const data = await res.json()
      setTrains(data)
      setSearched(true)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  function handleBook(train: Train) {
    router.push(`/dashboard/passenger/book?trainId=${train.id}&date=${query.date}`)
  }

  return (
    <div className="bg-[#111] min-h-screen">
      
      {/* Hero Header with Background Image */}
      <div 
        className="w-full relative bg-black/60 pt-24 pb-32 px-4 shadow-2xl"
        style={{
          backgroundImage: 'linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.8)), url("https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&q=80")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'overlay'
        }}
      >
        <div className="max-w-6xl mx-auto z-10 relative mt-10">
          <div className="mb-12">
            <h1 className="text-xl md:text-2xl font-bold text-[#eebb69] mb-2 tracking-wider">
              Relax with
            </h1>
            <h2 className="text-4xl md:text-6xl font-black text-white mb-6 tracking-tighter shadow-black drop-shadow-lg leading-tight">
              Van Lang Tour
            </h2>
            <button className="bg-[#eebb69] text-black font-bold px-6 py-2 border-2 border-[#eebb69] hover:bg-transparent hover:text-[#eebb69] rounded-lg text-sm transition-colors mt-2">
              Read More !
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-16 max-w-2xl opacity-90 pb-8 relative z-20">
             <div className="bg-[#ccaa66] rounded-xl p-5 flex items-center gap-5 shadow-lg text-white">
               <div className="shrink-0 text-white">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
               </div>
               <p className="text-xs md:text-sm font-bold text-left leading-relaxed text-black/90">It's very easy to order a train ticket online, VLT E-ticket can not be lost or forgotten at home</p>
             </div>
             
             <div className="bg-[#ccaa66] rounded-xl p-5 flex items-center gap-5 shadow-lg text-white">
               <div className="shrink-0 text-white">
                 <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/></svg>
               </div>
               <p className="text-xs md:text-sm font-bold text-left leading-relaxed text-black/90">To order ticket all you need is Internet, a couple minutes and a payment card. Grab bonuses.</p>
             </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-[4rem] mb-16 relative z-30">
        <div className="p-4 bg-transparent max-w-4xl">
           <SearchBar onSearch={handleSearch} loading={loading} />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-4 pb-24 relative z-20">
        
        {/* Results */}
        {searched && (
          <div className="mb-24">
            <div className="flex items-center justify-between mb-8 border-b border-gray-800 pb-4">
              <h2 className="text-2xl font-bold text-white uppercase tracking-wider">
                Available Tickets
              </h2>
              <p className="text-sm font-medium text-[#eebb69]">
                {query.source.toUpperCase()} <span className="mx-2 text-white">→</span> {query.destination.toUpperCase()}
              </p>
            </div>

            {trains.length === 0 ? (
              <div className="bg-black border border-gray-800 rounded-xl text-center py-20 text-gray-500">
                No trains found for this route and date.
              </div>
            ) : (
              <div className="space-y-6">
                {trains.map(train => (
                  <TrainCard key={train.id} train={train} onBook={handleBook} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Popular Tour Packages (Design Implementation) */}
        {!searched && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl md:text-3xl font-bold tracking-tight text-white">Popular Tour Packages</h2>
              <span className="text-xs text-[#eebb69] uppercase font-bold tracking-widest cursor-pointer hover:underline">View All Tours</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {tours.length === 0 ? (
                 <div className="col-span-3 text-center py-20 text-gray-500 bg-black/50 border border-gray-800 rounded-2xl shadow-inner">
                   Loading amazing experiences...
                 </div>
              ) : (
                tours.map(tour => (
                  <TourPackageCard key={tour.id} tour={tour} />
                ))
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

