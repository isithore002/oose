import Link from 'next/link'
import { Train, Shield, Clock, Star } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#111] text-white pt-24 font-sans">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-6 py-20 lg:py-32 flex flex-col items-center text-center">
        <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">
          Redefining <span className="text-[#e59d9c]">Railway Travel</span>
        </h1>
        <p className="max-w-2xl text-lg md:text-xl text-gray-400 leading-relaxed mb-10">
          Van Lang Tour (VLT) is a premium booking ecosystem designed to seamlessly connect passengers to high-speed rail networks. We combine luxury aesthetics with lightning-fast secure architecture across major transit arteries.
        </p>
        <Link 
          href="/dashboard/passenger"
          className="bg-[#ccaa66] text-black font-bold uppercase tracking-widest text-sm px-10 py-4 rounded-full hover:bg-[#b89555] transition-all hover:scale-105 active:scale-95 shadow-xl shadow-[#ccaa66]/20"
        >
          Book a Journey
        </Link>
      </div>

      {/* Feature Grid */}
      <div className="bg-[#1a1a1a] border-y border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#ccaa66]/10 flex items-center justify-center mb-6">
                <Train className="w-8 h-8 text-[#ccaa66]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Extensive Routes</h3>
              <p className="text-gray-500 text-sm">Covering thousands of miles across the country with precision scheduling.</p>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#e59d9c]/10 flex items-center justify-center mb-6">
                <Shield className="w-8 h-8 text-[#e59d9c]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Secure Gateways</h3>
              <p className="text-gray-500 text-sm">Military-grade transaction encryption integrated with native UPI protocols.</p>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#ccaa66]/10 flex items-center justify-center mb-6">
                <Clock className="w-8 h-8 text-[#ccaa66]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Real-time DB Sync</h3>
              <p className="text-gray-500 text-sm">Instantaneous seat availability tracking backed by robust microservices.</p>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#e59d9c]/10 flex items-center justify-center mb-6">
                <Star className="w-8 h-8 text-[#e59d9c]" />
              </div>
              <h3 className="text-xl font-bold mb-3">Premium UX</h3>
              <p className="text-gray-500 text-sm">Designed flawlessly by Antigravity, focusing entirely on passenger comfort.</p>
            </div>

          </div>
        </div>
      </div>

      {/* Footer Banner */}
      <div className="relative py-24 overflow-hidden">
        <div className="absolute inset-0 bg-[#e59d9c]/5" />
        <div className="max-w-4xl mx-auto px-6 relative z-10 text-center flex flex-col items-center">
           <div className="w-16 h-16 rounded-xl bg-[#111] border border-gray-800 flex items-center justify-center mb-8 shadow-2xl">
              <span className="font-black text-[#e59d9c] text-xl">VLT</span>
           </div>
           <h2 className="text-3xl font-bold mb-4">Ready to depart?</h2>
           <p className="text-gray-500 mb-8 max-w-lg">Join thousands of verified passengers exploring the beauty of modern high-speed transit with Van Lang Tour.</p>
           <Link href="/register" className="text-[#ccaa66] font-bold uppercase tracking-widest text-xs border-b-2 border-[#ccaa66] pb-1 hover:text-white hover:border-white transition-all">
             Create an Account Now
           </Link>
        </div>
      </div>
    </div>
  )
}
