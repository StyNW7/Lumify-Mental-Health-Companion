import { useState } from 'react'
import { Pencil, Plus, Trash2, Heart, User, CalendarDays, Target, Brain } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { api } from '../../api/client'
import type { Memory, Preferences } from '../../api/schema'
import { Button, IconButton } from '../../components/ui/Button'
import { Toggle } from '../../components/ui/Controls'
import { Modal } from '../../components/ui/Modal'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { cn } from '../../lib/cn'
import { Screen, Panel, Feedback, RemoteState } from './shared'
import { inputClass, useRemote, useAction, words, date } from './state'
import { useLang } from '../../i18n'

const personalityHints = {
  calm: { en: 'Slow, gentle, gives you room.', id: 'Pelan, lembut, memberi ruang.' },
  friendly: { en: 'Warm and relaxed, like a friend.', id: 'Hangat dan santai, seperti teman.' },
  encouraging: { en: 'Reminds you of your strengths.', id: 'Mengingatkan kekuatanmu.' },
} as const

type Category = Memory['category']
const categories: Category[] = ['preference', 'person', 'event', 'goal']
const categoryMeta: Record<Category, { icon: LucideIcon; tone: string }> = {
  preference: { icon: Heart, tone: 'bg-apricot-100 text-apricot-800' },
  person: { icon: User, tone: 'bg-sage-soft text-sage-deep' },
  event: { icon: CalendarDays, tone: 'bg-custard-soft text-brown-dark' },
  goal: { icon: Target, tone: 'bg-terracotta-soft text-terracotta-dark' },
}
const categoryHints: Record<Category, { en: string; id: string }> = {
  preference: { en: 'e.g. I like short answers when I am tired.', id: 'mis. Aku suka jawaban singkat saat lelah.' },
  person: { en: 'e.g. My sister Dina is the one I talk to most.', id: 'mis. Kakakku Dina adalah orang yang paling sering kuajak bicara.' },
  event: { en: 'e.g. My thesis proposal seminar is next month.', id: 'mis. Seminar proposal skripsiku bulan depan.' },
  goal: { en: 'e.g. Sleep before midnight on weekdays.', id: 'mis. Tidur sebelum tengah malam di hari kerja.' },
}

export function PersonalizationPage() {
  const remote = useRemote<Preferences>('/v1/me/preferences')
  const { t } = useLang()
  return (
    <Screen
      title={t('Personalization', 'Personalisasi')}
      description={t('Choose how Lumify responds and which memories you keep.', 'Pilih cara Lumify merespons dan memori mana yang kamu simpan.')}
    >
      <RemoteState remote={remote} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:items-stretch">
        {remote.value && (
          <PreferenceForm
            key={remote.value.version}
            value={remote.value}
            reload={remote.reload}
          />
        )}
        <MemoriesPanel memoryEnabled={remote.value?.memory_enabled} />
      </div>
    </Screen>
  )
}

