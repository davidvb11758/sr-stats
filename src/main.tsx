import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { requestPersistence } from './db'
import './style.css'

// Loads a new version as soon as one is found, instead of on a later refresh.
registerSW({ immediate: true })
requestPersistence()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
