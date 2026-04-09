'use client'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

type Tour = {
  id: string
  title: string
  description: string
  image_url: string
  highlight_tag: string
  trains: {
    id: string
    source: string
    destination: string
    departure_time: string
    fare_per_seat: number
    available_seats: number
  } | null
}

export default function TourPackageCard({ tour }: { tour: Tour }) {
  const router = useRouter()
  const train = tour.trains

  function handleClick() {
    if (!train) return
    const today = new Date()
    today.setDate(today.getDate() + 3) // default 3 days ahead
    const date = today.toISOString().split('T')[0]
    router.push(
      `/dashboard/passenger?source=${encodeURIComponent(train.source)}&destination=${encodeURIComponent(train.destination)}&date=${date}`
    )
  }

  return (
    <div
      onClick={handleClick}
      className="group relative rounded-2xl overflow-hidden cursor-pointer h-[22rem] shadow-lg border border-gray-800 transition-colors hover:border-[#ccaa66]"
    >
      <div className="absolute inset-0 bg-black/50 group-hover:bg-black/30 transition-all z-10" />
      {tour.image_url ? (
        <img 
          src={tour.image_url} 
          alt={tour.title} 
          className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700" 
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&q=80'
          }}
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-[#111]" />
      )}
      
      {/* Highlight Tag */}
      <div className="absolute top-4 left-4 z-20 bg-black/60 backdrop-blur-md text-[#ccaa66] border border-[#ccaa66]/50 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
        {tour.highlight_tag}
      </div>
      
      {/* Title Centered large */}
      <div className="absolute inset-0 flex items-center justify-center z-20">
         <h3 className="text-3xl font-bold text-white drop-shadow-2xl px-4 text-center leading-tight">
           {tour.title}
         </h3>
      </div>

      {/* Bottom Info Bar */}
      <div className="absolute bottom-0 w-full bg-white/95 backdrop-blur-md p-5 z-20 transform translate-y-2 group-hover:translate-y-0 transition-transform">
        <p className="text-black font-bold text-sm truncate mb-1">{tour.description}</p>

        {train ? (
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200">
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Route</p>
              <p className="text-xs text-black font-bold mt-0.5">
                {train.source} → {train.destination}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">From</p>
              <p className="text-[#ccaa66] text-xl font-black mt-0.5">
                ₫{train.fare_per_seat.toLocaleString()}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-xs font-bold mt-2 pt-2 border-t border-gray-200">Coming soon</p>
        )}
      </div>
    </div>
  )
}
