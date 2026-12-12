import { useAuth } from '@clerk/chrome-extension'
import { useEffect, useState } from 'react'

export default function App() {
  const { isLoaded, isSignedIn, getToken } = useAuth()
  const [result, setResult] = useState('Select text, then right-click.')

  useEffect(() => {
    if (!isSignedIn) return

    async function analyse() {
      const { text, url } = await chrome.storage.session.get(['text', 'url'])
      if (!text) return
      setResult('Loading...')
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/extension/analyse`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${await getToken()}`,
          },
          body: JSON.stringify({ text, sourceUrl: url, source: 'extension' }),
        })
        setResult(`${res.status}\n${await res.text()}`)
      } catch (err) {
        setResult(String(err))
      }
    }

    analyse()
    chrome.storage.session.onChanged.addListener(analyse)
    return () => chrome.storage.session.onChanged.removeListener(analyse)
  }, [isSignedIn, getToken])

  if (!isLoaded) return <p>Loading...</p>
  if (!isSignedIn) return <p>Sign in on BriefReady, then reopen this panel.</p>
  return <pre style={{ whiteSpace: 'pre-wrap' }}>{result}</pre>
}