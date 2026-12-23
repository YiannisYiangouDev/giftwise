import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { jsPDF } from 'jspdf'

export async function POST(request: Request) {
  try {
    const session = await createServerSupabase()
    const { data: { user } } = await session.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { wishlistId, email } = await request.json()

    if (!wishlistId || !email) {
      return NextResponse.json({ error: 'Missing wishlistId or email' }, { status: 400 })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const resendKey = process.env.RESEND_API_KEY

    if (!url || !serviceKey || !resendKey) {
      return NextResponse.json({ error: 'Server configuration missing' }, { status: 500 })
    }

    // Only for a wishlist this person can open themselves
    const { data: visible } = await session.from('wishlists').select('id').eq('id', wishlistId).maybeSingle()
    if (!visible) return NextResponse.json({ error: 'Wishlist not found' }, { status: 404 })

    const supabase = createClient(url, serviceKey)

    // Fetch wishlist and recipient info
    const { data: wishlist, error: wlError } = await supabase
      .from('wishlists')
      .select('*, recipients(name, relationship, birthday, notes, budget_min, budget_max)')
      .eq('id', wishlistId)
      .single()

    if (wlError || !wishlist) {
      return NextResponse.json({ error: 'Wishlist not found' }, { status: 404 })
    }

    // Fetch wishlist items
    const { data: items, error: itemsError } = await supabase
      .from('wishlist_items')
      .select('*')
      .eq('wishlist_id', wishlistId)
      .order('created_at', { ascending: false })

    if (itemsError || !items) {
      return NextResponse.json({ error: 'Wishlist items not found' }, { status: 404 })
    }

    // Generate PDF using jsPDF
    const doc = new jsPDF()

    // Title Block
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(22)
    doc.setTextColor(197, 168, 128) // #c5a880 (luxurious gold)
    doc.text('GiftWise Wishlist', 20, 25)

    // Metadata
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.setTextColor(80, 80, 80)
    doc.text(`Wishlist Title: ${wishlist.title}`, 20, 38)
    doc.text(`Recipient: ${wishlist.recipients?.name || 'N/A'}`, 20, 44)
    if (wishlist.occasion) {
      doc.text(`Occasion: ${wishlist.occasion}`, 20, 50)
    }
    if (wishlist.event_date) {
      doc.text(`Event Date: ${wishlist.event_date}`, 20, 56)
    }

    // Draw line
    doc.setDrawColor(220, 220, 220)
    doc.line(20, 62, 190, 62)

    // Table Header
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(50, 50, 50)
    doc.text('Product Name', 20, 72)
    doc.text('Target Price', 100, 72)
    doc.text('Current Price', 130, 72)
    doc.text('Status', 160, 72)

    doc.line(20, 75, 190, 75)

    // Render items
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(60, 60, 60)
    let y = 83

    items.forEach((item) => {
      // Check page boundary
      if (y > 275) {
        doc.addPage()
        y = 25
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.setTextColor(50, 50, 50)
        doc.text('Product Name', 20, y)
        doc.text('Target Price', 100, y)
        doc.text('Current Price', 130, y)
        doc.text('Status', 160, y)
        doc.line(20, y + 3, 190, y + 3)
        y += 12
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        doc.setTextColor(60, 60, 60)
      }

      // Truncate name if too long
      const name = item.product_name.length > 42 
        ? item.product_name.substring(0, 39) + '...' 
        : item.product_name

      doc.text(name, 20, y)
      doc.text(item.target_price ? `EUR ${item.target_price}` : '—', 100, y)
      doc.text(item.current_best_price ? `EUR ${item.current_best_price}` : '—', 130, y)
      
      let statusStr = item.status.toUpperCase()
      if (item.is_wrapped) {
        statusStr += ' (WRAPPED)'
      }
      doc.text(statusStr, 160, y)

      if (item.card_message) {
        y += 5
        doc.setFont('helvetica', 'italic')
        doc.setFontSize(8)
        doc.setTextColor(120, 120, 120)
        doc.text(`Card: "${item.card_message.substring(0, 75)}${item.card_message.length > 75 ? '...' : ''}"`, 22, y)
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(9)
        doc.setTextColor(60, 60, 60)
      }

      y += 10
    })

    // Output Base64 string
    const pdfBase64 = doc.output('datauristring').split(',')[1]

    // Send email via Resend
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: 'GiftWise <noreply@shillopelloi.com>',
        to: email,
        subject: `Wishlist PDF: ${wishlist.title}`,
        html: `
          <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 8px;">
            <h2 style="color: #c5a880; font-weight: normal; margin-bottom: 5px;">GiftWise</h2>
            <p style="font-size: 11px; color: #999; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 0; margin-bottom: 20px;">Family Gift Registry</p>
            <p>Hello,</p>
            <p>Please find attached the beautifully generated PDF wishlist for <strong>${wishlist.title}</strong>.</p>
            <p style="margin-top: 30px; font-size: 11px; color: #bbb;">Best regards,<br/>The GiftWise Team</p>
          </div>
        `,
        attachments: [
          {
            filename: `${wishlist.title.replace(/\s+/g, '_')}_wishlist.pdf`,
            content: pdfBase64,
          },
        ],
      }),
    })

    if (!emailRes.ok) {
      const errText = await emailRes.text()
      return NextResponse.json({ error: `Email dispatch failed: ${errText}` }, { status: emailRes.status })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
