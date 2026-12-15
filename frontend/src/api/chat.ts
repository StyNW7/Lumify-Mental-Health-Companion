import { api } from './client'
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

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/**
 * Listens for one utterance. `onPartial` receives live text. Resolves with the
 * final text ('' when nothing was heard). Call the returned `stop` to finish.
 */
export function listen(onPartial: (text: string) => void) {
  const Ctor = recognitionCtor()
  if (!Ctor) throw new Error('Voice input is not supported in this browser. You can type instead.')
  const recognition = new Ctor()
  recognition.lang = 'en-US'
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
        reject(new Error('Microphone permission was denied. You can type instead.'))
      else reject(new Error('Voice input stopped. You can try again or type instead.'))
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
    utterance.lang = 'en-US'
    utterance.rate = 0.97
    utterance.pitch = 1
    const voices = window.speechSynthesis.getVoices()
    const preferred =
      voices.find((v) => v.lang === 'en-US' && /natural|aria|jenny|samantha|google us/i.test(v.name)) ??
      voices.find((v) => v.lang === 'en-US')
    if (preferred) utterance.voice = preferred
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel()
}
