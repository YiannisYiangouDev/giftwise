/** Ideas only. Products and prices are never copied: each link opens the shop's own live results. */
export type GiftFor = 'men' | 'women' | 'kids'
export type ShopId = 'skroutz' | 'jumbo' | 'public' | 'stephanis'
export interface GiftIdea { en: string; el: string; for: GiftFor[]; q: Partial<Record<ShopId, string>> }
export interface GiftGroup { id: string; emoji: string; en: string; el: string; ideas: GiftIdea[] }

export const GIFT_FOR: GiftFor[] = ['men', 'women', 'kids']
export const GUIDE_BUDGETS = [15, 25, 40] as const

const search = (base: string, params: Record<string, string>) => `${base}?${new URLSearchParams(params)}`

/** Search results per shop, up to `max` euros (null: any price). Jumbo's links can't carry a price limit. */
export const SHOPS: { id: ShopId; name: string; url: (q: string, max: number | null) => string }[] = [
  { id: 'skroutz', name: 'Skroutz', url: (q, max) => search('https://www.skroutz.cy/search', { keyphrase: q, ...(max && { price_max: String(max) }) }) },
  { id: 'jumbo', name: 'Jumbo', url: q => search('https://www.e-jumbo.gr/anazitisi-proionton/', { 'search-for': q }) },
  { id: 'public', name: 'Public', url: (q, max) => search('https://www.public.cy/search', { q, ...(max && { numericFilters: `["salePrice:1 TO ${max}"]` }) }) },
  { id: 'stephanis', name: 'Stephanis', url: (q, max) => search('https://www.stephanis.com.cy/search', { q, ...(max && { priceMax: String(max), priceMin: '' }) }) },
]

const FOR: Record<string, GiftFor> = { m: 'men', w: 'women', k: 'kids' }
const SHOP: Record<string, ShopId> = { j: 'jumbo', p: 'public', s: 'stephanis' }

/** `who`: m, w, k. `q` searches Skroutz and each shop in `shops` (j, p, s); `own` gives a shop its own words. */
const idea = (en: string, el: string, who: string, q: string, shops = '', own: GiftIdea['q'] = {}): GiftIdea => ({
  en, el, for: [...who].map(c => FOR[c]),
  q: { skroutz: q, ...Object.fromEntries([...shops].map(c => [SHOP[c], q])), ...own },
})

