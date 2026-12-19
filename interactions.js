// Both documents receive their own input events, including when embedded.
const root = document.documentElement
document.addEventListener('keydown', () => root.setAttribute('data-keyboard',''), true)
document.addEventListener('pointerdown', () => root.removeAttribute('data-keyboard'), true)
