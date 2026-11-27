import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { ClipboardList, LogOut, Store } from 'lucide-react'
import { demoMode, getReport, observeSession, signOut } from './api'
import { OperationsDashboard, SellerDashboard, SignInForm } from './dashboard'
import { Home } from './home'
import { reportIdValid, reportStatusText, updatedText } from './model'
import { ErrorNotice, Loading, message, useLoad } from './ui'
import './styles.css'

function Brand() {
  return <a className="brand" href="#inicio" aria-label="Mesa Caribe, inicio">
    <img src="/mesa.svg" alt="" width="39" height="39" />
    <span>Mesa <em>Caribe</em></span>
  </a>
}

function TrackReport({ initial }: { initial: string }) {
  const [id, setId] = useState(initial)
  const [error, setError] = useState('')
  const report = useLoad(() => reportIdValid(initial) ? getReport(initial) : Promise.resolve(null), [initial])

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reportIdValid(id.trim())) {
      setError('Escribe el código completo que recibiste al enviar el reporte.')
      return
    }
    setError('')
    if (id.trim() === initial) report.reload()
    else location.hash = `#reportes/${id.trim()}`
  }

  return <main className="shell page">
    <section className="auth-card">
      <div className="icon-tile"><ClipboardList /></div>
      <h1>Seguir un reporte</h1>
      <p className="muted">Consulta su estado con el código que recibiste al enviarlo.</p>
      <form className="fields" onSubmit={lookup}>
        <label>Código de seguimiento<input autoComplete="off" value={id} onChange={event => setId(event.target.value)} required /></label>
        <button className="button primary" type="submit">Consultar</button>
      </form>
      {error && <ErrorNotice text={error} />}
      {reportIdValid(initial) && report.loading && <Loading />}
      {report.error && <ErrorNotice text="No se pudo consultar el reporte." retry={report.reload} />}
      {reportIdValid(initial) && report.data === null && <p className="notice">No encontramos un reporte con ese código.</p>}
      {report.data && <div className="tracking-result">
        <div className="row-between"><strong>Estado</strong><span className="status">{reportStatusText[report.data.status]}</span></div>
        <p>Responsable: {report.data.assigned_role}</p>
        <p>Recibido {updatedText(report.data.created_at)}</p>
        {report.data.first_response_at && <p>Primera atención {updatedText(report.data.first_response_at)}</p>}
        {report.data.resolved_at && <p>Resuelto {updatedText(report.data.resolved_at)}</p>}
      </div>}
    </section>
  </main>
}

function App() {
  const [path, setPath] = useState(location.hash.slice(1) || 'inicio')
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [authError, setAuthError] = useState('')
  const isSeller = path === 'vendedor'
  const isOperations = path === 'operacion'
  const isTracking = path === 'reportes' || path.startsWith('reportes/')
  const protectedPage = isSeller || isOperations

  useEffect(() => observeSession(setSession), [])
  useEffect(() => {
    const onHash = () => setPath(location.hash.slice(1) || 'inicio')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (path === 'fin-de-semana' || path === 'rutas') {
      requestAnimationFrame(() => document.getElementById(path)?.scrollIntoView())
    } else {
      window.scrollTo(0, 0)
    }
  }, [path])

  async function logout() {
    setAuthError('')
    try {
      await signOut()
      location.hash = 'inicio'
    } catch (caught) {
      setAuthError(message(caught))
    }
  }

  return <>
    <header className="site-header">
      <div className="shell top-bar">
        <Brand />
        <nav aria-label="Navegación principal">
          <a href="#fin-de-semana" aria-current={path === 'fin-de-semana' ? 'location' : undefined}>Fin de semana</a>
          <a href="#rutas" aria-current={path === 'rutas' ? 'location' : undefined}>Rutas y ferias</a>
        </nav>
        {session && protectedPage ?
          <button className="button outline small top-cta" onClick={logout}><LogOut size={16} /> Salir</button> :
          <a className="button outline small top-cta" href="#vendedor"><Store size={16} /> <span>Panel vendedor</span></a>}
      </div>
    </header>
    {demoMode && <div className="demo-banner">Modo demo · Negocios, precios y rutas de ejemplo</div>}
    {authError && <div className="shell"><ErrorNotice text={authError} /></div>}
    {protectedPage ? (
      !demoMode && session === undefined ? <main className="shell page"><Loading /></main> :
      !demoMode && !session ? <main className="shell page"><SignInForm /></main> :
      isSeller ? <SellerDashboard key={session?.user.id ?? 'demo'} session={session ?? null} /> :
      <OperationsDashboard key={session?.user.id ?? 'demo'} session={session ?? null} />
    ) : isTracking ? <TrackReport key={path} initial={path.split('/')[1] ?? ''} /> : <Home />}
    <footer className="site-footer">
      <div className="shell footer-content"><Brand /><p>Barranquilla y Soledad, Atlántico</p>
        <nav aria-label="Enlaces al pie"><a href="#reportes">Seguir un reporte</a><a href="#operacion">Operación</a></nav>
      </div>
    </footer>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
