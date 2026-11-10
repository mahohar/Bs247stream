import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)

// App-open splash ko thodi der animation dikha kar hatao
const splash = document.getElementById('boot-splash')
if (splash) {
  const started = Date.now()
  const hide = () => {
    splash.classList.add('boot-out')
    window.setTimeout(() => splash.remove(), 500)
  }
  const finish = () => window.setTimeout(hide, Math.max(0, 1200 - (Date.now() - started)))
  if (document.readyState === 'complete') finish()
  else window.addEventListener('load', finish, { once: true })
  // Safety: load event kabhi na aaye to bhi splash hatega
  window.setTimeout(() => {
    if (document.getElementById('boot-splash')) hide()
  }, 5000)
}

// PWA hata diya — purane browsers me pada service worker / cache saaf karo
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {})
  if (window.caches) caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {})
}