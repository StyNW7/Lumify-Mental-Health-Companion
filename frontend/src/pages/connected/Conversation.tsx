import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { LifeBuoy, Mic, MicOff, Send, Square, Volume2, VolumeX } from 'lucide-react'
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
import { LumifyBear } from '../../components/ui/LumifyBear'
import { cn } from '../../lib/cn'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words, moods } from './state'
import { SafetyPlanPanel } from './Account'
import { useLang, currentLang } from '../../i18n'

type Phase = 'idle' | 'starting' | 'ready' | 'listening' | 'thinking' | 'speaking' | 'ending'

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
  const [notice, setNotice] = useState('')
  const [safety, setSafety] = useState(false)
  const [voiceReplies, setVoiceReplies] = useState(canSpeak())
  const [handsFree, setHandsFree] = useState(false)
  const session = useRef<string | null>(null)
  const listening = useRef<ReturnType<typeof listen> | null>(null)
  const thread = useRef<HTMLDivElement>(null)
  const history = useRef<ChatMessage[]>([])
  const micSupported = canListen()
  const { t, setLang } = useLang()
  const [english, setEnglish] = useState(false)

  function switchToEnglish() {
    setLang('en')
    setEnglish(false)
    setError('')
    setNotice('Language set to English. You can start talking now.')
  }

  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight, behavior: 'smooth' })
  }, [messages, draft])
  useEffect(
    () => () => {
      listening.current?.abort()
      stopSpeaking()
    },
    [],
  )

  const active = phase !== 'idle'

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
      setError(problem(err))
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
      setError(problem(err))
      setPhase(session.current ? 'ready' : 'idle')
    }
  }

  function onType(event: FormEvent) {
    event.preventDefault()
    if (phase === 'thinking' || phase === 'ending' || phase === 'starting') return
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
      reset(
        ended.draft_ready
          ? t('Your reflection is ready to review. Nothing is saved until you choose.', 'Refleksimu siap ditinjau. Tidak ada yang disimpan sampai kamu memilih.')
          : t('Conversation ended. Nothing was saved.', 'Percakapan selesai. Tidak ada yang disimpan.'),
      )
      remote.reload()
    } catch (err) {
      setError(problem(err))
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

  return (
    <Screen
      title={t('Talk to Lumify', 'Ngobrol dengan Lumify')}
      description={t(
        'Speak or type, in English or Bahasa Indonesia. Lumify replies with care, and nothing is saved until you review it.',
        'Bicara atau ketik, dalam Bahasa Indonesia atau Inggris. Lumify membalas dengan peduli, dan tidak ada yang disimpan sampai kamu meninjaunya.',
      )}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[1.15fr_1fr]">
        <Panel>
          <div className="flex flex-col items-center gap-2 pt-2">
            <VoiceOrb
              size={150}
              safetyMode={safety}
              state={
                phase === 'listening'
                  ? 'listening'
                  : phase === 'speaking'
                    ? 'speaking'
                    : phase === 'thinking' || phase === 'starting' || phase === 'ending'
                      ? 'thinking'
                      : 'idle'
              }
            />
            <p role="status" className="text-sm font-medium text-ink-secondary">
              {phase === 'listening'
                ? t('Listening… speak naturally', 'Mendengarkan… bicaralah dengan santai')
                : phase === 'thinking'
                  ? t('Lumify is thinking…', 'Lumify sedang berpikir…')
                  : phase === 'speaking'
                    ? t('Lumify is speaking', 'Lumify sedang berbicara')
                    : phase === 'starting'
                      ? t('Starting…', 'Memulai…')
                      : phase === 'ending'
                        ? t('Preparing your reflection…', 'Menyiapkan refleksimu…')
                        : active
                          ? t('Your turn', 'Giliranmu')
                          : t('Ready when you are', 'Siap kapan pun kamu siap')}
            </p>
          </div>

          {safety ? (
            <div className="rounded-2xl border border-terracotta/30 bg-terracotta-soft p-4 text-sm text-terracotta-dark">
              <p className="font-semibold">{t('You deserve support from a real person right now.', 'Kamu layak mendapat dukungan dari orang nyata saat ini.')}</p>
              <p className="mt-1">
                {t('If you might be in danger, call 112. You can also reach SEJIWA on 119 ext. 8.', 'Jika kamu mungkin dalam bahaya, hubungi 112. Kamu juga bisa menghubungi SEJIWA di 119 ext. 8.')}
              </p>
              <Link
                to="/app/user/sos"
                className="mt-3 inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
              >
                <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                {t('Open SOS help', 'Buka bantuan SOS')}
              </Link>
            </div>
          ) : null}

          <div
            ref={thread}
            className="max-h-[340px] min-h-[160px] space-y-3 overflow-y-auto rounded-2xl bg-cream/50 p-4"
            aria-live="polite"
          >
            {messages.length === 0 && !draft ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <LumifyBear pose="wave" className="w-16" />
                <p className="text-sm text-ink-secondary">
                  {t('Say hi, or tell Lumify what is on your mind.', 'Sapa Lumify, atau ceritakan apa yang sedang kamu pikirkan.')}
                </p>
              </div>
            ) : null}
            {messages.map((m, i) => (
              <p
                key={i}
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-card',
                  m.role === 'user'
                    ? 'ml-auto rounded-tr-md bg-gradient-to-br from-brown-600 to-brown-800 text-cream'
                    : 'mr-auto rounded-tl-md bg-surface text-brown-dark',
                )}
              >
                {m.text}
              </p>
            ))}
            {phase === 'listening' && draft ? (
              <p className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md border border-dashed border-brown-300 px-4 py-2.5 text-sm italic text-brown">
                {draft}
              </p>
            ) : null}
            {phase === 'thinking' ? (
              <p className="mr-auto flex w-16 justify-center gap-1 rounded-2xl bg-surface px-4 py-3 shadow-card" aria-label={t('Lumify is typing', 'Lumify sedang mengetik')}>
                {[0, 1, 2].map((d) => (
                  <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-apricot" style={{ animationDelay: `${d * 150}ms` }} />
                ))}
              </p>
            ) : null}
          </div>

          <form onSubmit={onType} className="flex items-end gap-2">
            <label className="sr-only" htmlFor="chat-input">
              {t('Message', 'Pesan')}
            </label>
            <textarea
              id="chat-input"
              rows={1}
              value={phase === 'listening' ? '' : draft}
              disabled={phase === 'listening' || phase === 'ending'}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) onType(e)
              }}
              placeholder={micSupported ? t('Type, or tap the mic to talk…', 'Ketik, atau ketuk mikrofon untuk bicara…') : t('Type your message…', 'Ketik pesanmu…')}
              maxLength={2000}
              className={cn(inputClass, 'min-h-[48px] flex-1 resize-none')}
            />
            {micSupported ? (
              phase === 'listening' ? (
                <Button type="button" variant="danger" aria-label={t('Stop listening', 'Berhenti mendengarkan')} onClick={() => listening.current?.stop()}>
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  aria-label={t('Talk', 'Bicara')}
                  disabled={phase === 'thinking' || phase === 'ending' || phase === 'starting'}
                  onClick={() => void startListening()}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                </Button>
              )
            ) : null}
            <Button
              type="submit"
              variant="secondary"
              aria-label={t('Send', 'Kirim')}
              disabled={!draft.trim() || phase === 'listening' || phase === 'thinking' || phase === 'ending'}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {canSpeak() ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={voiceReplies}
                onClick={() => {
                  if (voiceReplies) stopSpeaking()
                  setVoiceReplies(!voiceReplies)
                }}
              >
                {voiceReplies ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
                {voiceReplies ? t('Voice replies on', 'Balasan suara aktif') : t('Voice replies off', 'Balasan suara mati')}
              </Button>
            ) : null}
            {micSupported ? (
              <Button type="button" variant="ghost" size="sm" aria-pressed={handsFree} onClick={() => setHandsFree(!handsFree)}>
                {handsFree ? t('Hands-free on', 'Tanpa tangan aktif') : t('Hands-free off', 'Tanpa tangan mati')}
              </Button>
            ) : null}
            {active ? (
              <>
                <Button type="button" variant="secondary" size="sm" disabled={phase === 'ending'} onClick={() => void finish()}>
                  {t('End & review', 'Selesai & tinjau')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => reset(t('Stopped. Nothing was saved.', 'Dihentikan. Tidak ada yang disimpan.'))}>
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Stop', 'Berhenti')}
                </Button>
              </>
            ) : null}
          </div>

          {!active ? (
            <Field label={t('Conversation mode', 'Mode percakapan')}>
              <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                <option value="personal">{t('Personal: use approved memories, review before saving', 'Personal: memakai memori yang disetujui, tinjau sebelum menyimpan')}</option>
                <option value="private">{t('Private: no memories used', 'Privat: tanpa memori')}</option>
              </select>
            </Field>
          ) : null}
          {!micSupported ? (
            <p className="text-xs text-ink-muted">
              {t('Voice input needs Chrome, Edge or Safari. Typing works everywhere.', 'Input suara butuh Chrome, Edge, atau Safari. Mengetik bisa di mana saja.')}
            </p>
          ) : null}
          {english ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-4">
              <p className="text-sm text-brown-dark">
                {t('This server can only talk in English right now.', 'Server ini saat ini hanya bisa bercakap dalam Bahasa Inggris.')}
              </p>
              <Button type="button" size="sm" onClick={switchToEnglish}>
                {t('Switch to English', 'Ganti ke Bahasa Inggris')}
              </Button>
            </div>
          ) : null}
          <Feedback error={error} message={notice} />
        </Panel>
        <Panel>
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Conversations to review', 'Percakapan untuk ditinjau')}</h2>
          <p className="text-sm text-ink-secondary">
            {t('Choose what to keep from each conversation. Unreviewed drafts expire.', 'Pilih yang ingin disimpan dari tiap percakapan. Draf yang tidak ditinjau akan kedaluwarsa.')}
          </p>
          <Button type="button" variant="ghost" onClick={remote.reload}>
            {t('Refresh reviews', 'Muat ulang tinjauan')}
          </Button>
          <RemoteState remote={remote} empty={!remote.value?.length} />
          {remote.value?.map((s) => (
            <ReviewSession key={s.id} session={s} reload={remote.reload} />
          ))}
        </Panel>
      </div>
      <SafetyPlanPanel />
    </Screen>
  )
}
function ReviewSession({
  session,
  reload,
}: {
  session: Session
  reload: () => void
}) {
  const [opened, setOpened] = useState(false)
  const { t } = useLang()
  const remote = useRemote<Draft>(
    opened ? `/v1/sessions/${session.id}/draft` : null,
  )
  return (
    <div className="space-y-3 border-t border-line pt-4">
      <p className="text-sm text-brown-dark">
        {date(session.started_at)} · {words(session.state)}
      </p>
      <Button
        type="button"
        variant="secondary"
        onClick={() => setOpened(!opened)}
      >
        {opened ? t('Close review', 'Tutup tinjauan') : t('Review conversation', 'Tinjau percakapan')}
      </Button>
      {opened && (
        <>
          <RemoteState remote={remote} />
          {remote.value && <DraftForm draft={remote.value} reload={reload} />}
        </>
      )}
    </div>
  )
}
function DraftForm({ draft, reload }: { draft: Draft; reload: () => void }) {
  const action = useAction()
  const { t } = useLang()
  const [selection, setSelection] = useState<SaveSelection>({
    version: draft.version,
    save_journal: false,
    save_mood: false,
    mood: draft.mood,
    memory_candidate_ids: [],
  })
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        void action.run(async () => {
          await api(`/v1/sessions/${draft.session_id}/save`, {
            method: 'POST',
            body: selection,
          })
          reload()
        }, t('Your selection was saved.', 'Pilihanmu sudah disimpan.'))
      }}
    >
      <h3 className="font-serif text-xl text-brown-dark">{draft.topic}</h3>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{draft.reflection}</p>
      {draft.insights.map((s, i) => (
        <p key={i}>{s}</p>
      ))}
      <p className="text-xs text-ink-muted">{t('Review expires', 'Tinjauan berakhir')} {date(draft.expires_at)}</p>
      <label className="flex gap-3 text-sm text-brown-dark">
        <input
          type="checkbox"
          className="accent-brown"
          checked={selection.save_journal}
          onChange={(e) =>
            setSelection({ ...selection, save_journal: e.target.checked })
          }
        />
        {t('Save reflection to journal', 'Simpan refleksi ke jurnal')}
      </label>
      <label className="flex gap-3 text-sm text-brown-dark">
        <input
          type="checkbox"
          className="accent-brown"
          checked={selection.save_mood}
          onChange={(e) =>
            setSelection({ ...selection, save_mood: e.target.checked })
          }
        />
        {t('Save mood', 'Simpan mood')}
      </label>
      <Field label={t('Mood', 'Mood')}>
        <select
          className={inputClass}
          value={selection.mood}
          onChange={(e) =>
            setSelection({
              ...selection,
              mood: e.target.value as typeof selection.mood,
            })
          }
        >
          {moods.map((m) => (
            <option key={m} value={m}>
              {words(m)}
            </option>
          ))}
        </select>
      </Field>
      {draft.memories.map((m) => (
        <label key={m.id} className="flex gap-3">
          <input
            type="checkbox"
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
      <div className="flex gap-3">
        <Button type="submit" loading={action.busy}>
          {t('Save selected items', 'Simpan yang dipilih')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={action.busy}
          onClick={() => {
            if (window.confirm(t('Discard this review?', 'Buang tinjauan ini?')))
              void action.run(async () => {
                await api(`/v1/sessions/${draft.session_id}/draft`, {
                  method: 'DELETE',
                })
                reload()
              }, t('Review discarded.', 'Tinjauan dibuang.'))
          }}
        >
          {t('Discard', 'Buang')}
        </Button>
      </div>
      <Feedback {...action} />
    </form>
  )
}
