import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ethereumAddressPattern, PublicAML } from './api/publicaml'
import './TransactionsPage.css'

const publicAML = new PublicAML()
const directions = new Map([
  ['in', 'Incoming'],
  ['out', 'Outgoing'],
  ['self', 'Self-transfer'],
])

function formatAmount({ amount_raw: raw, decimals, symbol, token_address: tokenAddress }) {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return '—'
  // PublicAML can use fallback decimals for unknown tokens.
  if ((tokenAddress && !symbol) || !Number.isInteger(decimals) || decimals < 0 || decimals > 255) {
    return `${raw} raw units`
  }
  if (decimals === 0) return raw

  const digits = raw.padStart(decimals + 1, '0')
  const fraction = digits.slice(-decimals).replace(/0+$/, '')
  const whole = digits.slice(0, -decimals)
  return fraction ? `${whole}.${fraction}` : whole
}

function TransactionHistory({ address }) {
  const [transactions, setTransactions] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => {
      controller.abort()
      setFailed(true)
    }, 30_000)

    publicAML.addressTransactions(address, controller.signal)
      .then(setTransactions)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
      .finally(() => clearTimeout(timeout))

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
  }, [address])

  if (failed) return <p role="status">Couldn’t load transactions. Refresh to try again.</p>
  if (!transactions) return <p role="status">Loading transactions…</p>
  if (!transactions.length) return <p role="status">No transactions found.</p>

  return (
    <table className="transaction-table">
      <caption>Latest {transactions.length} transfers indexed by PublicAML</caption>
      <thead>
        <tr>
          <th scope="col">Direction</th>
          <th scope="col">Counterparty</th>
          <th scope="col">Amount</th>
          <th scope="col">Asset</th>
          <th scope="col">Block</th>
        </tr>
      </thead>
      <tbody>
        {transactions.map((transaction, index) => (
          <tr key={index}>
            <td>{directions.get(transaction.direction) ?? '—'}</td>
            <td className="transaction-address">{transaction.counterparty}</td>
            <td>{formatAmount(transaction)}</td>
            <td>{transaction.symbol || transaction.token_address || '—'}</td>
            <td>{transaction.block_number}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function TransactionsPage() {
  const { address } = useParams()
  return (
    <main className="transactions-page">
      <Link to="/">Back to wallet check</Link>
      <h1>Transaction history</h1>
      {ethereumAddressPattern.test(address) ? (
        <>
          <p className="transaction-address">{address}</p>
          <TransactionHistory key={address} address={address} />
        </>
      ) : (
        <p>Enter a valid Ethereum wallet address.</p>
      )}
    </main>
  )
}
