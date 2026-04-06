'use client'
import { useState, useEffect } from 'react'

interface Props {
  onSearch: (source: string, destination: string, date: string) => void
  loading: boolean
}

export default function SearchBar({ onSearch, loading }: Props) {
  const [source, setSource] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')

  useEffect(() => {
    // We only want to run this once on the client
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const src = params.get('source')
      const dst = params.get('destination')
      const dt  = params.get('date')
      
      if (src) setSource(src)
      if (dst) setDestination(dst)
      if (dt)  setDate(dt)
      
      // Auto-trigger if fully populated
      if (src && dst && dt) {
        onSearch(src, dst, dt)
      }
    }
  }, []) // Empty dependency array means this runs once on mount

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!source || !destination || !date) return
    onSearch(source, destination, date)
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-5xl mx-auto flex flex-col md:flex-row gap-4 items-end relative z-10">
      
      {/* Container simulating the tan gold background pattern for inputs */}
      <div className="flex-1 w-full">
        <label className="text-sm font-bold text-white mb-2 block">Source</label>
        <div className="relative">
          <input
            type="text"
            placeholder="Origin Station"
            value={source}
            onChange={e => setSource(e.target.value)}
            className="w-full h-12 bg-[#d7b66f] text-black font-semibold placeholder-[#a38038] px-4 rounded-lg outline-none focus:ring-2 focus:ring-white transition-all shadow-md"
            required
          />
          <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a38038]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      <div className="flex-1 w-full">
        <label className="text-sm font-bold text-white mb-2 block">Destination</label>
        <div className="relative">
          <input
            type="text"
            placeholder="Destination Station"
            value={destination}
            onChange={e => setDestination(e.target.value)}
            className="w-full h-12 bg-[#d7b66f] text-black font-semibold placeholder-[#a38038] px-4 rounded-lg outline-none focus:ring-2 focus:ring-white transition-all shadow-md"
            required
          />
          <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a38038]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      <div className="flex-1 w-full">
        <label className="text-sm font-bold text-white mb-2 block">Date</label>
        <div className="relative">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            className="w-full h-12 bg-[#d7b66f] text-black font-semibold placeholder-[#a38038] px-4 rounded-lg outline-none focus:ring-2 focus:ring-white transition-all shadow-md"
            required
          />
          <svg className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a38038] pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full md:w-[150px] shrink-0 h-12 bg-[#d7b66f] text-[#6b490a] font-bold text-base rounded-lg hover:bg-[#c6a45b] active:bg-[#b0904d] disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-md mt-4 md:mt-0"
      >
        {loading ? '...' : 'Search'}
      </button>
    </form>
  )
}
