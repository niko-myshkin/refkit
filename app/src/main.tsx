import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import './index.css'
import './fonts.css'
import App from './App.tsx'
import { ThumbPage } from './components/thumb-page.tsx'
import { SANDBOX, SNAPSHOT } from './lib/library.ts'

// Снимок для публикации: ставим признак, по нему index.css прячет всё, что меняет данные (сайдбар, вставка нод, перезапуск, нижняя панель)
if (SNAPSHOT) document.documentElement.dataset.snapshot = '1'

// ?thumb=<id> — страница для снимка превью холста (её открывает сервер), без приложения
const thumbId = new URLSearchParams(window.location.search).get('thumb')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* «Уменьшить движение» в системе — framer-motion убирает перемещение и масштаб, прозрачность оставляет */}
    <MotionConfig reducedMotion="user">
      {thumbId ? <ThumbPage id={thumbId} /> : <App />}
      {/* Песочница на сайте: одна тихая строка, что это демо и куда идти за настоящим */}
      {SANDBOX && !thumbId && <p className="pointer-events-auto fixed right-4 bottom-4 z-50 rounded-full bg-card/90 px-3 py-1.5 text-xs text-muted-foreground shadow-sm ring-1 ring-foreground/10 backdrop-blur">Demo<span className="max-lg:hidden"> · edits stay in this tab, runs replay recorded results</span> · <a className="text-foreground underline-offset-2 hover:underline" href="https://github.com/niko-myshkin/refkit" target="_blank" rel="noreferrer">Get Refkit</a></p>}
    </MotionConfig>
  </StrictMode>,
)
