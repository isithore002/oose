'use client'
import { useEffect } from 'react'

interface Props {
  amount: number       // in INR
  bookingId: string
  passengerName: string
  email?: string
  onSuccess: (paymentId: string) => void
  onFailure: (error: string) => void
}

declare global {
  interface Window { Razorpay: any }
}

export default function RazorpayButton({ amount, bookingId, passengerName, email, onSuccess, onFailure }: Props) {

  useEffect(() => {
    // Load Razorpay checkout script
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    document.body.appendChild(script)
    return () => { document.body.removeChild(script) }
  }, [])

  async function handlePayment() {
    // Step 1: Create order on our server
    const res = await fetch('/api/payment/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, bookingId }),
    })
    const orderData = await res.json()
    if (!res.ok || !orderData.orderId) {
      onFailure(orderData.error || 'Unable to create payment order')
      return
    }

    if (!window.Razorpay) {
      onFailure('Razorpay SDK failed to load. Please refresh and try again.')
      return
    }

    // Step 2: Open Razorpay checkout modal
    const options = {
      key:      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount:   Math.round(amount * 100),
      currency: 'INR',
      name:     'Van Lang Tour',
      description: 'Train ticket booking',
      order_id: orderData.orderId,
      prefill: { name: passengerName, email },
      theme: { color: '#ccaa66' },
      handler: async (response: any) => {
        // Step 3: Verify payment on our server
        const verify = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_order_id:   response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature:  response.razorpay_signature,
            bookingId,
          }),
        })
        const result = await verify.json()
        if (result.success) onSuccess(response.razorpay_payment_id)
        else onFailure(result.error || 'Payment verification failed')
      },
      modal: {
        ondismiss: () => onFailure('Payment cancelled'),
      },
    }

    const rzp = new window.Razorpay(options)
    rzp.open()
  }

  return (
    <button
      onClick={handlePayment}
      className="w-full p-3.5 bg-[#ccaa66] text-[#111] border-none rounded-xl text-[15px] font-medium cursor-pointer hover:bg-[#b89555] transition-colors"
    >
      Pay ₹{amount.toLocaleString('en-IN')} with Razorpay
    </button>
  )
}
