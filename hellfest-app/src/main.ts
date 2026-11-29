import { mount } from 'svelte'
import './app.css'
import App from './App.svelte'

// Recharge automatiquement lorsqu'une nouvelle version du service worker PWA prend le relais
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let recharge = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recharge) return
    recharge = true
    location.reload()
  })
}

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
