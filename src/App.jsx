import { useState } from 'react'
import { Link } from 'react-router'
import './App.css'
import { ethereumAddressPattern, PublicAML } from './api/publicaml'

const publicAML = new PublicAML();

function App() {
  const [address, setAddress] = useState('');
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('idle');

  async function handleSubmit(event) {
    event.preventDefault();

    const walletAddress = address.trim();
    if (!walletAddress) return;

    setStatus('loading');

    try {
      const score = await publicAML.risk(walletAddress);
      setResult({address: walletAddress, score});
      setStatus('result');
    } catch {
      setStatus('error')
    }
  }

  return (
    <>
      <section id="center">
        <img src={`${import.meta.env.BASE_URL}chainscore-hero.svg`} width="144" height="144" alt="" />
        <h1>ChainScore</h1>
        <form className="wallet-form" onSubmit={handleSubmit}>
          <label htmlFor="wallet-address">Wallet address</label>
          <div className="wallet-row">
            <input
              id="wallet-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              required
            />
            <button type="submit" disabled={status === 'loading'}>Check address</button>
          </div>
          <div role="status">
            {status === 'loading' && <p>Checking address…</p>}
            {status === 'result' && (
              result.score === null
                ? <p>No data for this address.</p>
                : <p>Risk score for {result.address}: {result.score}</p>
            )}
            {status === 'error' && <p>Couldn’t check this address. Try again.</p>}
          </div>
          {status === 'result' && ethereumAddressPattern.test(result.address) && (
            <Link to={`/transactions/${result.address}`}>View transactions</Link>
          )}
        </form>
      </section>
    </>
  )
}

export default App
