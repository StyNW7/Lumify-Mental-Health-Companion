import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  BookmarkCheck,
  Ear,
  Headphones,
  LifeBuoy,
  Lock,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { api, ApiError } from '../../api/client'
import type { Session, Draft, SaveSelection } from '../../api/schema'
import {
  canListen,
  canSpeak,
  endConversation,
  listen,
  sendTurn,
  speak,
  startConversation,
  stopSpeaking,
} from '../../api/chat'
import type { ChatMessage } from '../../api/chat'
import { VoiceOrb } from '../../components/voice/VoiceOrb'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/Feedback'
import { LumifyBear, type BearPose } from '../../components/ui/LumifyBear'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import { moodByValue, moodScale } from '../../lib/mood'
import { RemoteState } from './shared'
import { useRemote, date } from './state'
import { useLang, currentLang } from '../../i18n'
import type { Text } from '../../i18n'

type Phase = 'idle' | 'starting' | 'ready' | 'listening' | 'thinking' | 'speaking' | 'ending'

const starters: Text[] = [
  { en: 'I feel overwhelmed by deadlines', id: 'Aku kewalahan dengan deadline' },
  { en: 'I can’t sleep, my mind won’t stop', id: 'Aku susah tidur, pikiranku nggak berhenti' },
  { en: 'I just want to vent for a bit', id: 'Aku cuma mau curhat sebentar' },
  { en: 'Help me calm down', id: 'Bantu aku tenang' },
]

function problem(error: unknown) {
  const id = currentLang() === 'id'
  if (error instanceof ApiError && error.status === 503)
    return id
      ? 'Lumify belum bisa membalas sekarang. Coba lagi sebentar lagi.'
      : 'Lumify cannot reply right now. Please try again in a moment.'
  return error instanceof Error ? error.message : id ? 'Terjadi kesalahan. Coba lagi.' : 'Something went wrong. Please try again.'
}

function needsEnglish(error: unknown) {
  return error instanceof ApiError && error.status === 403 && /language|english/i.test(error.message)
}

