import type { Train } from '@/app/dashboard/passenger/page'

interface Props {
  train: Train
  onBook: (train: Train) => void
}

export default function TrainCard({ train, onBook }: Props) {
  // Rough calculation for duration for display purposes
  const depTime = new Date(`2000-01-01T${train.departure_time}`)
  const arrTime = new Date(`2000-01-01T${train.arrival_time}`)
  let diffHours = (arrTime.getTime() - depTime.getTime()) / (1000 * 60 * 60)
  if (diffHours < 0) diffHours += 24 // Handle overnight trains
  const durationStr = `${Math.floor(diffHours)}hrs${Math.round((diffHours % 1) * 60)}mins`

  return (
    <div className="relative overflow-hidden rounded-2xl flex max-w-4xl mx-auto items-stretch shadow-2xl h-[160px] cursor-pointer group hover:-translate-y-1 transition-transform border border-white/20">
      
      {/* Background container for the blur/glassmorphism effect inside the card */}
      <div className="absolute inset-0 bg-white/70 backdrop-blur-md z-0" />

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex items-center px-8 text-black/90">
        
        {/* Left: Origin Time */}
        <div className="text-left w-24">
           <h3 className="text-3xl font-black">{train.departure_time.slice(0, 5)}</h3>
           <p className="font-semibold text-gray-800">{train.source}</p>
        </div>

        {/* Train Icon Centered */}
        <div className="flex-shrink-0 px-6">
           <svg className="w-8 h-8 opacity-80" fill="currentColor" viewBox="0 0 24 24">
             <path d="M12 2c-4.42 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2.23l2-2H14l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-3.58-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-7H6V6h5v4zm2 0V6h5v4h-5zm3.5 7c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
           </svg>
        </div>

        {/* Right: Destination Time */}
        <div className="text-left w-24">
           <h3 className="text-3xl font-black">{train.arrival_time.slice(0, 5)}</h3>
           <p className="font-semibold text-gray-800">{train.destination}</p>
        </div>

        {/* Separation details */}
        <div className="ml-8 flex-1 flex flex-col justify-center">
            <p className="text-[11px] font-bold text-gray-700 tracking-wide mb-1">
              first class - {durationStr} travel
            </p>
            <p className="text-[10px] font-black text-[#cca85e] hover:underline flex items-center gap-1 cursor-pointer">
               Details <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </p>
            <div className="mt-4 flex items-end gap-2">
                <span className="text-xs font-black tracking-widest text-black mb-[2px]">price</span>
                <span className="text-xl font-bold text-[#cca85e]">{train.fare_per_seat.toLocaleString('en-IN')} VND</span>
            </div>
        </div>
      </div>

      {/* Right Action Bar */}
      <button 
        onClick={() => onBook(train)}
        disabled={train.available_seats === 0}
        className="relative z-10 w-24 bg-[#cca85e] hover:bg-[#d5b367] flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed group-hover:bg-[#d8bc72]"
      >
        <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-[#cca85e] group-hover:scale-110 transition-transform">
           <svg className="w-5 h-5 ml-[2px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
             <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
           </svg>
        </div>
      </button>

      {/* Small top-left identifier for train number */}
      <div className="absolute top-4 left-6 z-20 text-[10px] font-bold text-gray-400">
        {train.train_number}
      </div>
    </div>
  )
}
