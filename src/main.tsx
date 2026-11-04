import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import HomePage from './pages/HomePage'

// Solo en desarrollo: en producción Vite reemplaza DEV por false y el chunk no se genera.
const StyleGuidePage = import.meta.env.DEV
  ? lazy(() => import('./pages/StyleGuidePage'))
  : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {StyleGuidePage && (
          <Route
            path="/guia-de-estilo"
            element={
              <Suspense fallback={null}>
                <StyleGuidePage />
              </Suspense>
            }
          />
        )}
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
