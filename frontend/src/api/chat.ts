import { api } from './client'
import { currentLang } from '../i18n/core.ts'
import type {
  ConversationEnded,
  ConversationMessage,
  ConversationStarted,
  ConversationTurn,
} from './schema'

/**
 * Talk to Lumify over plain HTTPS turns. Speech-to-text and text-to-speech
 * run in the browser; the server only sees text and keeps no transcript.
 */
export type ChatMessage = ConversationMessage

const RECENT = 12

export function startConversation(mode: 'personal' | 'private') {
  return api<ConversationStarted>('/v1/conversations', { method: 'POST', body: { mode } })
}

export function sendTurn(sessionId: string, text: string, history: ChatMessage[]) {
  return api<ConversationTurn>(`/v1/conversations/${sessionId}/turns`, {
    method: 'POST',
    body: { text, recent: history.slice(-RECENT) },
  })
}

export function endConversation(sessionId: string, history: ChatMessage[]) {
  return api<ConversationEnded>(`/v1/conversations/${sessionId}/end`, {
    method: 'POST',
    body: { recent: history.slice(-RECENT) },
  })
}

/* ------------------------------ Browser speech ------------------------------ */

interface RecognitionResult {
  isFinal: boolean
  0: { transcript: string }
}
interface RecognitionEvent {
  resultIndex: number
  results: ArrayLike<RecognitionResult>
}
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor
    webkitSpeechRecognition?: RecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export function canListen() {
  return typeof window !== 'undefined' && !!recognitionCtor()
}

const speechLang = () => (currentLang() === 'id' ? 'id-ID' : 'en-US')
const say = (en: string, id: string) => (currentLang() === 'id' ? id : en)

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/**
 * Listens for one utterance. `onPartial` receives live text. Resolves with the
 * final text ('' when nothing was heard). Call the returned `stop` to finish.
 */
export function listen(onPartial: (text: string) => void) {
  const Ctor = recognitionCtor()
  if (!Ctor) throw new Error(say('Voice input is not supported in this browser. You can type instead.', 'Input suara tidak didukung di browser ini. Kamu bisa mengetik.'))
  const recognition = new Ctor()
  recognition.lang = speechLang()
  recognition.continuous = false
  recognition.interimResults = true
  let finalText = ''
  const done = new Promise<string>((resolve, reject) => {
    recognition.onresult = (event) => {
      let interim = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) finalText += result[0].transcript
        else interim += result[0].transcript
      }
      onPartial((finalText + ' ' + interim).trim())
    }
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') resolve(finalText.trim())
      else if (event.error === 'not-allowed' || event.error === 'service-not-allowed')
        reject(new Error(say('Microphone permission was denied. You can type instead.', 'Izin mikrofon ditolak. Kamu bisa mengetik.')))
      else reject(new Error(say('Voice input stopped. You can try again or type instead.', 'Input suara berhenti. Coba lagi atau ketik saja.')))
    }
    recognition.onend = () => resolve(finalText.trim())
  })
  recognition.start()
  return { done, stop: () => recognition.stop(), abort: () => recognition.abort() }
}

/** Speaks a reply with the browser's own voice. Resolves when finished. */
export function speak(text: string) {
  return new Promise<void>((resolve) => {
    if (!canSpeak()) return resolve()
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const lang = speechLang()
    utterance.lang = lang
    utterance.rate = 0.97
    utterance.pitch = 1
    const voices = window.speechSynthesis.getVoices()
    const matches = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()
    const preferred =
      voices.find((v) => matches(v) && /natural|aria|jenny|samantha|google|gadis|ardi/i.test(v.name)) ??
      voices.find(matches) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)))
    if (preferred) utterance.voice = preferred
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}
