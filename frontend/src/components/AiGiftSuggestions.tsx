'use client'
import { useState } from 'react'
import { Sparkles, Loader2, ArrowRight, ExternalLink } from 'lucide-react'

interface Suggestion {
  title: string
  description: string
  estimated_price: number
  category: string
}

interface Props {
  relationship: string | null
  notes: string | null
  budgetMin: number
  budgetMax: number
  birthday: string | null
}

export default function AiGiftSuggestions({ relationship, notes, budgetMin, budgetMax, birthday }: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function generateIdeas() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/gift-ideas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ relationship, notes, budgetMin, budgetMax, birthday }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to generate ideas')
      }

      const data = await res.json()
      setSuggestions(data.suggestions || [])
    } catch (err: any) {
      setError(err.message || 'An error occurred while generating suggestions.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100/60 dark:border-gray-800/40 pb-3">
        <h2 className="font-semibold flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
          <Sparkles size={16} className="text-brand-500 animate-pulse" />
          AI Gift Suggestions
        </h2>
        <button
          onClick={generateIdeas}
          disabled={loading}
          className="btn-primary !py-1.5 !px-3 !text-[11px] flex items-center gap-1.5"
        >
          {loading ? (
            <>
              <Loader2 size={12} className="animate-spin" />
              Thinking...
            </>
          ) : (
            <>
              Generate Suggestions
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl text-xs">
          ⚠️ {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-10 space-y-2 text-gray-400">
          <Loader2 className="animate-spin text-brand-500" size={24} />
          <p className="text-xs">Consulting AI gift planner...</p>
        </div>
      )}

      {!loading && suggestions.length > 0 && (
        <div className="space-y-3 stagger-children">
          {suggestions.map((s, idx) => (
            <div
              key={idx}
              className="p-3 bg-gray-50/50 dark:bg-gray-800/10 border border-gray-100 dark:border-gray-800/40 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800/20 transition-all duration-200"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-gray-800 dark:text-gray-200">{s.title}</span>
                  <span className="text-[9px] bg-brand-50 dark:bg-brand-950/30 text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-full font-medium">
                    €{s.estimated_price}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{s.description}</p>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider block pt-0.5">{s.category}</span>
              </div>
              <a
                href={`https://www.skroutz.cy/search?keyphrase=${encodeURIComponent(s.title)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-brand-500 hover:text-brand-600 font-semibold flex-shrink-0 transition-colors"
              >
                Find on Skroutz <ExternalLink size={12} />
              </a>
            </div>
          ))}
        </div>
      )}

      {!loading && suggestions.length === 0 && !error && (
        <div className="text-center py-6 text-xs text-gray-400">
          Need inspiration? Click generate to get customized AI ideas.
        </div>
      )}
    </div>
  )
}
