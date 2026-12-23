import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isHost, isSafeUrl, safeFetch } from '@/lib/safe-url'

// FlareSolverr URL — set in .env.local or Vercel env vars
const FLARESOLVERR_URL = process.env.FLARESOLVERR_URL || 'http://localhost:8191'

function cleanAndExtractUrl(input: string): string {
  const match = input.match(/https?:\/\/[^\s"'<>\(\)]+/i)
  return match ? match[0] : input.trim()
}

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const rawUrl = searchParams.get('url')

  if (!rawUrl) {
    return NextResponse.json({ name: '', price: null, image_url: null, error: 'Missing url' })
  }

  const url = cleanAndExtractUrl(rawUrl)

  const safe = await isSafeUrl(url)
  if (!safe) {
    return NextResponse.json({ name: extractSlugName(url) || '', price: null, image_url: null, error: 'Invalid or unsafe URL' })
  }

  const slugName = extractSlugName(url)
  const hostname = new URL(url).hostname.toLowerCase()

  // Route: Skroutz
  if (isHost(hostname, 'skroutz.cy') || isHost(hostname, 'skroutz.gr')) {
    // Python scraper
    try {
      const { spawnSync } = require('child_process')
      const path = require('path')
      const script = path.join(process.cwd(), 'scripts', 'skroutz_helper.py')
      const py = spawnSync('python3', [script, 'fetch', url], { timeout: 8000, encoding: 'utf8' })
      const out = py.stdout?.trim() || ''
      if (out && !py.error) {
        const data = JSON.parse(out)
        if (data.name) {
          return NextResponse.json({ name: data.name, price: data.price, image_url: data.image_url, from: 'python' })
        }
      }
    } catch {}

    // FlareSolverr direct fallback
    const bypassed = await tryFlareSolverr(url)
    if (bypassed) {
      return NextResponse.json({ name: bypassed.name || slugName, price: bypassed.price, image_url: bypassed.image_url, from: 'flaresolverr' })
    }

    // Slug fallback
    return NextResponse.json({ name: slugName, price: null, image_url: null, from: 'url' })
  }

  // Route: WooCommerce (Electroline, Cablenet)
  if (isHost(hostname, 'electroline.com.cy') || isHost(hostname, 'cablenet.com.cy') || isHost(hostname, 'shop.cablenet.com.cy')) {
    const WooCommerceProduct = await tryWooCommerceProductFetch(url)
    if (WooCommerceProduct) return NextResponse.json({ ...WooCommerceProduct, from: 'woocommerce_api' })
  }

  // Route: Shopify (Beauty Bar)
  if (isHost(hostname, 'beautybar.com.cy')) {
    const shopifyProduct = await tryShopifyProductFetch(url)
    if (shopifyProduct) return NextResponse.json({ ...shopifyProduct, from: 'shopify_api' })
  }

  // Default fallback: try direct fetch, then slug fallback
  const direct = await tryDirect(url)
  if (direct) {
    return NextResponse.json({ name: direct.name || slugName, price: direct.price, image_url: direct.image_url, from: 'direct' })
  }

  return NextResponse.json({ name: slugName, price: null, image_url: null, from: 'url' })
}

async function tryShopifyProductFetch(urlStr: string) {
  try {
    const parsed = new URL(urlStr)
    const base = `${parsed.protocol}//${parsed.hostname}`
    const pathParts = parsed.pathname.split('/').filter(Boolean)
    const productIdx = pathParts.indexOf('products')
    
    if (productIdx !== -1 && pathParts[productIdx + 1]) {
      const handle = pathParts[productIdx + 1].replace(/\.html?$/i, '')
      const jsonUrl = `${base}/products/${handle}.json`
      const res = await safeFetch(jsonUrl, { signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        const data = await res.json()
        const product = data?.product
        if (product) {
          const variants = product.variants || []
          const price = variants[0]?.price ? parseFloat(variants[0].price) : null
          const image_url = product.image?.src || product.images?.[0]?.src || null
          return {
            name: product.title || '',
            price,
            image_url,
          }
        }
      }
    }
    return null
  } catch {
    return null
  }
}

async function tryWooCommerceProductFetch(urlStr: string) {
  try {
    const parsed = new URL(urlStr)
    const base = `${parsed.protocol}//${parsed.hostname}`
    const pathParts = parsed.pathname.split('/').filter(Boolean)
    const slug = pathParts[pathParts.length - 1]?.replace(/\.html?$/i, '')
    
    if (slug) {
      const jsonUrl = `${base}/wp-json/wc/v3/products?slug=${slug}&per_page=1`
      const res = await safeFetch(jsonUrl, { signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        const products = await res.json()
        if (Array.isArray(products) && products.length > 0) {
          const p = products[0]
          return {
            name: p.name || '',
            price: p.price ? parseFloat(p.price) : null,
            image_url: p.images?.[0]?.src || null,
          }
        }
      }
    }
    return null
  } catch {
    return null
  }
}

async function tryDirect(url: string) {
  try {
    const res = await safeFetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const html = await res.text()
    return extractProductInfo(html)
  } catch {
    return null
  }
}

async function tryFlareSolverr(url: string) {
  try {
    const res = await fetch(`${FLARESOLVERR_URL}/v1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cmd: 'request.get',
        url,
        maxTimeout: 6000,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (data?.status !== 'ok') return null
    const html = data.solution.response
    return extractProductInfo(html)
  } catch {
    return null
  }
}

function extractProductInfo(html: string) {
  let name = ''
  let price: number | null = null
  let image_url: string | null = null

  // Title
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  if (titleMatch) {
    name = titleMatch[1].replace(/\s*[-|–—]\s*.*$/, '').trim().slice(0, 200)
  }

  // og:image
  const ogImg = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)
  if (ogImg) image_url = ogImg[1]

  // JSON-LD
  const ldMatch = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i)
  if (ldMatch) {
    try {
      const ld = JSON.parse(ldMatch[1])
      const item = Array.isArray(ld) ? ld[0] : ld
      if (item.name) name = item.name
      if (!image_url && item.image) {
        image_url = typeof item.image === 'string' ? item.image : item.image?.[0]?.url || item.image?.[0]
      }
      const offers = Array.isArray(item.offers) ? item.offers[0] : item.offers
      if (offers?.price) price = parseFloat(offers.price)
    } catch {}
  }

  // Meta tags
  if (!price) {
    const meta = html.match(/<meta[^>]+property="product:price:amount"[^>]+content="([\d.]+)"/i)
    if (meta) price = parseFloat(meta[1])
  }

  // Inline price patterns
  if (!price) {
    for (const p of [/"price"\s*:\s*"?([\d.]+)"?/i, /€\s*([\d,.]+)/]) {
      const m = html.match(p)
      if (m) { price = parseFloat(m[1].replace(',', '')); break }
    }
  }

  return { name, price, image_url }
}

function extractSlugName(url: string): string {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean)
    return decodeURIComponent(parts[parts.length - 1] || new URL(url).hostname)
      .replace(/[-_]/g, ' ')
      .replace(/\.html?$/i, '')
      .replace(/\b\w/g, c => c.toUpperCase())
      .slice(0, 200)
  } catch { return '' }
}
