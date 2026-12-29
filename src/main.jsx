import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/itim'
import '@fontsource-variable/nunito'
import './styles.css'
import App from './App.jsx'
import { removeUnusedPhotos } from './lib/images.js'

removeUnusedPhotos()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
