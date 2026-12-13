import { useAuth } from '@clerk/chrome-extension'
import { useEffect, useState } from 'react'
import './App.css'

type Report = {
  projectId: string
  summary: string
  requirements: { id: string; type: 'CONFIRMED' | 'UNCLEAR' | 'MISSING'; text: string }[]
  questions: { id: string; text: string }[]
}

const sections = [
  ['CONFIRMED', 'Confirmed'],
  ['UNCLEAR', 'Unclear'],
  ['MISSING', 'Missing'],
] as const

export default function App() {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const [status, setStatus] = useState('Select text, then right-click.')
  const [report, setReport] = useState<Report | null>(null)

  useEffect(() => {
    if (!isSignedIn) return

    async function analyse() {
      const { text } = (await chrome.storage.session.get('text')) as { text?: string }
      if (!text) return

      // clear it so reopening the panel doesn't create a duplicate project
      await chrome.storage.session.remove(['text', 'url'])
      setReport(null)
      setStatus('Analysing...')

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/extension/analyse`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${await getToken()}`,
          },
          body: JSON.stringify({ text }),
        })
        const data = await res.json().catch(() => null)

        if (!res.ok || !data) {
          const message = typeof data?.error === 'string' ? data.error : data?.error?.message
          setStatus(message ?? `Request failed (${res.status})`)
          return
        }

        setReport(data)
        setStatus('')
      } catch {
        setStatus('Could not reach BriefReady. Check your connection.')
      }
    }

    analyse()
    chrome.storage.session.onChanged.addListener(analyse)
    return () => chrome.storage.session.onChanged.removeListener(analyse)
  }, [isSignedIn, getToken])

  const loading = !isLoaded || status === 'Analysing...'

  return (
    <>
      <header>
        <span className="mark" />
        <h1>BriefReady</h1>
      </header>

      <main>
        {!isLoaded || !isSignedIn || status ? (
          <div className="notice" role="status">
            {loading && <div className="spinner" />}
            {!isLoaded ? 'Loading...' : !isSignedIn ? 'Sign in on BriefReady, then reopen this panel.' : status}
          </div>
        ) : null}

        {isSignedIn && report && (
          <>
            <div className="tally">
              {sections.map(([type, title]) => (
                <div key={type} className={type.toLowerCase()}>
                  <strong>{report.requirements.filter((r) => r.type === type).length}</strong>
                  {title}
                </div>
              ))}
            </div>

            <section>
              <h2>Summary</h2>
              <p>{report.summary}</p>
            </section>

            {sections.map(([type, title]) => {
              const items = report.requirements.filter((r) => r.type === type)
              if (!items.length) return null
              return (
                <section key={type} className={type.toLowerCase()}>
                  <h2>{title}</h2>
                  <ul>{items.map((r) => <li key={r.id}>{r.text}</li>)}</ul>
                </section>
              )
            })}

            {report.questions.length > 0 && (
              <section className="questions">
                <h2>Questions for the client</h2>
                <ul>{report.questions.map((q) => <li key={q.id}>{q.text}</li>)}</ul>
              </section>
            )}
          </>
        )}
      </main>

      {isSignedIn && report && (
        <footer>
          <a
            className="button"
            href={`${import.meta.env.VITE_APP_URL}/projects/${report.projectId}/brief`}
            target="_blank"
            rel="noreferrer"
          >
            Open full report
          </a>
        </footer>
      )}
    </>
  )
}