import { useEffect, useState, ReactNode } from 'react';

// Fase 2: quando o servidor exige login (APP_PASSWORD definida), mostra a
// tela de senha antes do aplicativo. Sem exigência, libera direto.
export default function LoginGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'open' | 'locked'>('loading');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/status')
      .then(r => r.json())
      .then(d => setState(d.authRequired && !d.authenticated ? 'locked' : 'open'))
      .catch(() => setState('open'));
  }, []);

  if (state === 'loading') return null;
  if (state === 'open') return <>{children}</>;

  const submit = async () => {
    setError('');
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (r.ok) setState('open');
    else setError('Senha incorreta. Tente de novo.');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1220', color: '#e5e7eb', fontFamily: 'system-ui, sans-serif', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 360, background: '#111827', border: '1px solid #1f2937', borderRadius: 16, padding: 28 }}>
        <h1 style={{ fontSize: 22, margin: '0 0 4px' }}>NosConformes</h1>
        <p style={{ fontSize: 13, color: '#9ca3af', margin: '0 0 20px' }}>Conformidade de Registro de Gestão — acesso restrito</p>
        <label style={{ fontSize: 12, color: '#9ca3af' }}>Senha de acesso</label>
        <input
          type="password"
          value={password}
          autoFocus
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          style={{ width: '100%', marginTop: 6, padding: '10px 12px', borderRadius: 10, border: '1px solid #374151', background: '#0b1220', color: '#e5e7eb', boxSizing: 'border-box' }}
        />
        {error && <p style={{ color: '#f87171', fontSize: 13 }}>{error}</p>}
        <button onClick={submit} style={{ width: '100%', marginTop: 16, padding: '11px 12px', borderRadius: 10, border: 'none', background: '#b91c1c', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
          Entrar
        </button>
      </div>
    </div>
  );
}
