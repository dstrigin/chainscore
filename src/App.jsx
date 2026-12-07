import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { PublicAML } from './api/publicaml'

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
      if (score === null) {
        setStatus('no data')
      } else {
        setResult({address: walletAddress, score});
        setStatus('result');
      }
    } catch {
      setStatus('error')
    }
  }

  return (
    <>
      <section id="center">
        <img src="/chainscore-hero.svg" width="144" height="144" alt="" />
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
              <p>Risk score for {result.address}: {result.score}</p>
            )}
            {status === 'no data' && <p>No data for this address.</p>}
            {status === 'error' && <p>Couldn’t check this address. Try again.</p>}
          </div>
        </form>
      </section>
    </>
  )
}

export default App
