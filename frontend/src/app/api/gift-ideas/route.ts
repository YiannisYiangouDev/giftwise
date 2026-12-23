import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'AI suggestions are not available right now.' }, { status: 503 })
    }

    const { relationship, notes, budgetMin, budgetMax, birthday } = await request.json()

    // Compute age if birthday is provided
    let ageText = ''
    if (birthday) {
      const birthDate = new Date(birthday)
      const today = new Date()
      let age = today.getFullYear() - birthDate.getFullYear()
      const m = today.getMonth() - birthDate.getMonth()
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--
      }
      ageText = `aged ${age} years old`
    }

    const budgetText = (budgetMin || budgetMax)
      ? `within a price budget of €${budgetMin || 0} to €${budgetMax || 'unlimited'}`
      : 'with no strict budget'

    const prompt = `You are a professional gift-giving consultant. Generate 5 unique, highly relevant gift ideas for a recipient who is my ${relationship || 'friend/family'} ${ageText}, ${budgetText}.
Custom notes about the recipient's interests/profile: "${notes || 'None provided'}".

Return the ideas strictly as a JSON array of objects, with no markdown wrappers or formatting blocks, matching this structure:
[
  {
    "title": "Gift item name",
    "description": "Short explanation of why this is a good fit",
    "estimated_price": 50,
    "category": "Technology"
  }
]`

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Gemini API call failed: ${err}` }, { status: res.status })
    }

    const data = await res.json()
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]'
    
    // Parse response content to ensure it is valid JSON
    let suggestions = []
    try {
      suggestions = JSON.parse(content)
    } catch {
      // Fallback clean regex in case of wrappers
      const clean = content.replace(/```json/g, '').replace(/```/g, '').trim()
      suggestions = JSON.parse(clean)
    }

    return NextResponse.json({ suggestions })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
