import { useEffect, useState } from 'react'
import { Check, Copy, LogIn, Loader2 } from 'lucide-react'
import { t } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { library, type ModelSettings } from '@/lib/library'

// Ошибка агента. Если это слетевший вход (Claude Code или Codex), вместо сырого текста — понятная фраза и кнопка «Войти»:
// сервер сам запускает вход CLI, браузер открывается на этой машине, кнопка ждёт, пока вход закончится
const signedOut = /oauth|authenticat|not logged in|log ?in|sign ?in|unauthorized|401|expired/i
const providerOf = (message: string): 'claude' | 'codex' => /codex|openai|gpt/i.test(message) ? 'codex' : 'claude'

// Codex слишком старый для выбранной модели: под красной строкой — как выйти, не уходя в настройки.
// Своя команда обновления в буфер и кнопки моделей Claude, которым Codex не нужен
const UPGRADE = 'brew upgrade --cask codex'
const outdatedCodex = (message: string) => message.includes(UPGRADE)

function OutdatedCodexFix({ message, className }: { message: string; className?: string }) {
  const [settings, setSettings] = useState<ModelSettings | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { void library.settings().then(setSettings).catch(() => {}) }, [])
  // Все модели приложения, кроме той, что сейчас назначена на разбор (она и упала). Основные — сразу, остальные за «Ещё»
  const [all, setAll] = useState(false)
  const others = (settings?.models ?? []).filter((model) => model.key !== settings?.assigned.digest)
  const options = all ? others : others.filter((model) => !model.more)
  const hidden = others.length - others.filter((model) => !model.more).length
  const choose = (key: string) => { setPicked(key); void library.setModels({ digest: key, ask: key }).catch(() => setPicked(null)) }
  const copy = () => void navigator.clipboard.writeText(UPGRADE).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  const label = options.find((model) => model.key === picked)?.label
  return (
    <div className="flex flex-col items-start gap-2">
      <p className={className ?? 'text-xs text-destructive'}>{t('Не получилось: {digestError}', { digestError: message })}</p>
      {picked ? (
        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Check className="size-3.5" />{t('Модель — {name}. Запусти действие ещё раз', { name: label ?? '' })}</span>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          {options.map((model) => (
            <Button key={model.key} variant="outline" size="sm" onClick={() => choose(model.key)}>{model.label}</Button>
          ))}
          {!all && hidden > 0 && <Button variant="ghost" size="sm" onClick={() => setAll(true)}>{t('Ещё {count}', { count: hidden })}</Button>}
          <Button variant="ghost" size="sm" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? t('Скопировано') : t('Скопировать команду обновления')}</Button>
        </div>
      )}
    </div>
  )
}

// CLI агента не найден в PATH: сырое «spawn codex ENOENT» человеку ничего не говорит
const missingCli = (message: string) => /spawn (codex|claude) ENOENT/i.exec(message)?.[1]

export function AgentError({ message, className }: { message: string; className?: string }) {
  const missing = missingCli(message)
  if (missing) return <p className={className ?? 'text-xs text-destructive'}>{t('{name} не установлен на этом компьютере. Выбери в ноде модель другого агента или установи {name}', { name: missing.toLowerCase() === 'codex' ? 'Codex' : 'Claude Code' })}</p>
  if (outdatedCodex(message)) return <OutdatedCodexFix message={message} className={className} />
  return <SignInError message={message} className={className} />
}

function SignInError({ message, className }: { message: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'waiting' | 'done'>('idle')
  const provider = providerOf(message)
  useEffect(() => {
    if (state !== 'waiting') return
    const timer = setInterval(() => { void library.signingIn().then((running) => { if (!running[provider]) setState('done') }).catch(() => {}) }, 2000)
    return () => clearInterval(timer)
  }, [state, provider])
  if (!signedOut.test(message)) return <p className={className ?? 'text-xs text-destructive'}>{t('Не получилось: {digestError}', { digestError: message })}</p>
  const name = provider === 'codex' ? 'Codex' : 'Claude'
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      <span className="text-muted-foreground">{state === 'done' ? t('Вход выполнен. Запусти действие ещё раз') : t('{name} вышел из аккаунта. Войди заново, чтобы продолжить', { name })}</span>
      {state !== 'done' && (
        <Button variant="outline" size="sm" disabled={state === 'waiting'} onClick={() => { setState('waiting'); void library.login(provider).catch(() => setState('idle')) }}>
          {state === 'waiting' ? <Loader2 className="animate-spin" /> : <LogIn />}{state === 'waiting' ? t('Жду подтверждения в браузере') : t('Войти в {name}', { name })}
        </Button>
      )}
    </div>
  )
}
