import { useEffect, useState } from 'react'
import {
  Activity,
  BatteryMedium,
  Camera,
  Cpu,
  Hand,
  HeartPulse,
  Lightbulb,
  Link2,
  Mic,
  Pencil,
  Play,
  QrCode,
  RadioTower,
  Speaker,
  Unplug,
  Vibrate,
  Wifi,
  WifiOff,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api } from '../../api/client'
import type { Device, Claim, Preferences, Session } from '../../api/schema'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { PageHeader } from '../../components/ui/Feedback'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { cn } from '../../lib/cn'
import { readStorage, writeStorage } from '../../lib/storage'
import { Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words } from './state'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'

/* ---------- Companion anatomy, from the Lumify Companion product design ---------- */

interface Part {
  key: string
  icon: LucideIcon
  name: Text
  where: Text
  role: Text
  x: number
  y: number
}

const parts: Part[] = [
  {
    key: 'camera',
    icon: Camera,
    name: { en: 'Mini camera', id: 'Kamera mini' },
    where: { en: 'In the nose', id: 'Di hidung boneka' },
    role: {
      en: 'Computer vision reads facial expression so Lumify can notice when you are not okay. It has a physical privacy shutter.',
      id: 'Computer vision membaca ekspresi wajah agar Lumify tahu saat kamu sedang tidak baik-baik saja. Dilengkapi penutup privasi fisik.',
    },
    x: 49,
    y: 25,
  },
  {
    key: 'mic',
    icon: Mic,
    name: { en: 'Omnidirectional microphone', id: 'Mikrofon omnidirectional' },
    where: { en: 'IoT box in the belly', id: 'Kotak IoT di perut' },
    role: { en: 'Hears you from any side, so you can talk while hugging it. Speech-to-speech, no typing needed.', id: 'Mendengarmu dari segala arah, jadi kamu bisa bicara sambil memeluknya. Speech-to-speech, tanpa mengetik.' },
    x: 38,
    y: 57,
  },
  {
    key: 'speaker',
    icon: Speaker,
    name: { en: 'Mini speaker', id: 'Speaker mini' },
    where: { en: 'IoT box in the belly', id: 'Kotak IoT di perut' },
    role: { en: 'Lumify answers in a warm voice that matches the persona you choose.', id: 'Lumify menjawab dengan suara hangat sesuai persona yang kamu pilih.' },
    x: 60,
    y: 57,
  },
  {
    key: 'brain',
    icon: Cpu,
    name: { en: 'ESP32-S3 controller', id: 'Kontroler ESP32-S3' },
    where: { en: 'IoT box, 12 × 10 × 3.8 cm', id: 'Kotak IoT, 12 × 10 × 3,8 cm' },
    role: { en: 'Connects securely to your Lumify account over Wi-Fi and streams your voice to the AI.', id: 'Terhubung aman ke akun Lumify via Wi-Fi dan mengalirkan suaramu ke AI.' },
    x: 43,
    y: 68,
  },
  {
    key: 'button',
    icon: Hand,
    name: { en: 'Tactile push button', id: 'Tombol tekan' },
    where: { en: 'Front of the belly', id: 'Bagian depan perut' },
    role: { en: 'Press to start talking. A physical stop and mute always win over software.', id: 'Tekan untuk mulai bicara. Tombol stop dan mute fisik selalu menang atas perangkat lunak.' },
    x: 51,
    y: 74,
  },
  {
    key: 'haptic',
    icon: Vibrate,
    name: { en: 'Haptic vibrator', id: 'Vibrator haptic' },
    where: { en: 'In the paw', id: 'Di tangan boneka' },
    role: { en: 'A gentle heartbeat when you hug it. Slow pulses help you breathe slower during panic.', id: 'Detak lembut saat kamu memeluknya. Getaran pelan membantumu bernapas lebih lambat saat panik.' },
    x: 9,
    y: 62,
  },
]

/* ---------- Local companion preferences ---------- */

const ledColors: { key: string; name: Text; mood: Text; color: string }[] = [
  { key: 'warm', name: { en: 'Warm amber', id: 'Kuning hangat' }, mood: { en: 'Cosy & safe', id: 'Hangat & aman' }, color: '#F2B35E' },
  { key: 'blue', name: { en: 'Soft blue', id: 'Biru lembut' }, mood: { en: 'Calm & peaceful', id: 'Tenang & damai' }, color: '#7FA7E0' },
  { key: 'green', name: { en: 'Muted green', id: 'Hijau teduh' }, mood: { en: 'Fresh & balanced', id: 'Segar & seimbang' }, color: '#86B08A' },
  { key: 'lilac', name: { en: 'Lilac', id: 'Ungu muda' }, mood: { en: 'Sleepy & soft', id: 'Mengantuk & lembut' }, color: '#B39DDB' },
]

