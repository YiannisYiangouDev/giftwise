'use client'
import { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { Gift, Plus, ExternalLink, Trash2, Pencil, Check, X, TreePine, Lock, Wand2, ShoppingBag, Smartphone, Users } from 'lucide-react'
import { clsx } from 'clsx'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/components/Toast'
import { SHOW_INSTALL_EVENT } from '@/components/PWAInstallPrompt'
import { ChristmasBuyingList, shareOf } from '@/components/ChristmasBuyingList'
import type { Member, PublicItem } from '@/lib/christmas26'

interface Me { id: string; name: string; mustChange: boolean }

const EMPTY_FORM = { product_name: '', product_url: '', image_url: '', price_eur: '', note: '', priority: 'medium' as 'low' | 'medium' | 'high' }

function isValidLink(v: string): boolean {
  if (!v.trim()) return true
  try { const u = new URL(v.trim()); return u.protocol === 'http:' || u.protocol === 'https:' } catch { return false }
}

const priorityDot: Record<string, string> = {
  low: 'bg-emerald-400', medium: 'bg-amber-400', high: 'bg-rose-400',
}

/** Plain <img>: loaded straight from the shop, so the server never has to resize it. Hidden if it fails. */
function GiftPhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  if (failed === src) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)}
      className="w-14 h-14 rounded-lg object-contain bg-white border border-gray-100 dark:border-gray-800 flex-shrink-0" />
  )
}

