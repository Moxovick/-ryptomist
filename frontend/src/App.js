import { useState, useEffect } from 'react';
import CryptoSwap from './CryptoSwap';
import PayPage from './pages/PayPage';
import AMLPage from './pages/AMLPage';
import FontInjector from './components/ui/FontInjector';
import SpaceBg from './components/ui/SpaceBg';
import { apiGet } from './api';

function AMLStandalone() {
  const [settings, setSettings] = useState({});
  useEffect(() => { apiGet("/settings/public").then(s => setSettings(s || {})).catch(() => {}); }, []);
  return (
    <div style={{ minHeight:"100vh", background:"transparent", fontFamily:"'Outfit',-apple-system,sans-serif" }}>
      <FontInjector />
      <SpaceBg />
      <style>{`*{box-sizing:border-box;margin:0;padding:0}body{background:#030710}`}</style>
      <AMLPage siteSettings={settings} />
    </div>
  );
}

function App() {
  const path = window.location.pathname;
  const payMatch = path.match(/^\/pay\/([A-Z0-9-]+)$/i);
  if (payMatch) return <PayPage orderId={payMatch[1].toUpperCase()} />;
  if (path === '/aml' || path === '/aml/') return <AMLStandalone />;
  return <CryptoSwap />;
}

export default App;