const hapticModes: { key: string; name: Text; text: Text; icon: LucideIcon }[] = [
  { key: 'heartbeat', name: { en: 'Heartbeat', id: 'Detak jantung' }, text: { en: 'A slow, steady heartbeat while hugging.', id: 'Detak pelan dan stabil saat dipeluk.' }, icon: HeartPulse },
  { key: 'breathing', name: { en: 'Breathing sync', id: 'Sinkron napas' }, text: { en: 'Pulses in 4-4-6 to guide your breath.', id: 'Getar 4-4-6 untuk menuntun napasmu.' }, icon: Activity },
  { key: 'calm', name: { en: 'Calming pulse', id: 'Getar menenangkan' }, text: { en: 'Soft waves for anxious moments.', id: 'Gelombang lembut untuk saat cemas.' }, icon: RadioTower },
]

interface CompanionPrefs {
  haptic: number
  hapticMode: string
  led: string
  brightness: number
}

const PREFS_KEY = 'lumify.companion.prefs'
const fill = (pct: number) => ({
  background: `linear-gradient(90deg, rgb(var(--c-apricot-500)) ${pct}%, rgb(var(--c-muted-deep)) ${pct}%)`,
})
const defaultPrefs: CompanionPrefs = { haptic: 60, hapticMode: 'heartbeat', led: 'warm', brightness: 70 }

const personas: { key: Preferences['personality']; name: Text; text: Text; sample: Text }[] = [
  {
    key: 'calm',
    name: { en: 'Calm', id: 'Tenang' },
    text: { en: 'Slow, gentle and grounding, like a quiet night.', id: 'Pelan, lembut, dan menenangkan, seperti malam yang sunyi.' },
    sample: { en: 'I am here. Take your time, there is no rush.', id: 'Aku di sini. Pelan-pelan saja, tidak perlu terburu-buru.' },
  },
  {
    key: 'friendly',
    name: { en: 'Friendly', id: 'Ramah' },
    text: { en: 'Warm and casual, like a close friend.', id: 'Hangat dan santai, seperti sahabat dekat.' },
    sample: { en: 'Hey, I am glad you are here. How was your day?', id: 'Hai, aku senang kamu di sini. Gimana harimu?' },
  },
  {
    key: 'encouraging',
    name: { en: 'Encouraging', id: 'Menyemangati' },
    text: { en: 'Upbeat and motivating, cheering your small wins.', id: 'Ceria dan memotivasi, merayakan kemenangan kecilmu.' },
    sample: { en: 'You made it through today. That counts, and I am proud of you.', id: 'Kamu berhasil melewati hari ini. Itu berarti, dan aku bangga padamu.' },
  },
]