export default function Christmas2026Page() {
  const { t } = useLanguage()
  const { toast } = useToast()
  const [me, setMe] = useState<Me | null>(null)
  const [items, setItems] = useState<PublicItem[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [canEditAll, setCanEditAll] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const [onlyFree, setOnlyFree] = useState(false)
  const [messages, setMessages] = useState<{ id: string; user_id: string; author_name: string; body: string; created_at: string }[]>([])
  const [msgDraft, setMsgDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [filling, setFilling] = useState(false)
  const [canInstall, setCanInstall] = useState(false)
  // password-change card state
  const [pw, setPw] = useState('')
  const [pwName, setPwName] = useState('')
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>
      setMe({
        id: user.id,
        name: (typeof meta.full_name === 'string' && meta.full_name) || user.email?.split('@')[0] || '',
        mustChange: user.app_metadata?.must_change_password === true,
      })
      setPwName((typeof meta.full_name === 'string' && meta.full_name) || '')
    })
  }, [])

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true
    setCanInstall(!standalone)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const [itemsRes, msgRes] = await Promise.all([
      fetch('/api/christmas-2026/items', { credentials: 'same-origin' }),
      fetch('/api/christmas-2026/messages', { credentials: 'same-origin' }),
    ])
    if (itemsRes.ok) {
      const d = await itemsRes.json()
      setItems(d.items ?? [])
      setMembers(d.members ?? [])
      setCanEditAll(d.canEditAll === true)
    }
    if (msgRes.ok) setMessages((await msgRes.json()).messages ?? [])
    setLoading(false)
  }, [])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    const text = msgDraft.trim()
    if (!text) return
    const res = await fetch('/api/christmas-2026/messages', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: text }),
    })
    if (res.ok) { setMsgDraft(''); load() }
  }

  async function deleteMessage(m: { id: string; user_id: string; author_name: string; body: string }) {
    if (m.user_id !== me?.id && !window.confirm(`${t('xmas_admin_delete')}\n\n${m.author_name}: ${m.body}`)) return
    const res = await fetch(`/api/christmas-2026/messages/${m.id}`, { method: 'DELETE', credentials: 'same-origin' })
    if (res.ok) load()
  }

  useEffect(() => { if (me && !me.mustChange) load() }, [me, load])

  const groups = useMemo(() => {
    const m = new Map<string, { id: string; name: string; gifts: PublicItem[] }>()
    for (const it of items) {
      // The free-gifts view is about other people's lists; your own says nothing about claims.
      if (onlyFree && (it.user_id === me?.id || it.claimed_by_name)) continue
      const g = m.get(it.user_id) ?? { id: it.user_id, name: it.owner_name, gifts: [] }
      g.gifts.push(it)
      m.set(it.user_id, g)
    }
    const people = Array.from(m.values())
    if (!onlyFree) {
      const empty = members.filter(p => !m.has(p.id)).sort((a, b) => a.name.localeCompare(b.name))
      people.push(...empty.map(p => ({ ...p, gifts: [] })))
    }
    return people.sort((a, b) => Number(b.id === me?.id) - Number(a.id === me?.id))
  }, [items, members, me, onlyFree])

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')
    if (!form.product_name.trim()) { setFormError(t('xmas_bad_name')); return }
    if (!isValidLink(form.product_url)) { setFormError(t('xmas_bad_link')); return }
    setBusy(true)
    const url = editingId ? `/api/christmas-2026/items/${editingId}` : '/api/christmas-2026/items'
    const res = await fetch(url, {
      method: editingId ? 'PATCH' : 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setBusy(false)
    if (res.ok) {
      setForm(EMPTY_FORM)
      setEditingId(null)
      toast(editingId ? t('btn_save') : t('xmas_add_gift'), 'success')
      load()
    } else {
      const d = await res.json().catch(() => ({}))
      setFormError(d.error || 'Error')
    }
  }

  /** Fills only the fields that are still empty. */
  async function fillFromLink() {
    setFormError('')
    if (!form.product_url.trim() || !isValidLink(form.product_url)) { setFormError(t('xmas_bad_link')); return }
    const link = form.product_url.trim()
    setFilling(true)
    try {
      const res = await fetch(`/api/fetch-product?url=${encodeURIComponent(link)}`)
      const d = res.ok ? await res.json() : {}
      const name = typeof d.name === 'string' ? d.name.trim().slice(0, 200) : ''
      const price = typeof d.price === 'number' && d.price > 0 ? String(d.price) : ''
      let image = ''
      try {
        const u = new URL(String(d.image_url || ''), link)
        if (d.image_url && (u.protocol === 'https:' || u.protocol === 'http:')) image = u.toString().replace(/^http:/, 'https:')
      } catch { /* no usable photo */ }
      if (!name && !price && !image) setFormError(t('xmas_fill_failed'))
      setForm(f => f.product_url.trim() !== link ? f : ({
        ...f,
        product_name: f.product_name.trim() ? f.product_name : name,
        price_eur: f.price_eur.trim() ? f.price_eur : price,
        image_url: f.image_url || image,
      }))
    } catch {
      setFormError(t('xmas_fill_failed'))
    } finally {
      setFilling(false)
    }
  }

  async function markBought(id: string, undo: boolean) {
    const res = await fetch(`/api/christmas-2026/items/${id}/purchased`, { method: undo ? 'DELETE' : 'POST', credentials: 'same-origin' })
    if (res.ok || res.status === 403) load()
  }

  function startEdit(it: PublicItem) {
    setEditingId(it.id)
    setForm({
      product_name: it.product_name,
      product_url: it.product_url ?? '',
      image_url: it.image_url ?? '',
      price_eur: it.price_eur != null ? String(it.price_eur) : '',
      note: it.note ?? '',
      priority: it.priority,
    })
    setFormError('')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  /** Set while an admin is changing someone else's gift. */
  const editingFor = items.find(i => i.id === editingId && i.user_id !== me?.id)?.owner_name

  async function removeItem(it: PublicItem) {
    if (it.user_id !== me?.id && !window.confirm(`${t('xmas_admin_delete')}\n\n${it.owner_name}: ${it.product_name}`)) return
    const res = await fetch(`/api/christmas-2026/items/${it.id}`, { method: 'DELETE', credentials: 'same-origin' })
    if (res.ok) {
      if (editingId === it.id) { setEditingId(null); setForm(EMPTY_FORM) }
      load()
    }
  }

  async function claim(id: string, undo: boolean) {
    const res = await fetch(`/api/christmas-2026/items/${id}/claim`, { method: undo ? 'DELETE' : 'POST', credentials: 'same-origin' })
    if (res.status === 409) toast(t('xmas_claimed_by'), 'error')
    if (res.ok || res.status === 409) load()
  }

  async function share(id: string, action: 'share' | 'join', undo: boolean) {
    const res = await fetch(`/api/christmas-2026/items/${id}/${action}`, { method: undo ? 'DELETE' : 'POST', credentials: 'same-origin' })
    if (res.status === 409) toast(t('xmas_share_changed'), 'error')
    if (res.ok || res.status === 409 || res.status === 403) load()
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault()
    setPwError('')
    if (pw.length < 8) { setPwError(t('xmas_new_password')); return }
    setBusy(true)
    const res = await fetch('/api/christmas-2026/password-change', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw, full_name: pwName }),
    })
    setBusy(false)
    if (res.ok) {
      setMe(m => (m ? { ...m, mustChange: false, name: pwName.trim() || m.name } : m))
      load()
    } else {
      const d = await res.json().catch(() => ({}))
      setPwError(d.error || 'Error')
    }
  }

  if (!me) {
    return <div className="flex items-center justify-center py-24 text-gray-400"><TreePine className="animate-pulse" size={28} /></div>
  }

  if (me.mustChange) {
    return (
      <div className="max-w-md mx-auto mt-10 page-enter">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
            <Lock size={18} />
            <h2 className="text-lg serif-heading">{t('xmas_must_change_password')}</h2>
          </div>
          <form onSubmit={changePassword} className="space-y-3">
            <input value={pwName} onChange={e => setPwName(e.target.value)} placeholder={t('xmas_your_name')} required
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 text-sm focus:ring-1 focus:ring-lux-gold outline-none" />
            <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder={t('xmas_new_password')} required minLength={8}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 text-sm focus:ring-1 focus:ring-lux-gold outline-none" />
            {pwError && <p className="text-xs text-red-500">{pwError}</p>}
            <button type="submit" disabled={busy}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-xl text-sm disabled:opacity-40">
              {t('xmas_change_password')}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const inputCls = 'w-full px-3 py-2 border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-gray-950 text-sm focus:ring-1 focus:ring-lux-gold outline-none'

  return (
    <div className="space-y-8 page-enter">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <TreePine className="text-brand-500" size={24} />
          <h1 className="text-2xl sm:text-3xl font-normal tracking-wide text-gray-900 dark:text-white serif-heading">{t('xmas_title')}</h1>
        </div>
        <p className="text-gray-400 dark:text-gray-500 text-sm">{t('xmas_subtitle')}</p>
        {canInstall && (
          <button type="button" onClick={() => window.dispatchEvent(new Event(SHOW_INSTALL_EVENT))}
            className="inline-flex items-center gap-1.5 py-2.5 text-xs font-semibold text-brand-600 dark:text-brand-400">
            <Smartphone size={14} /> {t('install_link')}
          </button>
        )}
      </div>

      {/* Family board */}
      <section className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">{t('xmas_board_title')}</h2>
        {messages.length === 0 && <p className="text-xs text-gray-400">{t('xmas_board_empty')}</p>}
        {messages.length > 0 && (
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {messages.map(m => (
              <li key={m.id} className="flex items-start gap-2 text-sm">
                <span className="w-6 h-6 mt-0.5 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center text-[11px] font-bold flex-shrink-0">
                  {m.author_name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-gray-400">
                    {m.author_name} · {new Date(m.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                  </p>
                  <p className="text-gray-700 dark:text-gray-200 break-words">{m.body}</p>
                </div>
                {(m.user_id === me.id || canEditAll) && (
                  <button onClick={() => deleteMessage(m)} aria-label={t('btn_delete')}
                    className="p-1 text-gray-300 hover:text-rose-500 flex-shrink-0"><Trash2 size={12} /></button>
                )}
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={sendMessage} className="flex gap-2">
          <input value={msgDraft} onChange={e => setMsgDraft(e.target.value)} maxLength={500}
            placeholder={t('xmas_board_placeholder')} className={clsx(inputCls, 'flex-1')} />
          <button type="submit" disabled={!msgDraft.trim()}
            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-xl disabled:opacity-40 flex-shrink-0">
            {t('xmas_board_send')}
          </button>
        </form>
      </section>

      {/* Add / edit form */}
      <form ref={formRef} onSubmit={submitForm} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        {editingFor && <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">{t('xmas_admin_editing')}: {editingFor}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input aria-label={t('xmas_gift_name')} placeholder={t('xmas_gift_name')} value={form.product_name}
            onChange={e => setForm(f => ({ ...f, product_name: e.target.value }))} maxLength={200} required className={inputCls} />
          <input aria-label={t('xmas_link')} placeholder={t('xmas_link')} value={form.product_url}
            onChange={e => setForm(f => ({ ...f, product_url: e.target.value }))} className={inputCls} inputMode="url" />
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={fillFromLink} disabled={filling || !form.product_url.trim()}
              className="inline-flex items-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 disabled:opacity-40">
              <Wand2 size={14} /> {filling ? t('xmas_filling') : t('xmas_fill_from_link')}
            </button>
            {form.image_url && (
              <span className="inline-flex items-center gap-2">
                <GiftPhoto src={form.image_url} />
                <button type="button" onClick={() => setForm(f => ({ ...f, image_url: '' }))} className="text-xs text-gray-500 py-2.5 underline">
                  {t('xmas_remove_photo')}
                </button>
              </span>
            )}
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">€</span>
            <input aria-label={t('xmas_price')} placeholder={t('xmas_price_placeholder')} value={form.price_eur} inputMode="decimal"
              onChange={e => setForm(f => ({ ...f, price_eur: e.target.value }))} className={clsx(inputCls, 'pl-7')} />
          </div>
          <select aria-label={t('xmas_priority')} value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as 'low' }))}
            className={inputCls}>
            <option value="low">{t('xmas_priority_low')}</option>
            <option value="medium">{t('xmas_priority_medium')}</option>
            <option value="high">{t('xmas_priority_high')}</option>
          </select>
        </div>
        <textarea aria-label={t('xmas_note')} placeholder={t('xmas_note')} value={form.note} rows={2} maxLength={500}
          onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className={inputCls} />
        {formError && <p role="alert" className="text-xs text-red-500">{formError}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold rounded-xl disabled:opacity-40">
            {editingId ? <Check size={14} /> : <Plus size={14} />} {editingId ? t('btn_save') : t('xmas_add_gift')}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM) }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl">
              <X size={14} /> {t('btn_cancel')}
            </button>
          )}
        </div>
      </form>

      {!loading && <ChristmasBuyingList items={items} meId={me.id} onBought={markBought} />}

      {/* Groups by person */}
      {!loading && (
        <button type="button" onClick={() => setOnlyFree(v => !v)} aria-pressed={onlyFree}
          className={clsx('inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border transition',
            onlyFree ? 'bg-brand-500 border-brand-500 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300')}>
          <Gift size={14} /> {onlyFree ? t('xmas_show_all') : t('xmas_only_free')}
        </button>
      )}
      {loading ? (
        <div className="flex justify-center py-16 text-gray-400"><TreePine className="animate-pulse" size={26} /></div>
      ) : groups.length === 0 ? (
        <p className="text-center text-gray-400 py-12">{onlyFree ? t('xmas_none_free') : t('xmas_empty')}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {groups.map(({ id: ownerId, name, gifts: arr }) => {
            const owner = name || t('xmas_no_name')
            const isMine = ownerId === me.id
            return (
              <section key={ownerId} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-4 shadow-sm">
                <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center text-[11px] font-bold">
                    {owner.charAt(0).toUpperCase()}
                  </span>
                  {owner}
                  {isMine && <span className="text-[10px] uppercase tracking-wider text-brand-500 font-bold">· {t('xmas_yours')}</span>}
                </h2>
                {arr.length === 0 && <p className="text-xs text-gray-400">{isMine ? t('xmas_empty') : t('xmas_nothing_yet')}</p>}
                <ul className="space-y-3">
                  {arr.map(it => (
                    <li key={it.id} className="border border-gray-50 dark:border-gray-800/60 rounded-xl p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        {it.image_url && <GiftPhoto src={it.image_url} />}
                        <div className="min-w-0 flex-1 basis-32">
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-100 break-words flex items-center gap-1.5">
                            <span className={clsx('w-1.5 h-1.5 rounded-full flex-shrink-0', priorityDot[it.priority])} title={t(`xmas_priority_${it.priority}` as 'xmas_priority_low')} />
                            {it.product_name}
                          </p>
                          {it.note && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 break-words">{it.note}</p>}
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            {it.price_eur != null && (
                              <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/60 px-1.5 py-0.5 rounded-md">€{Number(it.price_eur).toFixed(2)}</span>
                            )}
                            {it.product_url && (
                              <a href={it.product_url} target="_blank" rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-brand-600 dark:text-brand-400 hover:underline max-w-[180px]">
                                <ExternalLink size={11} className="flex-shrink-0" />
                                <span className="truncate">{new URL(it.product_url).hostname}</span>
                              </a>
                            )}
                          </div>
                        </div>
                        {(isMine || canEditAll) && (
                          <div className="flex gap-1 flex-shrink-0">
                            <button onClick={() => startEdit(it)} aria-label={t('btn_edit')}
                              className="p-2.5 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"><Pencil size={13} /></button>
                            <button onClick={() => removeItem(it)} aria-label={t('btn_delete')}
                              className="p-2.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"><Trash2 size={13} /></button>
                          </div>
                        )}
                        {!isMine && (
                          <div className={clsx('flex flex-wrap justify-end gap-2 ml-auto', canEditAll && 'w-full')}>
                            {!it.claimed_by_name ? (
                              <button onClick={() => claim(it.id, false)}
                                className="inline-flex items-center gap-1 text-xs px-3 py-2.5 rounded-lg bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:hover:bg-yellow-900/30 transition">
                                <Gift size={12} /> {t('xmas_im_buying')}
                              </button>
                            ) : it.claimed_by === me?.id ? (
                              <>
                              <button onClick={() => markBought(it.id, !!it.purchased)}
                                className="inline-flex items-center gap-1 text-xs px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 transition">
                                <ShoppingBag size={12} /> {it.purchased ? t('xmas_undo_bought') : t('xmas_mark_bought')}
                              </button>
                              {!it.purchased && <button onClick={() => claim(it.id, true)}
                                className="inline-flex items-center gap-1 text-xs px-3 py-2.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 transition">
                                <Check size={12} /> {t('xmas_undo_claim')}
                              </button>}
                              {!it.purchased && <button onClick={() => share(it.id, 'share', !!it.share_open)}
                                className="inline-flex items-center gap-1 text-xs px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 transition">
                                <Users size={12} /> {it.share_open ? t('xmas_stop_sharing') : t('xmas_open_sharing')}
                              </button>}
                              </>
                            ) : (
                              <>
                              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                <Gift size={12} className="flex-shrink-0" /> {t('xmas_claimed_by')} {it.claimed_by_name}{it.purchased && ` · ${t('xmas_bought')}`}
                              </span>
                              {!it.purchased && (it.joined || it.share_open) && (
                                <button onClick={() => share(it.id, 'join', !!it.joined)}
                                  className="inline-flex items-center gap-1 text-xs px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 transition">
                                  <Users size={12} /> {it.joined ? t('xmas_leave') : t('xmas_join')}
                                </button>
                              )}
                              </>
                            )}
                            {!!it.sharers?.length && (
                              <p className="w-full text-right text-[11px] text-gray-400 break-words">
                                {t('xmas_shared_by')}: {[it.claimed_by_name, ...it.sharers].join(', ')}
                                {it.price_eur != null && ` · €${shareOf(it)!.toFixed(2)} ${t('xmas_each')}`}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
