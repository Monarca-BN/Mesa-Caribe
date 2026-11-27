import { useCallback, useEffect, useRef, useState } from 'react'
import type { DependencyList, ReactNode } from 'react'
import { AlertCircle, LoaderCircle, X } from 'lucide-react'
import { useLocale } from './locale'

export function message(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message)
  return 'Ocurrió un error. Intenta de nuevo.'
}

export function useLoad<T>(loader: () => Promise<T>, dependencies: DependencyList) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    setState({ loading: true })
    loader().then(
      data => { if (active) setState({ data, loading: false }) },
      error => { if (active) setState({ error: message(error), loading: false }) },
    )
    return () => { active = false }
  }, [...dependencies, revision])
  const reload = useCallback(() => setRevision(value => value + 1), [])
  return { ...state, reload }
}

export function Loading({ children }: { children?: ReactNode }) {
  const { t } = useLocale()
  return <div className="notice" role="status"><LoaderCircle className="spin" size={18} />{children ?? t('Cargando…')}</div>
}

export function ErrorNotice({ text, retry }: { text: string; retry?: () => void }) {
  const { errorText, t } = useLocale()
  return <div className="notice error" role="alert">
    <AlertCircle size={19} /> <span>{errorText(text)}</span>{retry && <button className="text-action" onClick={retry}>{t('Reintentar')}</button>}
  </div>
}

export function Modal({ title, onClose, children, wide = false, className = '' }: {
  title: string; onClose: () => void; children: ReactNode; wide?: boolean; className?: string
}) {
  const { t } = useLocale()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} className={`dialog ${wide ? 'dialog-wide' : ''} ${className}`} aria-label={title}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === ref.current) onClose() }}>
    <article className="dialog-content">
      <button className="icon-button dialog-close" onClick={onClose} aria-label={t('Cerrar')}><X size={21} /></button>
      {children}
    </article>
  </dialog>
}
