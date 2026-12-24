'use client'
import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Lightbulb, Plus } from 'lucide-react'
import { clsx } from 'clsx'
import { useLanguage } from '@/context/LanguageContext'
import { GIFT_FOR, GIFT_GUIDE, GUIDE_BUDGETS, SHOPS, type GiftFor, type GiftIdea } from '@/lib/gift-guide'

export default function GiftGuidePage() {
  const { t, locale } = useLanguage()
  const [max, setMax] = useState<number | null>(25)
  const [who, setWho] = useState<GiftFor | 'all'>('all')
  const [query, setQuery] = useState('')

  const chip = (on: boolean) => clsx('px-3 py-2.5 text-xs font-semibold rounded-xl border transition',
    on ? 'bg-brand-500 border-brand-500 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300')

  const typed = query.trim()
  const shopLinks = (q: GiftIdea['q']) => SHOPS.flatMap(s => {
    const words = q[s.id]
    return words ? [
      <a key={s.id} href={s.url(words, max)} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-1 px-3 py-2.5 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-brand-600 dark:text-brand-400">
        {s.name} <ExternalLink size={12} aria-hidden />
      </a>,
    ] : []
  })
  const groups = GIFT_GUIDE
    .map(g => ({ ...g, ideas: g.ideas.filter(i => who === 'all' || i.for.includes(who)) }))
    .filter(g => g.ideas.length)

  return (
    <div className="space-y-6 page-enter">
      <div>
        <Link href="/christmas-2026" className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
          <ArrowLeft size={14} /> {t('nav_christmas')}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl sm:text-3xl font-normal tracking-wide text-gray-900 dark:text-white serif-heading">
          <Lightbulb className="text-brand-500 flex-shrink-0" size={24} /> {t('guide_title')}
        </h1>
        <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">{t('guide_subtitle')}</p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t('guide_for')}>
        {(['all', ...GIFT_FOR] as const).map(w => (
          <button key={w} type="button" onClick={() => setWho(w)} aria-pressed={who === w} className={chip(who === w)}>{t(`guide_${w}`)}</button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t('guide_budget')}>
        {[...GUIDE_BUDGETS, null].map(b => (
          <button key={b ?? 'any'} type="button" onClick={() => setMax(b)} aria-pressed={max === b} className={chip(max === b)}>
            {b ? `${t('guide_up_to')} €${b}` : t('guide_any_price')}
          </button>
        ))}
      </div>

      <form onSubmit={e => { e.preventDefault(); if (typed) window.open(SHOPS[0].url(typed, max), '_blank', 'noopener,noreferrer') }} className="space-y-2">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={100} aria-label={t('guide_search')} placeholder={t('guide_search')}
          className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 text-sm focus:ring-1 focus:ring-lux-gold outline-none" />
        {typed && <div className="flex flex-wrap gap-2">{shopLinks(Object.fromEntries(SHOPS.map(s => [s.id, typed])))}</div>}
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
        {groups.map(g => (
          <section key={g.id} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">{g.emoji} {g[locale]}</h2>
            <ul className="divide-y divide-gray-50 dark:divide-gray-800/60">
              {g.ideas.map(i => (
                <li key={i.en} className="py-2.5">
                  <p className="text-sm text-gray-800 dark:text-gray-100">{i[locale]}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {shopLinks(i.q)}
                    <Link href={`/christmas-2026?wish=${encodeURIComponent(i[locale])}`}
                      className="inline-flex items-center gap-1 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                      <Plus size={12} /> {t('guide_add')}
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="text-xs text-gray-400">{t('guide_note')}</p>
    </div>
  )
}
