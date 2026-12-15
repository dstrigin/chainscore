import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router'
import './index.css'
import App from './App.jsx'
import WalletDetailsPage from './WalletDetailsPage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/wallet-info/:address" element={<WalletDetailsPage />} />
        <Route path="/transactions/:address" element={<WalletDetailsPage />} />
        <Route path="*" element={<App />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
