import { LazyMotion, domAnimation } from 'framer-motion'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { HashRouter } from 'react-router-dom'
import { App } from './App'
import './index.css'
import { lockZoom } from './core/noZoom'

if (import.meta.env.PROD) registerSW({ immediate: true })
lockZoom()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={domAnimation}>
      <HashRouter>
        <App />
      </HashRouter>
    </LazyMotion>
  </StrictMode>,
)
