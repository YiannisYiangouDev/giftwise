'use client'
import { Check, ShoppingBag } from 'lucide-react'
import { clsx } from 'clsx'
import { useLanguage } from '@/context/LanguageContext'
import type { PublicItem } from '@/lib/christmas26'

/** What one person pays: the price split equally between the claimer and everyone who joined. */
export function shareOf(it: PublicItem): number | null {
  return it.price_eur == null ? null : Number(it.price_eur) / (1 + (it.sharers?.length ?? 0))
}

/** Private shopping list: gifts the viewer claimed or joined. */
export function ChristmasBuyingList({ items, meId, onBought }: { items: PublicItem[]; meId: string; onBought: (id: string, undo: boolean) => void }) {
  const { t } = useLanguage()
  const mine = items
    .filter(it => it.claimed_by === meId || it.joined)
    .sort((a, b) => Number(!!a.purchased) - Number(!!b.purchased))
  if (mine.length === 0) return null

  const sum = (list: PublicItem[]) => list.reduce((n, it) => n + (shareOf(it) ?? 0), 0)
  const left = mine.filter(it => !it.purchased)
  const unpriced = mine.filter(it => it.price_eur == null).length

  return (
    <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
          <ShoppingBag size={15} className="text-brand-500" /> {t('xmas_buying_title')}
        </h2>
        <p className="text-xs text-gray-400 mt-1">{t('xmas_buying_private')}</p>
      </div>
      <ul className="divide-y divide-gray-50 dark:divide-gray-800/60">
        {mine.map(it => {
          const share = shareOf(it)
          const claimer = it.claimed_by === meId
          return (
            <li key={it.id} className="flex items-center gap-3 py-2">
              {claimer ? (
                <button type="button" onClick={() => onBought(it.id, !!it.purchased)} aria-pressed={!!it.purchased}
                  aria-label={`${it.product_name}: ${it.purchased ? t('xmas_undo_bought') : t('xmas_mark_bought')}`}
                  className="p-2 -m-2 flex-shrink-0">
                  <span className={clsx('w-6 h-6 rounded-md border flex items-center justify-center',
                    it.purchased ? 'bg-green-600 border-green-600 text-white' : 'border-gray-300 dark:border-gray-600')}>
                    {it.purchased && <Check size={14} />}
                  </span>
                </button>
              ) : (
                <span className="w-6 h-6 flex items-center justify-center text-green-600 flex-shrink-0">{it.purchased && <Check size={14} />}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className={clsx('text-sm break-words', it.purchased ? 'text-gray-400 line-through' : 'text-gray-800 dark:text-gray-100')}>{it.product_name}</p>
                <p className="text-xs text-gray-400 break-words">
                  {t('xmas_for')} {it.owner_name}
                  {!claimer && ` · ${t('xmas_claimed_by')} ${it.claimed_by_name}`}
                  {claimer && !!it.sharers?.length && ` · ${t('xmas_with')} ${it.sharers.join(', ')}`}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">{share == null ? '–' : `€${share.toFixed(2)}`}</p>
                {share != null && !!it.sharers?.length && <p className="text-[11px] text-gray-400">{t('xmas_of')} €{Number(it.price_eur).toFixed(2)}</p>}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm border-t border-gray-100 dark:border-gray-800 pt-3">
        <span className="text-gray-500">{t('xmas_total')}: <b className="text-gray-800 dark:text-gray-100">€{sum(mine).toFixed(2)}</b></span>
        <span className="text-gray-500">{t('xmas_left_to_buy')}: <b className="text-gray-800 dark:text-gray-100">{left.length} · €{sum(left).toFixed(2)}</b></span>
        {unpriced > 0 && <span className="w-full text-xs text-gray-400">{t('xmas_unpriced')}: {unpriced}</span>}
      </div>
    </section>
  )
}
