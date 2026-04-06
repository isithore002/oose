import Link from 'next/link'

export default function UnauthorizedPage() {
  return (
    <div className="flex flex-col min-h-[80vh] items-center justify-center bg-[#111] text-center p-4">
      <p className="text-[64px] leading-none mb-4 drop-shadow-lg shadow-black">🚫</p>
      <h1 className="text-3xl font-black text-[#eebb69] mb-4 uppercase tracking-wider drop-shadow-md">
        Access denied
      </h1>
      <p className="text-gray-400 mb-8 max-w-sm text-sm">
        You don't have permission to view this page with your current role.
      </p>
      <Link href="/">
        <button className="bg-[#ccaa66] text-black font-bold uppercase text-sm px-8 py-3 rounded-xl hover:bg-[#b89555] transition-transform hover:scale-105 active:scale-95 shadow-lg">
          Back to Safety
        </button>
      </Link>
    </div>
  )
}
