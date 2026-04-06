import jsPDF from 'jspdf'

type TicketData = {
  pnr: string
  passengerName: string
  trainName: string
  trainNumber: string
  source: string
  destination: string
  journeyDate: string
  departureTime: string
  arrivalTime: string
  seatNumber: string
  fare: number
  paymentId?: string
}

export function generateTicketPDF(ticket: TicketData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' })

  const W = 148 // A5 width in mm

  // Background
  doc.setFillColor(17, 17, 17)
  doc.rect(0, 0, W, 210, 'F')

  // Header band
  doc.setFillColor(30, 30, 30)
  doc.rect(0, 0, W, 28, 'F')

  // Header text
  doc.setTextColor(204, 170, 102)
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.text('VAN LANG TOUR', W / 2, 12, { align: 'center' })
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(136, 136, 136)
  doc.text('RAILWAY RESERVATION SYSTEM', W / 2, 18, { align: 'center' })

  // Gold divider
  doc.setDrawColor(204, 170, 102)
  doc.setLineWidth(0.5)
  doc.line(10, 28, W - 10, 28)

  // E-TICKET label
  doc.setTextColor(204, 170, 102)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('E-TICKET', W / 2, 36, { align: 'center' })

  // PNR box
  doc.setFillColor(26, 26, 26)
  doc.roundedRect(10, 40, W - 20, 16, 3, 3, 'F')
  doc.setTextColor(136, 136, 136)
  doc.setFontSize(7)
  doc.text('PNR NUMBER', W / 2, 46, { align: 'center' })
  doc.setTextColor(204, 170, 102)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.setCharSpace(3)
  doc.text(ticket.pnr, W / 2, 53, { align: 'center' })
  doc.setCharSpace(0)

  // Route section
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(136, 136, 136)
  doc.setFontSize(7)
  doc.text('FROM', 18, 65)
  doc.text('TO', W - 18, 65, { align: 'right' })

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(ticket.source.toUpperCase(), 18, 73)
  doc.text(ticket.destination.toUpperCase(), W - 18, 73, { align: 'right' })

  // Dashed route line
  doc.setDrawColor(60, 60, 60)
  doc.setLineWidth(0.3)
  doc.setLineDashPattern([1, 1.5], 0)
  doc.line(40, 70, W - 40, 70)
  doc.setLineDashPattern([], 0)

  // Times
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(136, 136, 136)
  doc.setFontSize(7)
  doc.text('DEPARTURE', 18, 80)
  doc.text('ARRIVAL', W - 18, 80, { align: 'right' })
  doc.setTextColor(204, 170, 102)
  doc.setFontSize(11)
  doc.text(ticket.departureTime, 18, 87)
  doc.text(ticket.arrivalTime, W - 18, 87, { align: 'right' })

  // Divider with scissors icon simulation
  doc.setDrawColor(40, 40, 40)
  doc.setLineWidth(0.3)
  doc.setLineDashPattern([2, 2], 0)
  doc.line(10, 95, W - 10, 95)
  doc.setLineDashPattern([], 0)

  // Passenger details grid
  const details = [
    { label: 'PASSENGER',    value: ticket.passengerName },
    { label: 'TRAIN',        value: `${ticket.trainName} (#${ticket.trainNumber})` },
    { label: 'DATE',         value: ticket.journeyDate },
    { label: 'SEAT',         value: ticket.seatNumber || 'General' },
    { label: 'FARE',         value: `INR ${ticket.fare.toLocaleString('en-IN')}` },
    { label: 'PAYMENT REF',  value: ticket.paymentId ?? 'VLT-' + ticket.pnr },
  ]

  let y = 103
  details.forEach(({ label, value }) => {
    doc.setTextColor(102, 102, 102)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.text(label, 18, y)

    doc.setTextColor(220, 220, 220)
    doc.setFontSize(9)
    doc.text(value, 18, y + 5)
    y += 14
  })

  // Bottom barcode simulation
  doc.setFillColor(26, 26, 26)
  doc.roundedRect(10, 178, W - 20, 22, 3, 3, 'F')

  // Barcode bars
  const barWidths = [1,2,1,1,3,1,2,1,1,2,3,1,1,2,1,1,3,2,1,1,2,1,3,1,1,2,1]
  let bx = 20
  barWidths.forEach((w, i) => {
    doc.setFillColor(i % 2 === 0 ? 204 : 26, i % 2 === 0 ? 170 : 26, i % 2 === 0 ? 102 : 26)
    doc.rect(bx, 182, w * 0.8, 12, 'F')
    bx += w * 0.8 + 0.6
  })

  doc.setTextColor(102, 102, 102)
  doc.setFontSize(6)
  doc.text(ticket.pnr, W / 2, 198, { align: 'center' })

  // Footer
  doc.setTextColor(60, 60, 60)
  doc.setFontSize(6)
  doc.text('This is a computer-generated ticket. Valid only with a government-issued photo ID.', W / 2, 206, { align: 'center' })

  doc.save(`VLT-Ticket-${ticket.pnr}.pdf`)
}
