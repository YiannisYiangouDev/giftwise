import type { PushPayload } from '@/lib/push-helper'

// Friendly only, and no "he/she". Never mention the gift, or anything about who picks or buys one.
const JOKES: { title: string; el: (name: string) => string; en: (name: string) => string }[] = [
  {
    title: '🎅 Ο Άγιος Βασίλης πήρε σημείωση',
    el: n => `${n} πρόσθεσε κάτι στη λίστα. Τα ξωτικά ζητούν υπερωρίες!`,
    en: n => `${n} added to their list. The elves want overtime pay!`,
  },
  {
    title: '🦌 Έκτακτο δελτίο από τον Βόρειο Πόλο',
    el: n => `${n} έχει νέα ευχή. Ο Ρούντολφ λέει ότι το έλκηθρο βάρυνε.`,
    en: n => `${n} has a new wish. Rudolph says the sleigh is getting heavy.`,
  },
  {
    title: '💸 Κρύψτε τα πορτοφόλια!',
    el: n => `${n} μόλις ενημέρωσε τη λίστα δώρων.`,
    en: n => `Hide your wallets! ${n} just updated their gift list.`,
  },
  {
    title: '🎁 Όχι, οι κάλτσες δεν αρκούν φέτος',
    el: n => `${n} έγραψε τι θέλει στ' αλήθεια. Ρίξε μια ματιά!`,
    en: n => `No, socks won't do this year. ${n} wrote what they really want!`,
  },
  {
    title: '🍪 Ο Άγιος Βασίλης άφησε το μπισκότο',
    el: n => `Σοβαρή υπόθεση: ${n} έχει νέα ευχή στη λίστα.`,
    en: n => `Santa put down his cookie. This is serious: ${n} has a new wish.`,
  },
  {
    title: '🧝 Ξωτικό προς βάση, ξωτικό προς βάση',
    el: n => `Εντοπίστηκε νέα ευχή στη λίστα: ${n}. Στείλτε κορδέλες!`,
    en: n => `Elf to base: new wish spotted on the list of ${n}. Send ribbon!`,
  },
]

export function newWishNotification(name: string, ownerId: string): PushPayload {
  const joke = JOKES[Math.floor(Math.random() * JOKES.length)]
  return {
    title: joke.title,
    body: `${joke.el(name)}\n${joke.en(name)}`,
    url: '/christmas-2026',
    tag: `wish-${ownerId}`,
  }
}