export function ConversationPage() {
  const remote = useRemote<Session[]>('/v1/sessions', true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [mode, setMode] = useState<'personal' | 'private'>('personal')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  // When the reply service is down, offer other ways to feel better right away.
  const [unavailable, setUnavailable] = useState(false)
  const fail = (err: unknown) => {
    setUnavailable(err instanceof ApiError && err.status === 503)
    setError(problem(err))
  }
  const [notice, setNotice] = useState('')
  const [safety, setSafety] = useState(false)
  const [voiceReplies, setVoiceReplies] = useState(canSpeak())
  const [handsFree, setHandsFree] = useState(false)
  const [reviewId, setReviewId] = useState<string | null>(null)
  const [justEnded, setJustEnded] = useState<string | null>(null)
  const session = useRef<string | null>(null)
  const listening = useRef<ReturnType<typeof listen> | null>(null)
  const thread = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const history = useRef<ChatMessage[]>([])
  const micSupported = canListen()
  const speakSupported = canSpeak()
  const { t, setLang } = useLang()
  const [english, setEnglish] = useState(false)

  const pending = (remote.value ?? []).filter((s) => s.state === 'review')

  function switchToEnglish() {
    setLang('en')
    setEnglish(false)
    setError('')
    setNotice('Language set to English. You can start talking now.')
  }

  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: 'smooth' })
  }, [messages, draft, phase])
  useEffect(
    () => () => {
      listening.current?.abort()
      stopSpeaking()
    },
    [],
  )
  // Grow the composer with its text, up to a limit.
  useEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(160, el.scrollHeight)}px`
  }, [draft])

  const active = phase !== 'idle'
  const busy = phase === 'thinking' || phase === 'ending' || phase === 'starting'

  async function ensureSession() {
    if (session.current) return session.current
    setPhase('starting')
    const started = await startConversation(mode)
    session.current = started.session_id
    return started.session_id
  }

  async function submit(text: string) {
    const clean = text.trim()
    if (!clean) {
      setPhase(session.current ? 'ready' : 'idle')
      return
    }
    setError('')
    setNotice('')
    setJustEnded(null)
    setDraft('')
    const before = history.current
    try {
      const id = await ensureSession()
      history.current = [...before, { role: 'user', text: clean }]
      setMessages(history.current)
      setPhase('thinking')
      const turn = await sendTurn(id, clean, before)
      history.current = [...history.current, { role: 'assistant', text: turn.reply }]
      setMessages(history.current)
      if (turn.mode === 'safety') setSafety(true)
      if (voiceReplies) {
        setPhase('speaking')
        await speak(turn.reply)
      }
      setPhase('ready')
      if (handsFree && micSupported && turn.mode !== 'safety') void startListening()
    } catch (err) {
      // Nothing was stored; give the words back so they can be sent again.
      history.current = before
      setMessages(before)
      setDraft(clean)
      if (needsEnglish(err)) setEnglish(true)
      fail(err)
      setPhase(session.current ? 'ready' : 'idle')
    }
  }

  async function startListening() {
    stopSpeaking()
    setError('')
    try {
      const handle = listen(setDraft)
      listening.current = handle
      setPhase('listening')
      const heard = await handle.done
      listening.current = null
      await submit(heard)
    } catch (err) {
      listening.current = null
      fail(err)
      setPhase(session.current ? 'ready' : 'idle')
    }
  }

  function onType(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    void submit(draft)
  }

  async function finish() {
    listening.current?.abort()
    stopSpeaking()
    const id = session.current
    if (!id) return reset('')
    setPhase('ending')
    try {
      const ended = await endConversation(id, history.current)
      reset(ended.draft_ready ? '' : t('Conversation ended. Nothing was saved.', 'Percakapan selesai. Tidak ada yang disimpan.'))
      if (ended.draft_ready) {
        setJustEnded(id)
        setReviewId(id)
      }
      remote.reload()
    } catch (err) {
      fail(err)
      setPhase('ready')
    }
  }

  function reset(message: string) {
    listening.current?.abort()
    stopSpeaking()
    session.current = null
    history.current = []
    setMessages([])
    setDraft('')
    setSafety(false)
    setPhase('idle')
    setNotice(message)
  }

  const status =
    phase === 'listening'
      ? t('Listening… speak naturally', 'Mendengarkan… bicaralah dengan santai')
      : phase === 'thinking'
        ? t('Lumify is thinking…', 'Lumify sedang berpikir…')
        : phase === 'speaking'
          ? t('Lumify is speaking', 'Lumify sedang berbicara')
          : phase === 'starting'
            ? t('Starting…', 'Memulai…')
            : phase === 'ending'
              ? t('Writing your reflection…', 'Menuliskan refleksimu…')
              : active
                ? t('Here with you', 'Ada di sini bersamamu')
                : t('Ready when you are', 'Siap kapan pun kamu siap')

  return (
    <>
      <PageHeader
        title={t('Talk to Lumify', 'Ngobrol dengan Lumify')}
        description={t(
          'A safe space to talk, any time. Type or speak in Bahasa Indonesia or English. Lumify listens without judging.',
          'Ruang aman untuk bercerita, kapan saja. Ketik atau bicara dalam Bahasa Indonesia atau Inggris. Lumify mendengarkan tanpa menghakimi.',
        )}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        {/* Chat */}
        <Card padding="none" className="flex h-[min(760px,calc(100vh-220px))] min-h-[560px] flex-col overflow-hidden">
          {/* Chat header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-cream">
                <LumifyBear pose="front" className="w-8" />
                <span
                  className={cn(
                    'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface',
                    phase === 'listening' ? 'bg-terracotta' : busy ? 'bg-amber' : 'bg-sage',
                  )}
                  aria-hidden="true"
                />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-brown-dark">Lumify</p>
                <p role="status" className="text-xs text-ink-muted">
                  {status}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {speakSupported ? (
                <HeaderToggle
                  on={voiceReplies}
                  label={voiceReplies ? t('Voice replies on', 'Balasan suara aktif') : t('Voice replies off', 'Balasan suara mati')}
                  onClick={() => {
                    if (voiceReplies) stopSpeaking()
                    setVoiceReplies(!voiceReplies)
                  }}
                >
                  {voiceReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </HeaderToggle>
              ) : null}
              {micSupported ? (
                <HeaderToggle
                  on={handsFree}
                  label={handsFree ? t('Hands-free on: Lumify listens again after replying', 'Tanpa tangan aktif: Lumify mendengar lagi setelah membalas') : t('Hands-free off', 'Tanpa tangan mati')}
                  onClick={() => setHandsFree(!handsFree)}
                >
                  <Headphones className="h-4 w-4" />
                </HeaderToggle>
              ) : null}
              {active ? (
                <>
                  <Button size="sm" variant="ghost" onClick={() => reset(t('Chat cleared. Nothing was saved.', 'Obrolan dihapus. Tidak ada yang disimpan.'))}>
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{t('Discard', 'Buang')}</span>
                  </Button>
                  <Button size="sm" variant="dark" disabled={phase === 'ending' || messages.length === 0} onClick={() => void finish()}>
                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    {t('End chat', 'Akhiri')}
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          {safety ? (
            <div className="border-b border-terracotta/25 bg-terracotta-soft px-5 py-3.5 text-sm text-terracotta-dark">
              <p className="font-semibold">{t('You deserve support from a real person right now.', 'Kamu layak mendapat dukungan dari orang nyata saat ini.')}</p>
              <p className="mt-0.5">
                {t('If you might be in danger, call 112. You can also reach SEJIWA on 119 ext. 8.', 'Jika kamu mungkin dalam bahaya, hubungi 112. Kamu juga bisa menghubungi SEJIWA di 119 ext. 8.')}{' '}
                <Link to="/app/user/sos" className="inline-flex items-center gap-1 font-semibold underline underline-offset-4">
                  <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Open SOS help', 'Buka bantuan SOS')}
                </Link>
              </p>
            </div>
          ) : null}

          {/* Messages */}
          <div ref={thread} className="dot-grid flex-1 space-y-4 overflow-y-auto bg-cream-tint/40 px-4 py-6 sm:px-6" aria-live="polite">
            {messages.length === 0 && phase !== 'listening' ? (
              <div className="flex min-h-full flex-col items-center justify-center gap-5 text-center">
                <VoiceOrb size={132} safetyMode={safety} state={busy ? 'thinking' : 'idle'} className="shrink-0" />
                <div>
                  <h2 className="text-xl font-semibold tracking-headline text-brown-dark">
                    {t('How are you, really?', 'Apa kabarmu, yang sebenarnya?')}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-secondary">
                    {t(
                      'Start typing, tap the mic, or pick one of these to begin.',
                      'Mulai mengetik, ketuk mikrofon, atau pilih salah satu untuk memulai.',
                    )}
                  </p>
                </div>
                <div className="flex max-w-xl flex-wrap justify-center gap-2">
                  {starters.map((s) => (
                    <button
                      key={s.en}
                      type="button"
                      disabled={busy}
                      onClick={() => void submit(t(s))}
                      className="rounded-full border border-line bg-surface px-3.5 py-2 text-sm text-brown-dark shadow-card transition hover:-translate-y-px hover:border-apricot-300 hover:shadow-soft disabled:opacity-50"
                    >
                      {t(s)}
                    </button>
                  ))}
                </div>
                {justEnded ? (
                  <button
                    type="button"
                    onClick={() => setReviewId(justEnded)}
                    className="inline-flex items-center gap-2 rounded-2xl border border-apricot-200 bg-apricot-50 px-4 py-2.5 text-sm font-semibold text-apricot-800 transition hover:shadow-soft"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {t('Your reflection is ready. Review it', 'Refleksimu sudah siap. Tinjau sekarang')}
                  </button>
                ) : null}
              </div>
            ) : null}

            {messages.map((m, i) =>
              m.role === 'assistant' ? (
                <div key={i} className="flex max-w-[88%] items-end gap-2.5">
                  <span className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cream">
                    <LumifyBear pose="front" className="w-6" />
                  </span>
                  <p className="whitespace-pre-wrap rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed text-brown-dark shadow-card">
                    {m.text}
                  </p>
                </div>
              ) : (
                <div key={i} className="ml-auto flex max-w-[85%] justify-end">
                  <p className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-brown-600 to-brown-800 px-4 py-3 text-[15px] leading-relaxed text-cream shadow-card">
                    {m.text}
                  </p>
                </div>
              ),
            )}
            {phase === 'listening' ? (
              <div className="ml-auto flex max-w-[85%] items-center justify-end gap-3">
                <p className="rounded-2xl rounded-br-md border border-dashed border-brown-300 bg-surface/70 px-4 py-3 text-[15px] italic text-brown">
                  {draft || t('Listening…', 'Mendengarkan…')}
                </p>
              </div>
            ) : null}
            {phase === 'thinking' ? (
              <div className="flex items-end gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cream">
                  <LumifyBear pose="thinking" className="w-6" />
                </span>
                <p className="flex gap-1 rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3.5 shadow-card" aria-label={t('Lumify is typing', 'Lumify sedang mengetik')}>
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-apricot" style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </p>
              </div>
            ) : null}
          </div>

          {/* Composer */}
          <div className="border-t border-line bg-surface p-3 sm:p-4">
            {error || notice || english ? (
              <div className="mb-3 space-y-2">
                {error ? (
                  <p role="alert" className="rounded-xl bg-terracotta-soft px-3 py-2 text-sm text-terracotta-dark">
                    {error}
                  </p>
                ) : null}
                {error && unavailable ? (
                  <div className="rounded-xl border border-line bg-cream-tint px-3 py-2.5">
                    <p className="text-xs font-medium text-ink-secondary">
                      {t('While you wait, these can help right now:', 'Sambil menunggu, ini bisa membantu sekarang:')}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[
                        { to: '/app/user/toolkit/breathe', label: t('Breathe for 1 minute', 'Bernapas 1 menit') },
                        { to: '/app/user/journal?write=1', label: t('Write it in your journal', 'Tulis di jurnal') },
                        { to: '/app/user/circle', label: t('Reach someone you trust', 'Hubungi orang terpercaya') },
                      ].map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-brown-dark transition hover:-translate-y-px hover:border-apricot-300"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
                {notice ? (
                  <p role="status" className="rounded-xl bg-sage-soft px-3 py-2 text-sm text-sage-deep">
                    {notice}
                  </p>
                ) : null}
                {english ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream px-3 py-2">
                    <p className="text-sm text-brown-dark">{t('This server can only talk in English right now.', 'Server ini saat ini hanya bisa bercakap dalam Bahasa Inggris.')}</p>
                    <Button type="button" size="sm" onClick={switchToEnglish}>
                      {t('Switch to English', 'Ganti ke Bahasa Inggris')}
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
            <form onSubmit={onType} className="flex items-end gap-2">
              <label className="sr-only" htmlFor="chat-input">
                {t('Message', 'Pesan')}
              </label>
              <textarea
                id="chat-input"
                ref={input}
                rows={1}
                value={phase === 'listening' ? '' : draft}
                disabled={phase === 'listening' || phase === 'ending'}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) onType(e)
                }}
                placeholder={micSupported ? t('Type a message, or tap the mic to talk…', 'Ketik pesan, atau ketuk mikrofon untuk bicara…') : t('Type your message…', 'Ketik pesanmu…')}
                maxLength={2000}
                className="min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-cream-tint/60 px-4 py-3 text-[15px] text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/20"
              />
              {micSupported ? (
                phase === 'listening' ? (
                  <button
                    type="button"
                    aria-label={t('Stop listening', 'Berhenti mendengarkan')}
                    onClick={() => listening.current?.stop()}
                    className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-terracotta text-white shadow-soft"
                  >
                    <span className="absolute inset-0 animate-ring-out rounded-2xl bg-terracotta/50" aria-hidden="true" />
                    <MicOff className="relative h-5 w-5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={t('Talk', 'Bicara')}
                    disabled={busy}
                    onClick={() => void startListening()}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-brown-dark transition hover:border-apricot-300 hover:text-apricot-700 disabled:opacity-50"
                  >
                    <Mic className="h-5 w-5" />
                  </button>
                )
              ) : null}
              <button
                type="submit"
                aria-label={t('Send', 'Kirim')}
                disabled={!draft.trim() || phase === 'listening' || busy}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-apricot-400 to-apricot text-white shadow-apricot-glow transition hover:brightness-105 disabled:opacity-40 disabled:shadow-none"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div role="radiogroup" aria-label={t('Conversation mode', 'Mode percakapan')} className="inline-flex rounded-xl bg-muted p-0.5">
                {(['personal', 'private'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    disabled={active}
                    title={
                      m === 'personal'
                        ? t('Lumify may use memories you approved, so replies feel more personal.', 'Lumify boleh memakai memori yang kamu setujui agar balasan terasa lebih personal.')
                        : t('Lumify uses nothing from before. Best for something sensitive.', 'Lumify tidak memakai apa pun dari sebelumnya. Cocok untuk hal sensitif.')
                    }
                    onClick={() => setMode(m)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed',
                      mode === m ? 'bg-surface text-brown-dark shadow-card' : 'text-ink-muted hover:text-brown-dark',
                    )}
                  >
                    {m === 'personal' ? <UserRound className="h-3 w-3" aria-hidden="true" /> : <Lock className="h-3 w-3" aria-hidden="true" />}
                    {m === 'personal' ? t('Personal', 'Personal') : t('Private', 'Privat')}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-ink-muted">
                {mode === 'personal'
                  ? t('Uses memories you approved', 'Memakai memori yang kamu setujui')
                  : t('Uses nothing from before', 'Tidak memakai riwayat apa pun')}
                {' · '}
                {t('Nothing is saved unless you choose', 'Tidak ada yang tersimpan tanpa pilihanmu')}
              </p>
            </div>
          </div>
        </Card>

        {/* Side */}
        <aside className="space-y-5">
          <Card padding="lg" className="bg-gradient-to-b from-cream to-surface">
            <h2 className="font-serif text-xl text-brown-dark">{t('Here is how it goes', 'Begini alurnya')}</h2>
            <ol className="mt-4">
              {(
                [
                  {
                    pose: 'wave',
                    title: t('Just say what is on your mind', 'Ceritakan saja yang ada di pikiranmu'),
                    text: t('Type it or say it out loud. I will listen before I say anything.', 'Ketik atau ucapkan. Aku akan mendengarkan dulu sebelum bicara.'),
                  },
                  {
                    pose: 'reading',
                    title: t('When you are done, I write it down', 'Setelah selesai, aku mencatatnya'),
                    text: t('A few lines that sum up what you shared, so you can look back on it.', 'Beberapa baris yang merangkum ceritamu, supaya bisa kamu lihat lagi nanti.'),
                  },
                  {
                    pose: 'love',
                    title: t('Keep it, or let it go', 'Simpan, atau lepaskan'),
                    text: t('Save it to your journal or mood history. Or do not. Both are fine.', 'Simpan ke jurnal atau riwayat mood. Atau tidak usah. Dua-duanya tidak apa-apa.'),
                  },
                ] as { pose: BearPose; title: string; text: string }[]
              ).map((step, i, all) => (
                <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < all.length - 1 ? (
                    <span className="absolute bottom-0 left-[34px] top-[78px] border-l-2 border-dotted border-apricot-300" aria-hidden="true" />
                  ) : null}
                  <div className="flex h-[76px] w-[68px] shrink-0 items-end justify-center">
                    <LumifyBear pose={step.pose} scale={0.3} />
                  </div>
                  <div className="min-w-0 pt-2">
                    <p className="font-serif text-[17px] leading-snug text-brown-dark">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card padding="lg">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-brown-dark">{t('Reflections to review', 'Refleksi untuk ditinjau')}</h2>
              {pending.length ? (
                <span className="rounded-full bg-apricot px-2 py-0.5 text-xs font-semibold text-white tabular">{pending.length}</span>
              ) : null}
            </div>
            <div className="mt-3">
              <RemoteState remote={remote} />
              {remote.value && pending.length === 0 ? (
                <p className="rounded-2xl bg-cream/70 p-4 text-sm leading-relaxed text-ink-secondary">
                  {t('All caught up. When you end a chat, its reflection waits here for a few days.', 'Semua sudah ditinjau. Saat kamu mengakhiri obrolan, refleksinya menunggu di sini selama beberapa hari.')}
                </p>
              ) : null}
              <ul className="space-y-2">
                {pending.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setReviewId(s.id)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition hover:border-apricot-300 hover:shadow-soft"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-apricot-50 text-apricot-700">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-brown-dark">{date(s.started_at)}</span>
                        {s.draft_expires_at ? (
                          <span className="block text-xs text-ink-muted">
                            {t('Expires', 'Kedaluwarsa')} {date(s.draft_expires_at)}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-xs font-semibold text-brown">{t('Review', 'Tinjau')}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card padding="lg" tone="cream">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sage-deep" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-brown-dark">{t('Lumify is a companion, not a therapist', 'Lumify adalah teman, bukan terapis')}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {t('If things feel too heavy, real people can help.', 'Jika terasa terlalu berat, ada orang nyata yang bisa membantu.')}{' '}
                  <Link to="/app/user/sos" className="font-semibold text-terracotta-dark underline underline-offset-2">
                    {t('SOS & safety plan', 'SOS & rencana keselamatan')}
                  </Link>
                </p>
              </div>
            </div>
          </Card>
          {!micSupported ? (
            <p className="flex items-start gap-2 px-1 text-xs text-ink-muted">
              <Ear className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t('Voice input needs Chrome, Edge or Safari. Typing works everywhere.', 'Input suara butuh Chrome, Edge, atau Safari. Mengetik bisa di mana saja.')}
            </p>
          ) : null}
        </aside>
      </div>

      <Modal
        open={!!reviewId}
        onClose={() => setReviewId(null)}
        title={t('Your reflection', 'Refleksimu')}
        description={t('Lumify summarised your chat. Choose what to keep; the rest is deleted.', 'Lumify merangkum obrolanmu. Pilih yang ingin disimpan; sisanya dihapus.')}
        size="lg"
      >
        {reviewId ? (
          <ReviewDraft
            sessionId={reviewId}
            onDone={() => {
              setReviewId(null)
              setJustEnded(null)
              remote.reload()
            }}
          />
        ) : null}
      </Modal>
    </>
  )
}

function HeaderToggle({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-xl border transition',
        on ? 'border-apricot-300 bg-apricot-50 text-apricot-700' : 'border-line text-ink-muted hover:text-brown-dark',
      )}
    >
      {children}
    </button>
  )
}

function ReviewDraft({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const remote = useRemote<Draft>(`/v1/sessions/${sessionId}/draft`)
  return (
    <>
      <RemoteState remote={remote} />
      {remote.value ? <DraftForm draft={remote.value} onDone={onDone} /> : null}
    </>
  )
}

function DraftForm({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const { t } = useLang()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [selection, setSelection] = useState<SaveSelection>({
    version: draft.version,
    save_journal: true,
    save_mood: draft.mood !== 'unknown',
    mood: draft.mood,
    memory_candidate_ids: [],
  })

  async function run(work: () => Promise<unknown>, message: string) {
    setBusy(true)
    setError('')
    try {
      await work()
      toast(message, { tone: 'success' })
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
      setBusy(false)
    }
  }

  const nothing = !selection.save_journal && !selection.save_mood && selection.memory_candidate_ids.length === 0

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        void run(
          () => api(`/v1/sessions/${draft.session_id}/save`, { method: 'POST', body: selection }),
          t('Saved. Thank you for sharing.', 'Tersimpan. Terima kasih sudah bercerita.'),
        )
      }}
    >
      <div className="rounded-3xl border border-line bg-cream-tint p-5">
        <h3 className="font-serif text-2xl text-brown-dark">{draft.topic}</h3>
        <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{draft.reflection}</p>
        {draft.insights?.length ? (
          <ul className="mt-3 space-y-1 text-sm text-ink-secondary">
            {draft.insights.map((s, i) => (
              <li key={i}>• {s}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold text-brown-dark">{t('What would you like to keep?', 'Apa yang ingin kamu simpan?')}</legend>
        <KeepOption
          checked={selection.save_journal}
          onChange={(v) => setSelection({ ...selection, save_journal: v })}
          title={t('Save as a journal entry', 'Simpan sebagai jurnal')}
          text={t('You can edit it later in your journal.', 'Bisa kamu ubah nanti di jurnal.')}
        />
        <KeepOption
          checked={selection.save_mood}
          onChange={(v) => setSelection({ ...selection, save_mood: v })}
          title={t('Add to my mood history', 'Tambahkan ke riwayat mood')}
          text={t('Lumify’s guess is below. Change it if it feels wrong.', 'Tebakan Lumify ada di bawah. Ubah jika kurang tepat.')}
        />
        {selection.save_mood ? (
          <div className="flex flex-wrap gap-2 pl-9">
            {moodScale.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={selection.mood === m.value}
                onClick={() => setSelection({ ...selection, mood: m.value })}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition',
                  selection.mood === m.value ? 'border-transparent text-white' : 'border-line text-ink-secondary hover:border-line-strong',
                )}
                style={selection.mood === m.value ? { background: m.color } : undefined}
              >
                <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden="true" />
                {t(moodByValue[m.value].label)}
              </button>
            ))}
          </div>
        ) : null}
        {draft.memories?.length ? (
          <div className="rounded-2xl border border-line p-4">
            <p className="text-sm font-semibold text-brown-dark">{t('Things Lumify could remember', 'Hal yang bisa diingat Lumify')}</p>
            <p className="text-xs text-ink-muted">{t('Only the ones you tick are kept.', 'Hanya yang kamu centang yang disimpan.')}</p>
            <div className="mt-3 space-y-2">
              {draft.memories.map((m) => (
                <label key={m.id} className="flex items-start gap-3 text-sm text-brown-dark">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[#D4954D]"
                    checked={selection.memory_candidate_ids.includes(m.id)}
                    onChange={(e) =>
                      setSelection({
                        ...selection,
                        memory_candidate_ids: e.target.checked
                          ? [...selection.memory_candidate_ids, m.id]
                          : selection.memory_candidate_ids.filter((id) => id !== m.id),
                      })
                    }
                  />
                  {m.text}
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </fieldset>

      <p className="text-xs text-ink-muted">
        {t('This reflection expires', 'Refleksi ini kedaluwarsa')} {date(draft.expires_at)}.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-terracotta-dark">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() =>
            void run(
              () => api(`/v1/sessions/${draft.session_id}/draft`, { method: 'DELETE' }),
              t('Let go. Nothing was saved.', 'Dilepaskan. Tidak ada yang disimpan.'),
            )
          }
        >
          {t('Let it go (delete)', 'Lepaskan (hapus)')}
        </Button>
        <Button type="submit" loading={busy} disabled={nothing}>
          {t('Save my choices', 'Simpan pilihanku')}
        </Button>
      </div>
    </form>
  )
}

function KeepOption({ checked, onChange, title, text }: { checked: boolean; onChange: (v: boolean) => void; title: string; text: string }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition',
        checked ? 'border-apricot-300 bg-apricot-50' : 'border-line hover:border-line-strong',
      )}
    >
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#D4954D]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-semibold text-brown-dark">{title}</span>
        <span className="block text-xs text-ink-secondary">{text}</span>
      </span>
    </label>
  )
}
