import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PublicAML } from './publicaml.js'

const address = '0x00000c07575Bb4e64457687A0382b4D3Ea470000'

test('address history requests the first 25 Ethereum transfers', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ transactions: [] }))
  const transactions = await new PublicAML().addressTransactions(address)

  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(url, '/api/publicaml/address-transactions')
  assert.equal(options.method, 'POST')
  assert.deepEqual(JSON.parse(options.body), { address, chain: 'ETH', limit: 25, offset: 0 })
  assert.deepEqual(transactions, [])
})

test('address history rejects invalid transfer rows before rendering', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ transactions: [null] }))

  await assert.rejects(new PublicAML().addressTransactions(address), /Invalid transaction history/)
})
