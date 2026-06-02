import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import DevDiary from './DevDiary.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DevDiary />
  </StrictMode>,
)
