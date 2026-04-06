'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Footer() {
  const pathname = usePathname()
  if (pathname.includes('/book')) return null

  return (
    <footer className="bg-black text-white py-16 px-8 relative z-10 w-full mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-12 justify-between">
        
        {/* Left branding */}
        <div className="md:max-w-xs">
          <h2 className="text-2xl font-bold uppercase tracking-widest leading-snug mb-4">
            We are very happy<br/>that you choose us
          </h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            Thank you for trusting us for choosing trips, exploring, traveling with relatives and friends or for your own experiences.
          </p>
        </div>

        {/* Links sections */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-12">
          {/* Home */}
          <div>
            <h3 className="text-[#eebb69] text-xl font-bold mb-4 lowercase">home</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li><Link href="/about" className="hover:text-white transition-colors">about us</Link></li>
              <li><Link href="/dashboard/passenger" className="hover:text-white transition-colors">booking</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-[#eebb69] text-xl font-bold mb-4 lowercase">contact us</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li>0703169545</li>
              <li>contact@vanlang.tour</li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className="text-[#eebb69] text-xl font-bold mb-4 lowercase">follow us</h3>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[8px]">f</span>
                facebook
              </li>
              <li className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center text-[8px]">i</span>
                Instagram
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto mt-16 pt-6 border-t border-gray-800 text-[10px] text-gray-600">
        © VanLangTour 2023
      </div>
    </footer>
  )
}
