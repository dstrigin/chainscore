import { useState } from 'react'
import { Link } from 'react-router'
import './App.css'
import { ethereumAddressPattern, PublicAML } from './api/publicaml'

const publicAML = new PublicAML()
const riskLevels = new Map([
  ['LOW', 'Low'],
  ['MEDIUM', 'Medium'],
  ['HIGH', 'High'],
  ['CRITICAL', 'Critical'],
])
const summaryAxes = [
  ['business', 'Activity'],
  ['actor', 'Actor'],
  ['legal_status', 'Legal status'],
  ['asset_control', 'Asset control'],
  ['account_type', 'Address type'],
]

function RiskSummary({ address, entity }) {
  const { risk, label, axes } = entity ?? {}
  const score = risk?.score
  const hasScore = risk?.scored !== false && Number.isFinite(score) && score >= 0 && score <= 100
  const level = hasScore ? riskLevels.get(risk.level) : undefined
  const { direct_exposure: direct, indirect_exposure: indirect, non_wallet: nonWallet } = risk?.breakdown ?? {}

  return (
    <section className="wallet-result" aria-labelledby="wallet-result-heading">
      {hasScore && (
        <div className="risk-gauge" data-level={level}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="risk-track" cx="60" cy="60" r="51" />
            {score > 0 && (
              <circle className="risk-fill" cx="60" cy="60" r="51" pathLength="100"
                strokeDasharray={`${score} 100`} transform="rotate(-90 60 60)" />
            )}
          </svg>
          <div className="risk-value">
            <strong>{score}</strong>
            <span>out of 100</span>
          </div>
        </div>
      )}
      <div className="wallet-result-info">
        <p className="wallet-kicker">Screening result</p>
        <h2 id="wallet-result-heading">
          {hasScore ? `${level ?? 'Unclassified'} risk` : entity ? 'Risk score unavailable' : 'No data for this address'}
        </h2>
        {typeof label === 'string' && label && <p className="wallet-entity">{label}</p>}
        <p className="wallet-address">{address}</p>
        {!entity && <p>PublicAML has no record for this address.</p>}
        {nonWallet && <p>PublicAML identifies this address as a token contract.</p>}
        {entity && (
          <dl className="wallet-facts">
            {summaryAxes.map(([key, title]) => {
              if (nonWallet && key === 'asset_control') return null
              const category = axes?.[key]?.category
              return typeof category === 'string' && category && (
                <div key={key}><dt>{title}</dt><dd>{category.replaceAll('-', ' ')}</dd></div>
              )
            })}
            {hasScore && Number.isFinite(direct) && <div><dt>Direct exposure</dt><dd>{direct} / 100</dd></div>}
            {hasScore && Number.isFinite(indirect) && <div><dt>Indirect exposure</dt><dd>{indirect} / 100</dd></div>}
          </dl>
        )}
        <Link className="wallet-details-link" to={`/wallet-info/${address}`}>
          View wallet details <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  )
}

function App() {
  const [address, setAddress] = useState('')
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('idle')

  async function handleSubmit(event) {
    event.preventDefault()

    const walletAddress = address.trim()
    if (status === 'loading') return
    if (!ethereumAddressPattern.test(walletAddress)) {
      setStatus('invalid')
      return
    }

    setStatus('loading')
    try {
      const entity = await publicAML.enrich(walletAddress, AbortSignal.timeout(30_000))
      setResult({ address: walletAddress, entity })
      setStatus('result')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="wallet-home">
      <header className="wallet-brand">
        <img src={`${import.meta.env.BASE_URL}chainscore-hero.svg`} width="42" height="42" alt="" />
        <span>ChainScore</span>
        <span className="wallet-kicker wallet-network">Ethereum · ETH</span>
      </header>
      <div className="wallet-layout">
        <section className="wallet-check" aria-labelledby="wallet-check-heading">
          <p className="wallet-kicker">Address screening</p>
          <h1 id="wallet-check-heading">Check an Ethereum address</h1>
          <p>See what PublicAML knows about an address and what drives its risk score.</p>
          <form className="wallet-form" onSubmit={handleSubmit}>
            <label htmlFor="wallet-address">Wallet or contract address</label>
            <div className="wallet-row">
              <input
                id="wallet-address"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value)
                  if (status === 'invalid') setStatus('idle')
                }}
                placeholder="0x…"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={status === 'invalid'}
                aria-describedby={status === 'invalid' ? 'wallet-feedback' : undefined}
                required
              />
              <button type="submit" disabled={status === 'loading'}>Check address</button>
            </div>
          </form>
          <div id="wallet-feedback" role="status">
            {status === 'invalid' && <p>Enter an Ethereum address starting with 0x and followed by 40 hexadecimal characters.</p>}
            {status === 'loading' && <p>Checking address…</p>}
            {status === 'error' && <p>Couldn’t check this address. Try again.</p>}
            {status === 'result' && <RiskSummary {...result} />}
          </div>
        </section>
        <aside className="wallet-guide" aria-labelledby="wallet-guide-heading">
          <h2 id="wallet-guide-heading">How to use</h2>
          <ol>
            <li><strong>Paste an address.</strong> Use the full 0x address from Ethereum.</li>
            <li><strong>Read the risk score.</strong> Direct exposure comes from the address itself; indirect exposure comes from its links to other addresses.</li>
            <li><strong>Open wallet details.</strong> Review supporting evidence and recent transfers.</li>
          </ol>
          <p>No data means PublicAML couldn’t assess the address.</p>
        </aside>
      </div>
      <footer className="wallet-footer">Screening data from <a href="https://publicaml.org/api/">PublicAML</a></footer>
    </main>
  )
}

export default App
