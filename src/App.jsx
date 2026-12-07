import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { PublicAML } from './api/publicaml'

const publicAML = new PublicAML();

function App() {
  const [address, setAddress] = useState('');
  const [risk, setRisk] = useState(0);

  async function handleSubmit(event) {
    event.preventDefault();

    const walletAddress = address.trim();
    if (!walletAddress) return;

    const score = await publicAML.risk(walletAddress);
    setRisk(score);
  }

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>ChainScore</h1>
          <p>Enter blockchain wallet address and get risk score of interacting with it.</p>
          <p>Supports multiple chains.</p>
        </div>
        <form className="wallet-form" onSubmit={handleSubmit}>
          <label htmlFor="wallet-address">Wallet address</label>
          <div className="wallet-row">
            <input
              id="wallet-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              required
            />
            <button type="submit">Check address</button>
          </div>
          {risk !== null && <p>Risk score: {risk}</p>}
        </form>
      </section>
    </>
  )
}

export default App