export function DevicesPage() {
  const remote = useRemote<Device[]>('/v1/devices', true)
  const sessions = useRemote<Session[]>('/v1/sessions', true)
  const { t } = useLang()
  const [part, setPart] = useState<string>('camera')
  const [pairOpen, setPairOpen] = useState(false)
  const [prefs, setPrefs] = useState<CompanionPrefs>(() => ({ ...defaultPrefs, ...readStorage<Partial<CompanionPrefs>>(PREFS_KEY, {}) }))
  const update = (patch: Partial<CompanionPrefs>) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    writeStorage(PREFS_KEY, next)
  }

  const devices = (remote.value ?? []).filter((d) => d.status !== 'revoked')
  const device = devices.find((d) => d.status === 'online') ?? devices[0]
  const online = device?.status === 'online'
  const led = ledColors.find((c) => c.key === prefs.led) ?? ledColors[0]
  const deviceSessions = (sessions.value ?? []).filter((s) => s.device_id)
  const selected = parts.find((p) => p.key === part) ?? parts[0]
  const level = prefs.haptic === 0 ? 'off' : prefs.haptic < 40 ? 'low' : prefs.haptic < 75 ? 'med' : 'high'

  return (
    <>
      <PageHeader
        title="Lumify Companion"
        description={t(
          'Not just a plush toy: a huggable AIoT friend that listens, talks back and calms you with a gentle heartbeat. Optional, because the app works fully on its own.',
          'Bukan sekadar boneka: teman AIoT yang bisa dipeluk, mendengar, menjawab, dan menenangkan dengan detak lembut. Opsional, karena aplikasi berfungsi penuh tanpanya.',
        )}
        action={
          <Button onClick={() => setPairOpen(true)} variant={device ? 'secondary' : 'primary'}>
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {device ? t('Pair another', 'Hubungkan lagi') : t('Pair your companion', 'Hubungkan companion')}
          </Button>
        }
      />

      {/* Hero */}
      <Card padding="none" className="relative overflow-hidden">
        <div className="mesh-warm absolute inset-0" aria-hidden="true" />
        <div className="relative grid gap-6 p-6 sm:p-8 xl:grid-cols-[minmax(260px,360px)_minmax(0,1fr)] xl:items-center">
          <div className="relative mx-auto flex aspect-square w-full max-w-[340px] items-center justify-center">
            <span
              className="absolute inset-[12%] rounded-full blur-3xl transition-all duration-700"
              style={{ background: led.color, opacity: 0.25 + prefs.brightness / 250 }}
              aria-hidden="true"
            />
            <span className="absolute inset-[6%] rounded-full border border-white/50 bg-white/30 dark:border-white/10 dark:bg-white/5" aria-hidden="true" />
            <img
              src="/images/companion/plush.webp"
              alt={t('The Lumify Companion plush bear', 'Boneka beruang Lumify Companion')}
              className="relative w-[82%] animate-float drop-shadow-[0_24px_30px_rgba(82,58,40,0.28)]"
              width={652}
              height={746}
            />
            <span
              className="absolute left-[56%] top-[54%] h-5 w-5 rounded-full"
              style={{ background: led.color, boxShadow: `0 0 18px 6px ${led.color}` }}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">{t('Your companion', 'Companion-mu')}</p>
            <h2 className="mt-1 font-serif text-[34px] leading-tight text-brown-dark">{device ? device.name : 'Lumify Companion v1'}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-secondary">
              {t('“Easy to hug, and understands you.” Talk to it at 3 AM, hug it when your chest feels tight.', '“Enak dipeluk, paham tentang kamu.” Ajak bicara jam 3 pagi, peluk saat dadamu terasa sesak.')}
            </p>

            <RemoteState remote={remote} />
            <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatusTile
                icon={online ? Wifi : WifiOff}
                label={t('Connection', 'Koneksi')}
                value={device ? words(device.status) : t('Not paired', 'Belum terhubung')}
                tone={online ? 'sage' : device ? 'amber' : 'muted'}
              />
              <StatusTile
                icon={BatteryMedium}
                label={t('Battery', 'Baterai')}
                value={device?.battery_percent != null ? `${device.battery_percent}%` : '—'}
                meter={device?.battery_percent ?? undefined}
              />
              <StatusTile icon={Cpu} label="Firmware" value={device?.firmware_version || '—'} />
              <StatusTile
                icon={Activity}
                label={t('Last seen', 'Terakhir aktif')}
                value={device?.last_seen_at ? new Date(device.last_seen_at).toLocaleDateString() : '—'}
              />
            </div>
            {!device && remote.value ? (
              <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-dashed border-apricot-300 bg-surface/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-brown-dark">
                  {t('No companion paired yet. Pair one with the QR code on its label in about a minute.', 'Belum ada companion. Hubungkan lewat kode QR di labelnya dalam sekitar satu menit.')}
                </p>
                <Button size="sm" onClick={() => setPairOpen(true)}>
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  {t('Start pairing', 'Mulai menghubungkan')}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Anatomy */}
      <section className="mt-8" aria-labelledby="anatomy">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="anatomy" className="text-lg font-semibold tracking-headline text-brown-dark">
              {t('What is inside', 'Apa yang ada di dalamnya')}
            </h2>
            <p className="text-sm text-ink-secondary">{t('Tap a point to see how each part supports you.', 'Ketuk titik untuk melihat peran tiap komponen.')}</p>
          </div>
        </div>
        <div className="grid gap-5 xl:grid-cols-[minmax(280px,420px)_minmax(0,1fr)]">
          <Card padding="none" className="overflow-hidden">
            <div className="relative bg-white">
              <img
                src="/images/companion/xray-front.webp"
                alt={t('Transparent view of the companion showing its components', 'Tampilan tembus pandang companion beserta komponennya')}
                className="w-full"
                width={520}
                height={711}
              />
              {parts.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPart(p.key)}
                  aria-pressed={part === p.key}
                  aria-label={t(p.name)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                >
                  <span
                    className={cn(
                      'absolute inset-0 rounded-full',
                      part === p.key ? 'animate-ring-out bg-apricot/60' : 'bg-transparent',
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      'relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-lift transition-transform group-hover:scale-110',
                      part === p.key ? 'bg-apricot text-white' : 'bg-brown-800/85 text-white',
                    )}
                  >
                    <p.icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-4">
            <Card padding="lg" className="border-apricot-200">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-apricot-400 to-apricot text-white shadow-apricot-glow">
                  <selected.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-eyebrow text-apricot-700">{t(selected.where)}</p>
                  <h3 className="mt-0.5 text-lg font-semibold text-brown-dark">{t(selected.name)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{t(selected.role)}</p>
                </div>
              </div>
            </Card>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {parts.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    onClick={() => setPart(p.key)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition',
                      part === p.key ? 'border-apricot-300 bg-apricot-50' : 'border-line bg-surface hover:border-line-strong',
                    )}
                  >
                    <p.icon className={cn('h-4 w-4 shrink-0', part === p.key ? 'text-apricot-700' : 'text-brown-soft')} aria-hidden="true" />
                    <span className="text-sm font-medium text-brown-dark">{t(p.name)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-3 gap-3">
              {[
                { src: '/images/companion/iot-box.webp', label: t('IoT box', 'Kotak IoT') },
                { src: '/images/companion/haptic.webp', label: t('Nose camera', 'Kamera hidung') },
                { src: '/images/companion/camera.webp', label: t('Haptic motor', 'Motor haptic') },
              ].map((c) => (
                <figure key={c.src} className="overflow-hidden rounded-2xl border border-line bg-white">
                  <img src={c.src} alt={c.label} className="aspect-square w-full object-contain p-2" loading="lazy" />
                  <figcaption className="border-t border-line bg-surface px-2 py-1.5 text-center text-[11px] font-medium text-ink-secondary">{c.label}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Controls */}
      <section className="mt-8" aria-labelledby="controls">
        <h2 id="controls" className="mb-4 text-lg font-semibold tracking-headline text-brown-dark">
          {t('Make it yours', 'Atur sesuai kamu')}
        </h2>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card padding="lg">
            <ControlTitle icon={Vibrate} title={t('Hug feedback', 'Getaran saat dipeluk')} hint={t('How strongly it vibrates when hugged', 'Seberapa kuat getarannya saat dipeluk')} value={`${prefs.haptic}%`} />
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={prefs.haptic}
              onChange={(e) => update({ haptic: Number(e.target.value) })}
              aria-label={t('Haptic intensity', 'Intensitas getar')}
              className="lumify-range mt-4 w-full"
              style={fill(prefs.haptic)}
            />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {([['off', 0], ['low', 30], ['med', 60], ['high', 90]] as const).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={level === k}
                  onClick={() => update({ haptic: v })}
                  className={cn(
                    'rounded-xl py-2 text-xs font-semibold transition',
                    level === k ? 'bg-brown-dark text-cream' : 'bg-muted text-ink-secondary hover:text-brown-dark',
                  )}
                >
                  {k === 'off' ? t('Off', 'Mati') : k === 'low' ? t('Low', 'Rendah') : k === 'med' ? t('Medium', 'Sedang') : t('High', 'Tinggi')}
                </button>
              ))}
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3">
              {hapticModes.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={prefs.hapticMode === m.key}
                  onClick={() => update({ hapticMode: m.key })}
                  className={cn(
                    'rounded-2xl border p-3 text-left transition',
                    prefs.hapticMode === m.key ? 'border-apricot-300 bg-apricot-50' : 'border-line hover:border-line-strong',
                  )}
                >
                  <m.icon className={cn('h-4 w-4', prefs.hapticMode === m.key ? 'text-apricot-700' : 'text-brown-soft')} aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-brown-dark">{t(m.name)}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">{t(m.text)}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card padding="lg">
            <ControlTitle icon={Lightbulb} title={t('Ambient light', 'Lampu suasana')} hint={t('The glow in its heart', 'Cahaya di dadanya')} value={`${prefs.brightness}%`} />
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
              {ledColors.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  aria-pressed={prefs.led === c.key}
                  onClick={() => update({ led: c.key })}
                  className={cn(
                    'flex flex-col items-center rounded-2xl border p-3 text-center transition',
                    prefs.led === c.key ? 'border-brown-dark shadow-soft' : 'border-line hover:border-line-strong',
                  )}
                >
                  <span className="h-9 w-9 rounded-full" style={{ background: c.color, boxShadow: prefs.led === c.key ? `0 0 16px 2px ${c.color}` : undefined }} />
                  <span className="mt-2 text-xs font-semibold text-brown-dark">{t(c.name)}</span>
                  <span className="text-[10.5px] text-ink-muted">{t(c.mood)}</span>
                </button>
              ))}
            </div>
            <label className="mt-5 block text-sm font-medium text-brown-dark">
              {t('Brightness', 'Kecerahan')}
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={prefs.brightness}
                onChange={(e) => update({ brightness: Number(e.target.value) })}
                className="lumify-range mt-2 w-full"
                style={fill(((prefs.brightness - 10) / 90) * 100)}
              />
            </label>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              {t(
                'Light and vibration settings are kept on this browser and preview on the bear above. They are sent to the companion when its firmware supports them.',
                'Pengaturan lampu dan getar disimpan di browser ini dan dipratinjau pada boneka di atas. Pengaturan dikirim ke companion saat firmware-nya mendukung.',
              )}
            </p>
          </Card>
        </div>

        <PersonaCard />
      </section>

      {/* Activity & management */}
      <section className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card padding="lg">
          <h2 className="text-[15px] font-semibold text-brown-dark">{t('Talks with your companion', 'Obrolan lewat companion')}</h2>
          <p className="mt-1 text-sm text-ink-secondary">{t('Voice sessions started from the plush.', 'Sesi suara yang dimulai dari boneka.')}</p>
          <div className="mt-4">
            <RemoteState remote={sessions} />
            {sessions.value && deviceSessions.length === 0 ? (
              <p className="rounded-2xl bg-cream/70 p-4 text-sm text-ink-secondary">
                {t('No companion talks yet. Press the button on its belly to start one.', 'Belum ada obrolan lewat companion. Tekan tombol di perutnya untuk memulai.')}
              </p>
            ) : null}
            <ul className="divide-y divide-line">
              {deviceSessions.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream text-brown">
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="flex-1 text-sm text-brown-dark">{date(s.started_at)}</span>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-ink-secondary">{words(s.state)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
        <div className="space-y-4">
          {devices.map((d) => (
            <DeviceCard key={`${d.id}:${d.version}`} device={d} reload={remote.reload} />
          ))}
          {devices.length === 0 ? (
            <Card padding="lg" tone="cream">
              <h2 className="text-[15px] font-semibold text-brown-dark">{t('How pairing works', 'Cara menghubungkan')}</h2>
              <ol className="mt-3 space-y-2 text-sm text-ink-secondary">
                <li>1. {t('Find the device ID on the QR label under its paw.', 'Temukan ID perangkat di label QR di bawah kakinya.')}</li>
                <li>2. {t('Enter it here to create a secure claim.', 'Masukkan di sini untuk membuat klaim aman.')}</li>
                <li>3. {t('Hold the provision button on the bear to confirm.', 'Tahan tombol provisioning di boneka untuk konfirmasi.')}</li>
              </ol>
            </Card>
          ) : null}
        </div>
      </section>

      <Modal open={pairOpen} onClose={() => setPairOpen(false)} title={t('Pair a companion', 'Hubungkan companion')} size="md">
        <PairForm onPaired={remote.reload} />
      </Modal>
    </>
  )
}

function StatusTile({
  icon: Icon,
  label,
  value,
  tone,
  meter,
}: {
  icon: LucideIcon
  label: string
  value: string
  tone?: 'sage' | 'amber' | 'muted'
  meter?: number
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-3.5',
        tone === 'sage' ? 'border-sage/30 bg-sage-soft' : tone === 'amber' ? 'border-amber/30 bg-amber-soft' : 'border-line bg-surface/80',
      )}
    >
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1.5 truncate text-[17px] font-semibold text-brown-dark">{value}</p>
      {meter !== undefined ? (
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted-deep">
          <span
            className={cn('block h-full rounded-full', meter < 20 ? 'bg-terracotta' : 'bg-gradient-to-r from-apricot-300 to-apricot')}
            style={{ width: `${meter}%` }}
          />
        </span>
      ) : null}
    </div>
  )
}

function ControlTitle({ icon: Icon, title, hint, value }: { icon: LucideIcon; title: string; hint: string; value?: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cream to-cream-deep text-brown shadow-inset">
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-[15px] font-semibold text-brown-dark">{title}</h3>
          <p className="text-xs text-ink-secondary">{hint}</p>
        </div>
      </div>
      {value ? <span className="rounded-full bg-apricot-100 px-2.5 py-1 text-xs font-semibold text-apricot-800 tabular">{value}</span> : null}
    </div>
  )
}

/** Voice persona: these are real account preferences that the companion reads. */
function PersonaCard() {
  const remote = useRemote<Preferences>('/v1/me/preferences')
  const { t, lang } = useLang()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const value = remote.value

  async function save(patch: Partial<Preferences>) {
    if (!value) return
    setBusy(true)
    setError('')
    try {
      await api('/v1/me/preferences', { method: 'PUT', body: { ...value, ...patch } })
      toast(t('Companion voice updated', 'Suara companion diperbarui'), { tone: 'success' })
      remote.reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error')
    } finally {
      setBusy(false)
    }
  }

  function preview(text: string, voice: Preferences['voice']) {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang === 'id' ? 'id-ID' : 'en-US'
    u.pitch = voice === 'marin' ? 1.15 : 0.8
    u.rate = 0.95
    window.speechSynthesis.speak(u)
  }

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  return (
    <Card padding="lg" className="mt-5">
      <ControlTitle
        icon={Speaker}
        title={t('Voice & personality', 'Suara & kepribadian')}
        hint={t('Synced to your account, so the app and the companion sound the same.', 'Tersinkron ke akunmu, jadi aplikasi dan companion terdengar sama.')}
      />
      <RemoteState remote={remote} />
      {value ? (
        <>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {personas.map((p) => {
              const active = value.personality === p.key
              return (
                <div
                  key={p.key}
                  className={cn('rounded-2xl border p-4 transition', active ? 'border-apricot-300 bg-apricot-50 ring-2 ring-apricot/15' : 'border-line')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-brown-dark">{t(p.name)}</p>
                    {active ? <span className="rounded-full bg-apricot px-2 py-0.5 text-[10px] font-semibold text-white">{t('Active', 'Aktif')}</span> : null}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{t(p.text)}</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant={active ? 'secondary' : 'primary'} disabled={active || busy} onClick={() => void save({ personality: p.key })}>
                      {active ? t('Selected', 'Dipilih') : t('Choose', 'Pilih')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => preview(t(p.sample), value.voice)}>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('Preview', 'Dengar')}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-brown-dark">{t('Voice', 'Suara')}:</span>
            {(['marin', 'cedar'] as const).map((v) => (
              <button
                key={v}
                type="button"
                disabled={busy}
                aria-pressed={value.voice === v}
                onClick={() => value.voice !== v && void save({ voice: v })}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
                  value.voice === v ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line text-ink-secondary hover:border-line-strong',
                )}
              >
                {v === 'marin' ? t('Soft voice', 'Suara lembut') : t('Deep voice', 'Suara dalam')}
              </button>
            ))}
          </div>
          {error ? (
            <p role="alert" className="mt-3 text-sm text-terracotta-dark">
              {error}
            </p>
          ) : null}
        </>
      ) : null}
    </Card>
  )
}

function PairForm({ onPaired }: { onPaired: () => void }) {
  const action = useAction()
  const { t } = useLang()
  const [deviceId, setDeviceId] = useState('')
  const [claim, setClaim] = useState<Claim | null>(null)
  const [pollError, setPollError] = useState('')
  useEffect(() => {
    if (!claim || claim.status !== 'pending') return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      api<Claim>(`/v1/device-claims/${claim.id}`, { signal: controller.signal })
        .then((next) => {
          if (!controller.signal.aborted) {
            setPollError('')
            setClaim(next)
            if (next.status === 'confirmed') onPaired()
          }
        })
        .catch((e) => {
          if (!controller.signal.aborted) setPollError(e.message)
        })
    }, 3000)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [claim, onPaired])

  return (
    <div className="space-y-4">
      <ol className="grid gap-2 sm:grid-cols-3">
        {[
          t('Find the ID on the QR label', 'Cari ID di label QR'),
          t('Enter it below', 'Masukkan di bawah'),
          t('Confirm on the bear', 'Konfirmasi di boneka'),
        ].map((s, i) => (
          <li key={s} className="rounded-2xl bg-cream p-3 text-xs text-brown-dark">
            <span className="mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-apricot text-[11px] font-semibold text-white">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(
            async () => setClaim(await api<Claim>('/v1/device-claims', { method: 'POST', body: { device_id: deviceId } })),
            t('Claim created. Confirm it on the companion.', 'Klaim dibuat. Konfirmasi di companion.'),
          )
        }}
      >
        <label className="block space-y-2 text-sm font-medium">
          <span className="text-brown-dark">{t('Device ID', 'ID perangkat')}</span>
          <input className={inputClass} required value={deviceId} onChange={(e) => setDeviceId(e.target.value)} placeholder="e.g. 3f2a…" data-autofocus />
        </label>
        <p className="text-xs text-ink-muted">
          {t('Never enter Wi-Fi passwords or factory keys on this page.', 'Jangan pernah memasukkan kata sandi Wi-Fi atau kunci pabrik di halaman ini.')}
        </p>
        <Button type="submit" loading={action.busy} fullWidth>
          {t('Start pairing', 'Mulai menghubungkan')}
        </Button>
      </form>
      <Feedback {...action} />
      <Feedback error={pollError} />
      {claim ? (
        <div className="space-y-2 rounded-2xl border border-line p-4">
          <p className="text-sm font-medium text-brown-dark">
            {t('Status', 'Status')}: {words(claim.status)} · {t('expires', 'berakhir')} {date(claim.expires_at)}
          </p>
          {claim.status === 'pending' ? (
            <>
              <p className="text-xs text-ink-secondary">{t('Pass these values to the companion’s secure provisioning step.', 'Berikan nilai ini ke langkah provisioning aman di companion.')}</p>
              <input className={inputClass} readOnly value={claim.id} aria-label={t('Claim ID', 'ID klaim')} />
              <textarea className={inputClass} readOnly value={claim.challenge ?? ''} aria-label={t('Challenge', 'Tantangan')} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function DeviceCard({ device, reload }: { device: Device; reload: () => void }) {
  const action = useAction()
  const { t } = useLang()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(device.name)
  const [confirm, setConfirm] = useState(false)
  return (
    <Card padding="lg">
      <div className="flex items-center gap-3">
        <img src="/images/companion/plush.webp" alt="" className="h-12 w-12 rounded-2xl bg-cream object-contain p-1" />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void action.run(async () => {
                  await api(`/v1/devices/${device.id}`, { method: 'PATCH', body: { name, version: device.version } })
                  setEditing(false)
                  reload()
                })
              }}
            >
              <input className={cn(inputClass, 'h-9 py-1')} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
              <Button size="sm" type="submit" loading={action.busy}>
                {t('Save', 'Simpan')}
              </Button>
            </form>
          ) : (
            <>
              <p className="truncate font-semibold text-brown-dark">{device.name}</p>
              <p className="text-xs text-ink-muted">
                {words(device.status)} · {device.last_seen_at ? date(device.last_seen_at) : t('Never seen', 'Belum pernah aktif')}
              </p>
            </>
          )}
        </div>
        {!editing ? (
          <div className="flex gap-1">
            <button type="button" onClick={() => setEditing(true)} className="rounded-xl p-2 text-ink-muted hover:bg-muted hover:text-brown-dark" aria-label={t('Rename', 'Ganti nama')}>
              <Pencil className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setConfirm(true)} className="rounded-xl p-2 text-ink-muted hover:bg-terracotta-soft hover:text-terracotta-dark" aria-label={t('Unpair', 'Putuskan')}>
              <Unplug className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>
      {confirm ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-terracotta-soft p-3 text-sm text-terracotta-dark">
          {t('Unpair and revoke its credential?', 'Putuskan dan cabut kredensialnya?')}
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
              {t('Cancel', 'Batal')}
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={action.busy}
              onClick={() =>
                void action.run(async () => {
                  await api(`/v1/devices/${device.id}`, { method: 'DELETE' })
                  reload()
                }, t('Device unpaired.', 'Perangkat diputuskan.'))
              }
            >
              {t('Unpair', 'Putuskan')}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="mt-2">
        <Feedback {...action} />
      </div>
    </Card>
  )
}