/** Saved memories as a compact list; adding and editing happen in a dialog. */
function MemoriesPanel({ memoryEnabled }: { memoryEnabled?: boolean }) {
  const memory = useRemote<Memory[]>('/v1/memories', true)
  const { t } = useLang()
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const [editing, setEditing] = useState<Memory | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Memory | null>(null)
  const items = memory.value ?? []
  const shown = filter === 'all' ? items : items.filter((m) => m.category === filter)

  return (
    <Panel className="flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[17px] font-semibold text-brown-dark">
            <Brain className="h-[18px] w-[18px] text-apricot" aria-hidden="true" />
            {t('Approved memories', 'Memori yang disetujui')}
            {items.length ? <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-ink-secondary">{items.length}</span> : null}
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {t('Small facts Lumify may remember, only if you allow it.', 'Hal kecil yang boleh diingat Lumify, hanya jika kamu izinkan.')}
          </p>
        </div>
        <Button size="sm" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t('Add memory', 'Tambah memori')}
        </Button>
      </div>

      {memoryEnabled === false ? (
        <p className="rounded-2xl border border-custard/60 bg-cream-tint px-4 py-3 text-xs leading-relaxed text-brown">
          {t('Lumify is not using these right now. Turn on “Use approved memories” to let it.', 'Lumify sedang tidak memakai memori ini. Nyalakan “Gunakan memori yang disetujui” untuk mengizinkannya.')}
        </p>
      ) : null}

      {items.length > 0 ? (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5" role="group" aria-label={t('Filter by category', 'Saring berdasarkan kategori')}>
          {(['all', ...categories] as const).map((c) => {
            const count = c === 'all' ? items.length : items.filter((m) => m.category === c).length
            return (
              <button
                key={c}
                type="button"
                aria-pressed={filter === c}
                onClick={() => setFilter(c)}
                className={cn(
                  'shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-lumify',
                  filter === c
                    ? 'border-brown bg-brown text-cream'
                    : 'border-line bg-surface text-ink-secondary hover:border-apricot-300 hover:text-brown-dark',
                )}
              >
                {c === 'all' ? t('All', 'Semua') : words(c)} <span className="opacity-70">{count}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <RemoteState remote={memory} empty={!memory.loading && !items.length} />

      {shown.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {shown.map((m) => {
            const meta = categoryMeta[m.category]
            const Icon = meta.icon
            return (
              <li key={`${m.id}:${m.version}`} className="group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-cream-tint/60">
                <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', meta.tone)} title={words(m.category)}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={() => setEditing(m)}
                  className="min-w-0 flex-1 text-left"
                  aria-label={t(`Edit memory: ${m.text}`, `Ubah memori: ${m.text}`)}
                >
                  <span className="line-clamp-2 block text-sm leading-relaxed text-brown-dark">{m.text}</span>
                  <span className="mt-0.5 block text-[11px] text-ink-muted">
                    {words(m.category)} · {date(m.updated_at)}
                  </span>
                </button>
                <div className="flex shrink-0 gap-1 opacity-100 transition-opacity sm:opacity-60 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <IconButton variant="ghost" label={t('Edit', 'Ubah')} className="h-9 w-9 rounded-xl" onClick={() => setEditing(m)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton variant="ghost" label={t('Delete', 'Hapus')} className="h-9 w-9 rounded-xl hover:text-terracotta-dark" onClick={() => setDeleting(m)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            )
          })}
        </ul>
      ) : items.length > 0 ? (
        <p className="py-4 text-center text-sm text-ink-muted">{t('No memories in this category.', 'Belum ada memori di kategori ini.')}</p>
      ) : null}

      <div className="!mt-auto hidden items-end gap-4 pt-6 xl:flex">
        <LumifyBear pose="reading" scale={0.45} />
        <div className="mb-2 rounded-2xl rounded-bl-sm bg-cream px-4 py-3 text-sm leading-relaxed">
          <p className="font-semibold text-brown-dark">{t('You are in charge of what I remember.', 'Kamu yang menentukan apa yang aku ingat.')}</p>
          <p className="mt-0.5 text-ink-secondary">
            {t(
              'I only keep what is on this list. Edit or delete anything, any time, and I will forget it.',
              'Aku hanya menyimpan yang ada di daftar ini. Ubah atau hapus kapan saja, dan aku akan melupakannya.',
            )}
          </p>
        </div>
      </div>

      <MemoryDialog
        key={editing === 'new' ? 'new' : editing ? `${editing.id}:${editing.version}` : 'closed'}
        memory={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null)
          memory.reload()
        }}
        onDelete={(m) => {
          setEditing(null)
          setDeleting(m)
        }}
      />
      <DeleteMemoryDialog
        memory={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          setDeleting(null)
          memory.reload()
        }}
      />
    </Panel>
  )
}

function MemoryDialog({
  memory,
  onClose,
  onSaved,
  onDelete,
}: {
  memory: Memory | 'new' | null
  onClose: () => void
  onSaved: () => void
  onDelete: (memory: Memory) => void
}) {
  const existing = memory && memory !== 'new' ? memory : null
  const [text, setText] = useState(existing?.text ?? '')
  const [category, setCategory] = useState<Category>(existing?.category ?? 'preference')
  const action = useAction()
  const { t } = useLang()
  const save = () =>
    void action.run(async () => {
      if (!text.trim()) throw new Error(t('Write the memory first.', 'Tulis memorinya dulu.'))
      if (existing) {
        await api(`/v1/memories/${existing.id}`, {
          method: 'PATCH',
          body: { text: text.trim(), category, version: existing.version },
        })
      } else {
        await api('/v1/memories', { method: 'POST', body: { text: text.trim(), category } })
      }
      onSaved()
    })
  return (
    <Modal
      open={!!memory}
      onClose={onClose}
      size="sm"
      title={existing ? t('Edit memory', 'Ubah memori') : t('Add a memory', 'Tambah memori')}
      description={t('Lumify only uses memories you save here, in Personal mode.', 'Lumify hanya memakai memori yang kamu simpan di sini, dalam mode Personal.')}
      footer={
        <>
          {existing ? (
            <Button variant="ghost" className="sm:mr-auto hover:text-terracotta-dark" onClick={() => onDelete(existing)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              {t('Delete', 'Hapus')}
            </Button>
          ) : null}
          <Button variant="secondary" onClick={onClose}>
            {t('Cancel', 'Batal')}
          </Button>
          <Button loading={action.busy} onClick={save}>
            {existing ? t('Save changes', 'Simpan perubahan') : t('Save memory', 'Simpan memori')}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-brown-dark">{t('Category', 'Kategori')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((c) => {
              const Icon = categoryMeta[c].icon
              return (
                <label
                  key={c}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    category === c
                      ? 'border-apricot bg-apricot-50 text-brown-dark ring-2 ring-apricot/15'
                      : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-brown-dark',
                  )}
                >
                  <input type="radio" name="memory-category" className="sr-only" checked={category === c} onChange={() => setCategory(c)} />
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {words(c)}
                </label>
              )
            })}
          </div>
        </fieldset>
        <label className="block space-y-2 text-sm font-medium">
          <span className="text-brown-dark">{t('Memory', 'Memori')}</span>
          <textarea
            data-autofocus
            className={cn(inputClass, 'min-h-[110px] resize-y')}
            required
            maxLength={500}
            value={text}
            placeholder={t(categoryHints[category])}
            onChange={(e) => setText(e.target.value)}
          />
          <span className="block text-right text-[11px] font-normal text-ink-muted tabular">{text.length}/500</span>
        </label>
        <Feedback error={action.error} />
      </form>
    </Modal>
  )
}

