'use client'

import { useState, useEffect } from 'react'
import { Train as TrainIcon, Plus, Loader2, MapPin, Clock, Edit2, Trash2 } from 'lucide-react'

type Train = {
  id: string
  train_number: string
  name: string
  source: string
  destination: string
  departure_time: string
  arrival_time: string
  total_seats: number
  available_seats: number
  fare_per_seat: number
}

export default function AdminDashboardPage() {
  const [trains, setTrains] = useState<Train[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Single form for creating train
  const [formData, setFormData] = useState({
    train_number: '',
    name: '',
    source: '',
    destination: '',
    departure_time: '',
    arrival_time: '',
    total_seats: '',
    fare_per_seat: ''
  })

  async function fetchTrains() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/trains')
      const data = await res.json()
      if (data.trains) {
        setTrains(data.trains)
      }
    } catch (e) {
      console.error("Fetch Error:", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTrains()
  }, [])

  async function handleAddTrain(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const payload = {
        ...formData,
        total_seats: parseInt(formData.total_seats),
        available_seats: parseInt(formData.total_seats),
        fare_per_seat: parseFloat(formData.fare_per_seat),
      }
      const res = await fetch('/api/admin/trains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        alert('Train successfully created!')
        setFormData({ train_number: '', name: '', source: '', destination: '', departure_time: '', arrival_time: '', total_seats: '', fare_per_seat: '' })
        fetchTrains() // Refresh registry
      } else {
        const err = await res.json()
        alert('Failed: ' + err.error)
      }
    } catch (e) {
      alert('Error creating train')
    }
    setIsSubmitting(false)
  }

  return (
    <div className="min-h-screen bg-[#111] text-white pt-24 pb-12 font-sans">
      <div className="max-w-6xl mx-auto px-6">
        
        <header className="flex items-center justify-between mb-12">
           <div>
             <h1 className="text-3xl font-black tracking-tight text-[#ccaa66]">Train Management</h1>
             <p className="text-gray-500 font-medium">Configure schedules and inventory for VLT Express</p>
           </div>
           <div className="flex items-center gap-3">
             <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
             <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Live DB Connected</span>
           </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Form Side */}
          <div className="lg:col-span-1">
            <div className="bg-[#1a1a1a] rounded-3xl p-8 border border-gray-800 shadow-2xl sticky top-28">
              <h2 className="text-xl font-bold mb-8 flex items-center gap-3">
                <Plus className="w-5 h-5 text-[#ccaa66]" />
                Add New Train
              </h2>
              
              <form onSubmit={handleAddTrain} className="space-y-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2 block">Identity</label>
                  <div className="flex gap-4">
                    <input required type="text" placeholder="No." value={formData.train_number} onChange={e => setFormData({...formData, train_number: e.target.value})} className="w-1/3 bg-[#111] border border-gray-800 rounded-xl px-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all" />
                    <input required type="text" placeholder="Train Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="flex-1 bg-[#111] border border-gray-800 rounded-xl px-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2 block">Journey Details</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                       <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                       <input required type="text" placeholder="From" value={formData.source} onChange={e => setFormData({...formData, source: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                    </div>
                    <div className="relative">
                       <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                       <input required type="text" placeholder="To" value={formData.destination} onChange={e => setFormData({...formData, destination: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2 block">Timings</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                       <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                       <input required type="time" value={formData.departure_time} onChange={e => setFormData({...formData, departure_time: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                    </div>
                    <div className="relative">
                       <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
                       <input required type="time" value={formData.arrival_time} onChange={e => setFormData({...formData, arrival_time: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl pl-10 pr-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2 block">Total Seats</label>
                    <input required type="number" value={formData.total_seats} onChange={e => setFormData({...formData, total_seats: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl px-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2 block">Fare (INR)</label>
                    <input required type="number" value={formData.fare_per_seat} onChange={e => setFormData({...formData, fare_per_seat: e.target.value})} className="w-full bg-[#111] border border-gray-800 rounded-xl px-4 py-3 text-sm focus:border-[#ccaa66] outline-none transition-all font-medium" />
                  </div>
                </div>

                <button 
                  disabled={isSubmitting} 
                  type="submit" 
                  className="w-full bg-[#ccaa66] text-black font-black uppercase py-4 rounded-xl hover:bg-[#b89555] disabled:opacity-50 transition-all shadow-xl shadow-[#ccaa66]/10 mt-4 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Register Train'}
                </button>
              </form>
            </div>
          </div>

          {/* Registry Side */}
          <div className="lg:col-span-2">
            <div className="bg-[#1a1a1a] rounded-3xl border border-gray-800 overflow-hidden shadow-2xl">
              <div className="p-8 border-b border-gray-800 flex justify-between items-center">
                 <h2 className="text-xl font-bold">Train Registry</h2>
                 <span className="text-xs bg-[#ccaa66]/10 text-[#ccaa66] px-3 py-1 rounded-full font-bold uppercase tracking-widest">
                   {trains.length} Active Routes
                 </span>
              </div>

              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center text-gray-500 gap-4">
                   <Loader2 className="w-10 h-10 animate-spin text-[#ccaa66]" />
                   <p className="font-medium animate-pulse">Fetching global registry...</p>
                </div>
              ) : trains.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-gray-500 gap-4">
                   <TrainIcon className="w-12 h-12 opacity-20" />
                   <p className="font-bold">No trains registered yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                   <table className="w-full">
                      <thead>
                         <tr className="bg-black/40 text-[10px] font-black uppercase tracking-widest text-gray-500">
                            <th className="px-8 py-4 text-left">Train</th>
                            <th className="px-8 py-4 text-left">Route</th>
                            <th className="px-8 py-4 text-left">Capacity</th>
                            <th className="px-8 py-4 text-left">Fare</th>
                            <th className="px-8 py-4 text-center">Actions</th>
                         </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                         {trains.map((train) => (
                           <tr key={train.id} className="hover:bg-white/[0.02] transition-colors group">
                              <td className="px-8 py-6">
                                 <div className="flex flex-col">
                                    <span className="font-black text-white group-hover:text-[#ccaa66] transition-colors">{train.name}</span>
                                    <span className="text-xs font-mono text-gray-500 uppercase">#{train.train_number}</span>
                                 </div>
                              </td>
                              <td className="px-8 py-6 text-sm">
                                 <div className="flex items-center gap-3">
                                    <span className="font-bold">{train.source}</span>
                                    <div className="w-4 h-px bg-gray-700" />
                                    <span className="font-bold">{train.destination}</span>
                                 </div>
                                 <div className="text-xs text-gray-500 mt-1">
                                    {train.departure_time} - {train.arrival_time}
                                 </div>
                              </td>
                              <td className="px-8 py-6">
                                 <div className="flex items-center gap-2">
                                    <div className="h-1.5 w-16 bg-gray-800 rounded-full overflow-hidden">
                                       <div 
                                         className="h-full bg-blue-500" 
                                         style={{ width: `${(train.available_seats / train.total_seats) * 100}%` }} 
                                       />
                                    </div>
                                    <span className="text-xs font-bold font-mono">{train.available_seats}/{train.total_seats}</span>
                                 </div>
                              </td>
                              <td className="px-8 py-6 text-sm font-black text-[#ccaa66]">
                                 ₹{train.fare_per_seat}
                              </td>
                              <td className="px-8 py-6">
                                 <div className="flex items-center justify-center gap-4">
                                    <button className="p-2 hover:bg-white/5 rounded-lg text-gray-400 hover:text-white transition-all"><Edit2 className="w-4 h-4" /></button>
                                    <button className="p-2 hover:bg-red-500/10 rounded-lg text-gray-600 hover:text-red-500 transition-all"><Trash2 className="w-4 h-4" /></button>
                                 </div>
                              </td>
                           </tr>
                         ))}
                      </tbody>
                   </table>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
