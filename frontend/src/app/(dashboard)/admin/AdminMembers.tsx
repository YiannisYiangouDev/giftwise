'use client'
import { useState } from 'react'
import { KeyRound, Copy, Check, Users, TreePine } from 'lucide-react'

export interface Member {
  id: string
  name: string
  email: string
  lastSignIn: string | null
  mustChange: boolean
  canReset: boolean
  inChristmas: boolean
}

export default function AdminMembers({ members }: { members: Member[] }) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<{ id: string; password?: string; error?: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [group, setGroup] = useState(() => new Set(members.filter(m => m.inChristmas).map(m => m.id)))
  const [saving, setSaving] = useState<string | null>(null)
  const [groupError, setGroupError] = useState<string | null>(null)

  async function toggleGroup(id: string) {
    const included = !group.has(id)
    setSaving(id)
    setGroupError(null)
    try {
      const res = await fetch('/api/admin/christmas-group', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id, included }),
      })
      if (!res.ok) throw new Error()
      setGroup(prev => {
        const next = new Set(prev)
        if (included) next.add(id)
        else next.delete(id)
        return next
      })
    } catch {
      setGroupError(id)
    } finally {
      setSaving(null)
    }
  }

  async function reset(id: string) {
    setBusy(id)
    setCopied(false)
    try {
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: id }),
      })
      const data = await res.json().catch(() => ({}))
      setResult(res.ok ? { id, password: data.password } : { id, error: data.error || 'Could not reset the password' })
    } catch {
      setResult({ id, error: 'Network error. Please try again.' })
    } finally {
      setBusy(null)
      setConfirming(null)
    }
  }

  async function copy(password: string) {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
    } catch { /* the password stays visible for manual copying */ }
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl p-5 shadow-sm border border-gray-200/60 dark:border-gray-800/40 space-y-4">
      <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <Users size={16} className="text-brand-500" />
        Members ({members.length})
      </h2>
      <p className="text-xs text-gray-500">
        The Christmas 2026 group has {group.size} {group.size === 1 ? 'person' : 'people'}. Anyone you take out can&apos;t see or use the
        Christmas page, and the others don&apos;t see their list. Nothing is deleted, and gifts they already picked stay picked.
      </p>
      <ul className="divide-y divide-gray-100 dark:divide-gray-800">
        {members.map(m => (
          <li key={m.id} className="py-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium break-words">{m.name}</p>
                <p className="text-xs text-gray-500 break-all">{m.email}</p>
                <p className="text-[11px] text-gray-400">
                  {m.lastSignIn ? `Last login ${m.lastSignIn}` : 'Never logged in'}
                  {(m.mustChange || (result?.id === m.id && result.password)) && ' · temporary password'}
                </p>
              </div>
              {m.canReset && confirming !== m.id && (
                <button onClick={() => { setConfirming(m.id); setResult(null) }}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                  <KeyRound size={13} /> Reset password
                </button>
              )}
              {confirming === m.id && (
                <div className="flex gap-2">
                  <button onClick={() => reset(m.id)} disabled={busy !== null}
                    className="text-xs px-3 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold disabled:opacity-40">
                    {busy === m.id ? 'Resetting…' : 'Yes, reset it'}
                  </button>
                  <button onClick={() => setConfirming(null)} disabled={busy !== null}
                    className="text-xs px-3 py-2.5 rounded-lg text-gray-500">Cancel</button>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-gray-600 dark:text-gray-300 inline-flex items-center gap-1.5"><TreePine size={13} /> Christmas 2026 group</span>
              <button type="button" role="switch" aria-checked={group.has(m.id)} aria-label={`Christmas 2026 group: ${m.name}`}
                onClick={() => toggleGroup(m.id)} disabled={saving !== null}
                className={`lux-toggle flex-shrink-0 disabled:opacity-50 ${group.has(m.id) ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700'}`}>
                <span className={`lux-toggle-dot ${group.has(m.id) ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            {groupError === m.id && <p role="alert" className="text-xs text-red-500">Could not save. Please try again.</p>}
            {confirming === m.id && (
              <p className="text-xs text-gray-500">Their current password will stop working straight away.</p>
            )}
            {result?.id === m.id && result.error && <p role="alert" className="text-xs text-red-500">{result.error}</p>}
            {result?.id === m.id && result.password && (
              <div className="rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 p-3 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="text-sm font-mono select-all">{result.password}</code>
                  <button onClick={() => copy(result.password!)} className="inline-flex items-center gap-1 text-xs px-3 py-2">
                    {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs text-gray-500">Shown only once. They must choose their own password at the next login.</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
