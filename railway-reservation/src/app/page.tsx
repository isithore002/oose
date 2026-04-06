import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#111]">
      {/* Hero Section */}
      <div 
        className="w-full flex-1 flex flex-col justify-center items-center text-center p-4 relative overflow-hidden"
        style={{
          // Use a train/railway scenic image as background
          backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.8) 100%), url("https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&q=80")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          minHeight: '85vh'
        }}
      >
        <div className="z-10 mt-16 max-w-4xl mx-auto px-4">
          <h1 className="text-3xl md:text-5xl font-black text-white mb-2 tracking-tight drop-shadow-xl">
             Welcome to
          </h1>
          <h2 className="text-5xl md:text-8xl font-black text-[#eebb69] mb-8 tracking-tighter drop-shadow-2xl">
            Van Lang Tour
          </h2>
          <Link href="/dashboard/passenger">
            <button className="bg-[#ccaa66] text-black font-black uppercase text-sm px-8 py-3 rounded-xl hover:bg-[#b89555] transition-transform hover:scale-105 active:scale-95 shadow-2xl">
              View Page
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
