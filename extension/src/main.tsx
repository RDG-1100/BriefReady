import { ClerkProvider } from '@clerk/chrome-extension'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <ClerkProvider
    publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
    syncHost={import.meta.env.VITE_CLERK_SYNC_HOST}
  >
    <App />
  </ClerkProvider>,
)