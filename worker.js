const allowedOrigin = 'https://dstrigin.github.io'
const upstreamOrigin = 'https://intelapi.publicaml.org'
const upstreamPaths = new Map([
  ['/api/publicaml/enrich', '/v2/enrich'],
  ['/api/publicaml/address-transactions', '/v1/address-transactions'],
])
const ethereumAddressPattern = /^0x[0-9a-f]{40}$/i

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin')
    const headers = new Headers({ Vary: 'Origin' })

    if (origin && origin !== allowedOrigin) {
      return Response.json({ error: 'Origin not allowed' }, { status: 403, headers })
    }
    if (origin === allowedOrigin) {
      headers.set('Access-Control-Allow-Origin', allowedOrigin)
    }

    const upstreamPath = upstreamPaths.get(new URL(request.url).pathname)
    if (!upstreamPath) {
      return Response.json({ error: 'Unknown endpoint' }, { status: 404, headers })
    }

    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
      headers.set('Access-Control-Allow-Headers', 'Content-Type')
      return new Response(null, { status: 204, headers })
    }
    if (request.method !== 'POST') {
      headers.set('Allow', 'POST, OPTIONS')
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers })
    }

    const payload = await request.json().catch(() => null)
    const isEnrich = upstreamPath === '/v2/enrich'
    const address = isEnrich ? payload?.addresses?.[0]?.wallet_address : payload?.address
    if (typeof address !== 'string' || !ethereumAddressPattern.test(address)) {
      return Response.json({ error: 'Invalid Ethereum address' }, { status: 400, headers })
    }

    const body = isEnrich
      ? { addresses: [{ wallet_address: address, chain: 'ETH' }] }
      : { address, chain: 'ETH', limit: 25, offset: 0 }

    try {
      const upstream = await fetch(`${upstreamOrigin}${upstreamPath}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      })
      const contentType = upstream.headers.get('Content-Type')
      if (contentType) headers.set('Content-Type', contentType)
      return new Response(upstream.body, { status: upstream.status, headers })
    } catch {
      return Response.json({ error: 'PublicAML is unavailable' }, { status: 502, headers })
    }
  },
}