export const GIFT_GUIDE: GiftGroup[] = [
  { id: 'cosy', emoji: '🕯️', en: 'Cosy home', el: 'Ζεστό σπίτι', ideas: [
    idea('Scented candle', 'Αρωματικό κερί', 'w', 'αρωματικό κερί', 'j'),
    idea('Soft throw blanket', 'Απαλή κουβέρτα καναπέ', 'mw', 'κουβέρτα καναπέ', '', { jumbo: 'κουβέρτα' }),
    idea('Warm slippers', 'Ζεστές παντόφλες', 'mwk', 'χειμερινές παντόφλες', '', { jumbo: 'παντόφλες' }),
    idea('Photo frame', 'Κορνίζα', 'mw', 'κορνίζα φωτογραφίας', 'j'),
  ] },
  { id: 'kitchen', emoji: '☕', en: 'Kitchen & coffee', el: 'Κουζίνα & καφές', ideas: [
    idea('Travel mug', 'Κούπα θερμός', 'mw', 'κούπα θερμός', 'jp', { stephanis: 'θερμός' }),
    idea('French press', 'Γαλλική πρέσα καφέ', 'mw', 'γαλλική πρέσα καφέ'),
    idea('Serving board', 'Πλατό σερβιρίσματος', 'mw', 'πλατό σερβιρίσματος', 'j'),
    idea('Wine glasses', 'Ποτήρια κρασιού', 'mw', 'ποτήρια κρασιού', 'j'),
  ] },
  { id: 'care', emoji: '🧴', en: 'Beauty & care', el: 'Ομορφιά & περιποίηση', ideas: [
    idea('Body care set', 'Σετ περιποίησης σώματος', 'w', 'σετ περιποίησης σώματος'),
    idea('Hand cream', 'Κρέμα χεριών', 'w', 'κρέμα χεριών', 'j'),
    idea('Toiletry bag', 'Νεσεσέρ', 'mw', 'νεσεσέρ', 'j'),
    idea('Shaving set', 'Σετ ξυρίσματος', 'm', 'σετ ξυρίσματος'),
    idea('Hair clipper', 'Κουρευτική μηχανή', 'm', 'κουρευτική μηχανή', 's'),
  ] },
  { id: 'tech', emoji: '🎧', en: 'Tech', el: 'Τεχνολογία', ideas: [
    idea('Bluetooth earphones', 'Ακουστικά bluetooth', 'mwk', 'ακουστικά bluetooth', 'jps'),
    idea('Power bank', 'Power bank', 'mw', 'power bank', 'jps'),
    idea('Portable speaker', 'Φορητό ηχείο', 'mwk', 'φορητό ηχείο bluetooth', 'jps'),
    idea('Wireless charger', 'Ασύρματος φορτιστής', 'mw', 'ασύρματος φορτιστής', 'ps'),
  ] },
  { id: 'games', emoji: '🎲', en: 'Games & puzzles', el: 'Παιχνίδια & παζλ', ideas: [
    idea('Family board game', 'Οικογενειακό επιτραπέζιο', 'mwk', 'επιτραπέζιο παιχνίδι οικογενειακό', '', { jumbo: 'επιτραπέζιο παιχνίδι', public: 'επιτραπέζιο παιχνίδι' }),
    idea('1000-piece puzzle', 'Παζλ 1000 κομματιών', 'mw', 'puzzle 1000', '', { jumbo: 'παζλ 1000', public: 'παζλ 1000' }),
    idea('Card game', 'Παιχνίδι με κάρτες', 'mwk', 'παιχνίδι με κάρτες', 'p'),
    idea('Chess set', 'Σκάκι', 'mwk', 'σκάκι', 'jp'),
  ] },
  { id: 'kids', emoji: '🧸', en: 'Toys & crafts', el: 'Παιχνίδια για παιδιά', ideas: [
    idea('LEGO set', 'Σετ LEGO', 'k', 'lego', 'ps'),
    idea('Soft toy', 'Λούτρινο', 'k', 'λούτρινο', 'j'),
    idea('Craft set', 'Σετ χειροτεχνίας', 'k', 'σετ χειροτεχνίας παιδικό', '', { jumbo: 'χειροτεχνία' }),
    idea('Storybook', 'Παραμύθι', 'k', 'παραμύθια', 'p'),
  ] },
  { id: 'active', emoji: '🏃', en: 'Sport & outdoors', el: 'Άθληση & εξοχή', ideas: [
    idea('Water bottle', 'Μπουκάλι νερού', 'mwk', 'μπουκάλι νερού θερμός', '', { jumbo: 'μπουκάλι νερού', stephanis: 'θερμός' }),
    idea('Yoga mat', 'Στρώμα γιόγκα', 'w', 'στρώμα γιόγκα', 'j'),
    idea('Scarf', 'Κασκόλ', 'mw', 'κασκόλ', 'j'),
    idea('Head torch', 'Φακός κεφαλής', 'm', 'φακός κεφαλής', 'j'),
  ] },
  { id: 'creative', emoji: '📚', en: 'Books & hobbies', el: 'Βιβλία & χόμπι', ideas: [
    idea('Cookbook', 'Βιβλίο μαγειρικής', 'mw', 'βιβλίο μαγειρικής', '', { public: 'συνταγές μαγειρικής' }),
    idea('Notebook', 'Σημειωματάριο', 'mw', 'σημειωματάριο', 'jp'),
    idea('Paint by numbers', 'Ζωγραφική με αριθμούς', 'wk', 'ζωγραφική με αριθμούς', 'j'),
    idea('Plant pot', 'Γλάστρα', 'w', 'διακοσμητική γλάστρα', '', { jumbo: 'γλάστρα' }),
  ] },
]
