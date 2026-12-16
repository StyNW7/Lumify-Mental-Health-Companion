import { trendRange } from '../../api/dates'
import { useState } from 'react'
import { CheckIn } from './CheckIn'
import { BreathingCircle, GroundingSteps } from '../../components/dashboard/Grounding'
import { TrendChart } from './TrendChart'
import { Badge } from '../../components/ui/Badge'
import { PrivacyNote } from '../../components/ui/Feedback'
import { api } from '../../api/client'
import type {
  MoodEntry,
  Memory,
  Preferences,
  Trends,
  ContentItem,
} from '../../api/schema'
import { Button } from '../../components/ui/Button'
import { Screen, Panel, Field, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, date, words } from './state'
import { useLang } from '../../i18n'

export function MoodPage() {
  const remote = useRemote<MoodEntry[]>('/v1/mood-entries', true)
  const trend = useRemote<Trends>(`/v1/mood-trends?${trendRange()}`)
  const action = useAction()
  const { t } = useLang()
  return (
    <Screen
      title={t('Mood patterns', 'Pola suasana hati')}
      description={t('Your own check-ins. These labels are not a clinical score.', 'Check-in milikmu sendiri. Label ini bukan skor klinis.')}
    >
      <CheckIn
        entries={remote.value}
        onSaved={() => {
          remote.reload()
          trend.reload()
        }}
      />
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">
          {t('Mood overview', 'Ringkasan mood')}
        </h2>
        <RemoteState remote={trend} />
        {trend.value && <TrendChart value={trend.value} />}
        <PrivacyNote>
          {t('Counts of recorded labels, not a clinical score.', 'Jumlah label yang tercatat, bukan skor klinis.')}
        </PrivacyNote>
      </Panel>
      <Panel>
        <h2 className="text-[17px] font-semibold text-brown-dark">{t('Your history', 'Riwayatmu')}</h2>
        <RemoteState remote={remote} empty={!remote.value?.length} />
        {remote.value?.map((m) => (
          <div
            key={m.id}
            className="flex items-center justify-between gap-4 border-b border-line py-3"
          >
            <div>
              <p className="font-medium text-brown-dark">{words(m.label)}</p>
              <p className="text-sm text-ink-secondary">
                {date(m.occurred_at)} · {m.source === 'check_in' ? t('Check-in', 'Check-in') : t('Conversation', 'Percakapan')}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              disabled={action.busy}
              onClick={() => {
                if (window.confirm(t('Delete this check-in?', 'Hapus check-in ini?')))
                  void action.run(async () => {
                    await api(`/v1/mood-entries/${m.id}`, { method: 'DELETE' })
                    remote.reload()
                    trend.reload()
                  }, t('Deleted.', 'Terhapus.'))
              }}
            >
              {t('Delete', 'Hapus')}
            </Button>
          </div>
        ))}
      </Panel>
    </Screen>
  )
}
export function PersonalizationPage() {
  const remote = useRemote<Preferences>('/v1/me/preferences')
  const memory = useRemote<Memory[]>('/v1/memories', true)
  const action = useAction()
  const [text, setText] = useState('')
  const [category, setCategory] = useState<Memory['category']>('preference')
  const { t } = useLang()
  return (
    <Screen
      title={t('Personalization', 'Personalisasi')}
      description={t('Choose how Lumify responds and which memories you keep.', 'Pilih cara Lumify merespons dan memori mana yang kamu simpan.')}
    >
      <RemoteState remote={remote} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.25fr_1fr]">
        {remote.value && (
          <PreferenceForm
            key={remote.value.version}
            value={remote.value}
            reload={remote.reload}
          />
        )}
        <Panel>
          <h2 className="text-[17px] font-semibold text-brown-dark">{t('Approved memories', 'Memori yang disetujui')}</h2>
          <p className="text-sm text-ink-secondary">
            {t('Small facts Lumify may remember, only if you allow it.', 'Hal kecil yang boleh diingat Lumify, hanya jika kamu izinkan.')}
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              void action.run(async () => {
                await api('/v1/memories', {
                  method: 'POST',
                  body: { text, category },
                })
                setText('')
                memory.reload()
              })
            }}
          >
            <Field label={t('Memory', 'Memori')}>
              <textarea
                className={inputClass}
                required
                maxLength={500}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </Field>
            <Field label={t('Category', 'Kategori')}>
              <select
                className={inputClass}
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
              >
                {['preference', 'person', 'event', 'goal'].map((c) => (
                  <option key={c} value={c}>
                    {words(c)}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit" loading={action.busy}>
              {t('Add memory', 'Tambah memori')}
            </Button>
            <Feedback {...action} />
          </form>
          <RemoteState remote={memory} empty={!memory.value?.length} />
          {memory.value?.map((m) => (
            <MemoryCard
              key={`${m.id}:${m.version}`}
              memory={m}
              reload={memory.reload}
            />
          ))}
        </Panel>
      </div>
    </Screen>
  )
}
function MemoryCard({
  memory,
  reload,
}: {
  memory: Memory
  reload: () => void
}) {
  const [text, setText] = useState(memory.text)
  const action = useAction()
  const { t } = useLang()
  return (
    <form
      className="space-y-3 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        void action.run(async () => {
          await api(`/v1/memories/${memory.id}`, {
            method: 'PATCH',
            body: { text, category: memory.category, version: memory.version },
          })
          reload()
        })
      }}
    >
      <Field label={words(memory.category)}>
        <textarea
          className={inputClass}
          required
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </Field>
      <Button type="submit" loading={action.busy}>
        {t('Save memory', 'Simpan memori')}
      </Button>
      <Button
        type="button"
        variant="ghost"
        disabled={action.busy}
        onClick={() => {
          if (window.confirm(t('Delete this memory?', 'Hapus memori ini?')))
            void action.run(async () => {
              await api(`/v1/memories/${memory.id}`, { method: 'DELETE' })
              reload()
            }, t('Deleted.', 'Terhapus.'))
        }}
      >
        {t('Delete', 'Hapus')}
      </Button>
      <Feedback {...action} />
    </form>
  )
}
function PreferenceForm({
  value,
  reload,
}: {
  value: Preferences
  reload: () => void
}) {
  const [form, setForm] = useState(value)
  const action = useAction()
  const { t } = useLang()
  return (
    <Panel>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void action.run(async () => {
            await api('/v1/me/preferences', { method: 'PUT', body: form })
            reload()
          })
        }}
      >
        <fieldset className="space-y-3">
          <legend className="text-[17px] font-semibold text-brown-dark">
            {t('Personality', 'Kepribadian')}
          </legend>
          <p className="text-sm text-ink-secondary">
            {t('Choose the tone that feels right for you.', 'Pilih nada bicara yang terasa pas untukmu.')}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {(['calm', 'friendly', 'encouraging'] as const).map(
              (personality) => (
                <label
                  key={personality}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${form.personality === personality ? 'border-apricot bg-apricot-50 ring-2 ring-apricot/15' : 'border-line bg-surface hover:border-line-strong'}`}
                >
                  <input
                    className="mr-2 accent-brown"
                    type="radio"
                    name="personality"
                    value={personality}
                    checked={form.personality === personality}
                    onChange={() => setForm({ ...form, personality })}
                  />
                  <span className="text-sm font-semibold text-brown-dark">
                    {words(personality)}
                  </span>
                </label>
              ),
            )}
          </div>
        </fieldset>
        <fieldset className="space-y-3">
          <legend className="text-[17px] font-semibold text-brown-dark">
            {t('Voice', 'Suara')}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['marin', 'cedar'] as const).map((voice) => (
              <label
                key={voice}
                className={`cursor-pointer rounded-2xl border p-5 transition ${form.voice === voice ? 'border-apricot bg-apricot-50 ring-2 ring-apricot/15' : 'border-line bg-surface hover:border-line-strong'}`}
              >
                <input
                  className="mr-2 accent-brown"
                  type="radio"
                  name="voice"
                  value={voice}
                  checked={form.voice === voice}
                  onChange={() => setForm({ ...form, voice })}
                />
                <span className="font-semibold text-brown-dark">{voice === 'marin' ? t('Soft voice', 'Suara lembut') : t('Deep voice', 'Suara dalam')}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex gap-3 text-sm text-brown-dark">
          <input
            type="checkbox"
            className="accent-brown"
            checked={form.listen_first}
            onChange={(e) =>
              setForm({ ...form, listen_first: e.target.checked })
            }
          />
          {t('Listen first, suggest later', 'Dengarkan dulu, beri saran kemudian')}
        </label>
        <label className="flex gap-3 text-sm text-brown-dark">
          <input
            type="checkbox"
            className="accent-brown"
            checked={form.memory_enabled}
            onChange={(e) =>
              setForm({ ...form, memory_enabled: e.target.checked })
            }
          />
          {t('Use approved memories', 'Gunakan memori yang disetujui')}
        </label>
        <label className="flex gap-3 text-sm text-brown-dark">
          <input type="checkbox" className="accent-brown" checked={form.mood_history_enabled ?? false}
            onChange={(e) => setForm({ ...form, mood_history_enabled: e.target.checked })} />
          {t('Use my mood history in Personal mode', 'Gunakan riwayat mood di mode Personal')}
        </label>
        <p className="text-sm text-ink-secondary">
          {t(
            'Lumify can use up to seven check-ins from the past week. Private mode excludes them. Your mood entries are never changed by the AI.',
            'Lumify dapat memakai hingga tujuh check-in dari minggu lalu. Mode Privat tidak memakainya. Catatan mood-mu tidak pernah diubah oleh AI.',
          )}
        </p>
        <Button type="submit" loading={action.busy}>
          {t('Save preferences', 'Simpan preferensi')}
        </Button>
        <Feedback {...action} />
      </form>
    </Panel>
  )
}
export function ContentPage({ coach = false }: { coach?: boolean }) {
  const { t, locale } = useLang()
  const remote = useRemote<ContentItem[]>(`${coach ? '/v1/parent-coach' : '/v1/toolkit'}?locale=${locale}`, true)
  return (
    <Screen
      title={coach ? t('Parent coach', 'Panduan pendamping') : t('Grounding & breathing', 'Grounding & napas')}
      description={
        coach
          ? t('Short guides for listening and supporting someone, without intruding.', 'Panduan singkat untuk mendengar dan mendukung seseorang, tanpa mencampuri.')
          : t('Short guided exercises for calmer moments. Try one whenever you need it.', 'Latihan singkat terpandu untuk momen yang lebih tenang. Coba kapan pun kamu butuh.')
      }
    >
      {!coach && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel>
            <h2 className="text-[17px] font-semibold text-brown-dark">{t('Breathe with me', 'Bernapas bersamaku')}</h2>
            <p className="text-sm text-ink-secondary">{t('In 4, hold 4, out 6. One minute is enough.', 'Tarik 4, tahan 4, hembuskan 6. Satu menit sudah cukup.')}</p>
            <BreathingCircle minutes={1} />
          </Panel>
          <Panel>
            <h2 className="text-[17px] font-semibold text-brown-dark">{t('Grounding 5-4-3-2-1', 'Grounding 5-4-3-2-1')}</h2>
            <GroundingSteps />
          </Panel>
        </div>
      )}
      <RemoteState remote={remote} empty={!remote.value?.length} />
      {remote.value?.map((c) => (
        <Panel key={c.id}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-semibold text-brown-dark">{c.title}</h2>
            <Badge tone="cream">{words(c.kind)}</Badge>
          </div>
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-ink">
            {c.steps.map((s, i) => (
              <li key={i}>
                {s.text}
                {s.duration_seconds > 0 && (
                  <span className="block text-xs text-ink-muted">
                    {s.duration_seconds} {t('seconds', 'detik')}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </Panel>
      ))}
    </Screen>
  )
}
