import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ethereumAddressPattern, PublicAML } from './api/publicaml'
import './WalletDetailsPage.css'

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

function WalletEvidence({ address }) {
  const [entity, setEntity] = useState(undefined)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)])
    publicAML.enrich(address, signal)
      .then(setEntity)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [address])

  if (failed) return <p role="status">Couldn’t load wallet evidence. Refresh to try again.</p>
  if (entity === undefined) return <p role="status">Loading wallet evidence…</p>
  if (entity === null) return <p>No screening data for this address.</p>

  const { axes, risk, counterparties, source_of_funds: funds } = entity
  const classifications = Object.entries(axes ?? {}).filter(([, claim]) => typeof claim?.category === 'string')
  const { propagated_sources: signals, frozen_direct: frozen, non_wallet: nonWallet } = risk?.breakdown ?? {}

  return (
    <div className="wallet-evidence">
      {typeof entity.label === 'string' && entity.label && <p><strong>{entity.label}</strong></p>}
      {typeof nonWallet?.reason === 'string' && <p>{nonWallet.reason}</p>}
      {classifications.length > 0 && (
        <section>
          <h3>Address classifications</h3>
          <dl>
            {classifications.map(([axis, claim]) => (
              <div key={axis}>
                <dt>{axis.replaceAll('_', ' ')}</dt>
                <dd>{claim.category.replaceAll('-', ' ')}{claim.source && ` · ${claim.source}`}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {Array.isArray(frozen?.tokens) && frozen.tokens.length > 0 && (
        <p><strong>Tokens frozen by issuers:</strong> {frozen.tokens.join(', ')}</p>
      )}
      {Array.isArray(signals) && signals.length > 0 && (
        <section>
          <h3>Risk signals</h3>
          <ul>
            {signals.map((signal, index) => (
              <li key={index}>
                <strong>{signal.category?.replaceAll('-', ' ') ?? 'Unclassified signal'}</strong>
                {signal.source && ` · ${signal.source}`}
                {signal.hops === 0 && ' · Direct'}
                {signal.hops > 0 && ` · ${signal.hops} ${signal.hops === 1 ? 'hop' : 'hops'} away`}
                {signal.scored === false
                  ? ' · Excluded from score'
                  : Number.isFinite(signal.score) && ` · Signal score: ${signal.score}/100`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {Array.isArray(funds?.top_sources) && funds.top_sources.length > 0 && (
        <section>
          <h3>Source of funds</h3>
          {funds.basis === 'usd' && <p>Share of incoming value measured in USD.</p>}
          {funds.coverage?.complete === false && <p>PublicAML reports partial coverage.</p>}
          <ul>
            {funds.top_sources.map((source, index) => (
              <li key={index}>
                {source.label || source.category || 'Unknown source'}
                {Number.isFinite(source.percentage) && ` · ${source.percentage}%`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {Array.isArray(counterparties) && counterparties.length > 0 && (
        <section>
          <h3>Top counterparties</h3>
          <ul>
            {counterparties.map(({ address, label, tx_count: count }, index) => (
              <li key={index}>
                {label && <><strong>{label}</strong> · </>}
                <span className="transaction-address">{address}</span>
                {Number.isFinite(count) && ` · ${count} ${count === 1 ? 'transaction' : 'transactions'}`}
              </li>
            ))}
          </ul>
        </section>
      )}
      {!entity.label && !nonWallet?.reason && !classifications.length && !frozen?.tokens?.length &&
        !signals?.length && !funds?.top_sources?.length && !counterparties?.length && (
        <p>No additional screening evidence for this address.</p>
      )}
    </div>
  )
}

export default function WalletDetailsPage() {
  const { address } = useParams()
  return (
    <main className="wallet-details-page">
      <Link to="/">Back to wallet check</Link>
      <h1>Wallet details</h1>
      {ethereumAddressPattern.test(address) ? (
        <>
          <p className="transaction-address">{address}</p>
          <section aria-labelledby="wallet-evidence-heading">
            <h2 id="wallet-evidence-heading">Screening evidence</h2>
            <WalletEvidence key={address} address={address} />
          </section>
          <section aria-labelledby="transaction-history-heading">
            <h2 id="transaction-history-heading">Transaction history</h2>
            <TransactionHistory key={address} address={address} />
          </section>
        </>
      ) : (
        <p>Enter a valid Ethereum wallet address.</p>
      )}
    </main>
  )
}
