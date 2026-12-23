import dns from 'dns/promises'
import { BlockList, isIP } from 'net'

const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, bits, 'ipv4')
for (const [net, bits] of [
  ['::', 128], ['::1', 128], ['64:ff9b::', 96], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
] as const) blocked.addSubnet(net, bits, 'ipv6')

export function isPrivateAddress(address: string): boolean {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
  const ip = mapped ? mapped[1] : address
  const family = isIP(ip)
  if (!family) return true
  return blocked.check(ip, family === 6 ? 'ipv6' : 'ipv4')
}

/** http(s) only, and every address the host resolves to must be public. */
export async function isSafeUrl(value: string): Promise<boolean> {
  try {
    const { protocol, hostname } = new URL(value)
    if (protocol !== 'http:' && protocol !== 'https:') return false
    const host = hostname.replace(/^\[|\]$/g, '')
    if (!host) return false
    if (isIP(host)) return !isPrivateAddress(host)
    const addresses = await dns.lookup(host, { all: true })
    return addresses.length > 0 && addresses.every(a => !isPrivateAddress(a.address))
  } catch {
    return false
  }
}

/** fetch() that re-checks the destination on every redirect instead of following blindly. */
export async function safeFetch(value: string, init: RequestInit = {}, maxRedirects = 5): Promise<Response> {
  let current = value
  for (let i = 0; i <= maxRedirects; i++) {
    if (!(await isSafeUrl(current))) throw new Error('Blocked URL')
    const res = await fetch(current, { ...init, redirect: 'manual' })
    const location = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null
    if (!location) return res
    await res.body?.cancel()
    current = new URL(location, current).toString()
  }
  throw new Error('Too many redirects')
}

/** True for the domain itself and its subdomains, but not look-alikes such as example.com.evil.test. */
export function isHost(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith('.' + domain)
}