function DeleteMemoryDialog({ memory, onClose, onDeleted }: { memory: Memory | null; onClose: () => void; onDeleted: () => void }) {
  const action = useAction()
  const { t } = useLang()
  return (
    <Modal
      open={!!memory}
      onClose={onClose}
      size="sm"
      title={t('Delete this memory?', 'Hapus memori ini?')}
      description={t('Lumify will stop using it right away. This cannot be undone.', 'Lumify langsung berhenti memakainya. Ini tidak bisa dibatalkan.')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('Keep it', 'Simpan saja')}
          </Button>
          <Button
            variant="danger"
            loading={action.busy}
            onClick={() =>
              memory &&
              void action.run(async () => {
                await api(`/v1/memories/${memory.id}`, { method: 'DELETE' })
                onDeleted()
              })
            }
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {t('Delete', 'Hapus')}
          </Button>
        </>
      }
    >
      {memory ? <p className="rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed text-brown-dark">“{memory.text}”</p> : null}
      <Feedback error={action.error} />
    </Modal>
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
        <fieldset className="space-y-3 [container-type:inline-size]">
          <legend className="text-[17px] font-semibold text-brown-dark">
            {t('Personality', 'Kepribadian')}
          </legend>
          <p className="text-sm text-ink-secondary">
            {t('Choose the tone that feels right for you.', 'Pilih nada bicara yang terasa pas untukmu.')}
          </p>
          <div className="grid gap-3 [@container(min-width:32rem)]:grid-cols-3">
            {(['calm', 'friendly', 'encouraging'] as const).map(
              (personality) => (
                <label
                  key={personality}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${form.personality === personality ? 'border-apricot bg-apricot-50 ring-2 ring-apricot/15' : 'border-line bg-surface hover:border-line-strong'}`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      className="h-4 w-4 shrink-0 accent-brown"
                      type="radio"
                      name="personality"
                      value={personality}
                      checked={form.personality === personality}
                      onChange={() => setForm({ ...form, personality })}
                    />
                    <span className="text-sm font-semibold text-brown-dark">{words(personality)}</span>
                  </span>
                  <span className="mt-1.5 block pl-[26px] text-xs leading-relaxed text-ink-secondary">
                    {t(personalityHints[personality])}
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
                <span className="flex items-center gap-2.5">
                  <input
                    className="h-4 w-4 shrink-0 accent-brown"
                    type="radio"
                    name="voice"
                    value={voice}
                    checked={form.voice === voice}
                    onChange={() => setForm({ ...form, voice })}
                  />
                  <span className="font-semibold text-brown-dark">{voice === 'marin' ? t('Soft voice', 'Suara lembut') : t('Deep voice', 'Suara dalam')}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-4">
          <Toggle
            checked={form.listen_first}
            onChange={(v) => setForm({ ...form, listen_first: v })}
            label={t('Listen first, suggest later', 'Dengarkan dulu, beri saran kemudian')}
            description={t('Lumify asks before giving tips.', 'Lumify bertanya dulu sebelum memberi saran.')}
          />
          <Toggle
            checked={form.memory_enabled}
            onChange={(v) => setForm({ ...form, memory_enabled: v })}
            label={t('Use approved memories', 'Gunakan memori yang disetujui')}
            description={t('Only the memories in your list.', 'Hanya memori yang ada di daftarmu.')}
          />
          <Toggle
            checked={form.mood_history_enabled ?? false}
            onChange={(v) => setForm({ ...form, mood_history_enabled: v })}
            label={t('Use my mood history in Personal mode', 'Gunakan riwayat mood di mode Personal')}
            description={t(
              'Up to seven check-ins from the past week. Private mode never uses them, and the AI never changes your entries.',
              'Hingga tujuh check-in dari seminggu terakhir. Mode Privat tidak memakainya, dan AI tidak pernah mengubah catatanmu.',
            )}
          />
        </div>
        <Button type="submit" loading={action.busy}>
          {t('Save preferences', 'Simpan preferensi')}
        </Button>
        <Feedback {...action} />
      </form>
    </Panel>
  )
}
