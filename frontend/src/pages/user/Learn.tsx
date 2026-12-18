import { useMemo, useState } from 'react'
import { ArrowRight, Bookmark, BookmarkCheck, CheckCircle2, Clock, GraduationCap, Search, Sparkles } from 'lucide-react'
import { PageHeader, EmptyState } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { ButtonLink, Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { Progress } from '../../components/ui/Controls'
import { LumifyBear } from '../../components/ui/LumifyBear'
import { useLang } from '../../i18n'
import { cn } from '../../lib/cn'
import { readStorage, writeStorage } from '../../lib/storage'
import { articles, topics } from '../../content/articles'
import type { Article, Topic } from '../../content/articles'

const READ_KEY = 'lumify.learn.read'
const SAVED_KEY = 'lumify.learn.saved'

const topicOf = (value: Topic) => topics.find((t) => t.value === value)!

/** Grow · mindfulness and mental-health education, written for Indonesian young adults. */
export default function LearnPage() {
  const { t } = useLang()
  const [topic, setTopic] = useState<Topic | 'all' | 'saved'>('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [read, setRead] = useState<string[]>(() => readStorage<string[]>(READ_KEY, []))
  const [saved, setSaved] = useState<string[]>(() => readStorage<string[]>(SAVED_KEY, []))

  const toggleSaved = (id: string) => {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]
    setSaved(next)
    writeStorage(SAVED_KEY, next)
  }
  const markRead = (id: string) => {
    if (read.includes(id)) return
    const next = [...read, id]
    setRead(next)
    writeStorage(READ_KEY, next)
  }

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return articles.filter((a) => {
      if (topic === 'saved' && !saved.includes(a.id)) return false
      if (topic !== 'all' && topic !== 'saved' && a.topic !== topic) return false
      if (!q) return true
      return [a.title.en, a.title.id, a.summary.en, a.summary.id].join(' ').toLowerCase().includes(q)
    })
  }, [topic, query, saved])

  const featured = articles.find((a) => !read.includes(a.id)) ?? articles[0]
  const open = articles.find((a) => a.id === openId) ?? null
  const progress = Math.round((read.length / articles.length) * 100)

  return (
    <>
      <PageHeader
        title={t('Learn & grow', 'Belajar & bertumbuh')}
        description={t(
          'Short, practical reads about stress, sleep, screens and feelings. Understanding your mind is the first step to caring for it.',
          'Bacaan singkat dan praktis tentang stres, tidur, layar, dan perasaan. Memahami pikiranmu adalah langkah pertama untuk merawatnya.',
        )}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* Featured */}
        <button type="button" onClick={() => setOpenId(featured.id)} className="group text-left">
          <Card padding="none" interactive className="relative h-full overflow-hidden">
            <div
              className="absolute inset-0 opacity-90"
              style={{ background: `radial-gradient(120% 120% at 100% 0%, ${topicOf(featured.topic).color}33, transparent 60%)` }}
              aria-hidden="true"
            />
            <div className="relative flex h-full flex-col gap-6 p-7 pb-0 sm:flex-row sm:items-stretch sm:p-9 sm:pb-0">
              <div className="flex min-w-0 flex-1 flex-col sm:pb-9">
                <p className="inline-flex items-center gap-1.5 rounded-full bg-surface/80 px-3 py-1 text-xs font-semibold text-apricot-800 shadow-card">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Recommended for you', 'Rekomendasi untukmu')}
                </p>
                <h2 className="mt-4 font-serif text-[30px] leading-[1.15] text-brown-dark sm:text-[34px]">{t(featured.title)}</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-[15px]">{t(featured.summary)}</p>
                <span className="hidden flex-1 sm:block" aria-hidden="true" />
                <span className="mt-8 inline-flex h-11 items-center gap-2 self-start rounded-full bg-gradient-to-b from-apricot-400 to-apricot px-5 text-sm font-semibold text-white shadow-apricot-glow transition-[filter] group-hover:brightness-[1.06]">
                  {t('Start reading', 'Mulai membaca')}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </div>
              <LumifyBear pose={featured.pose} className="mx-auto w-44 self-end sm:mx-0 sm:w-56 lg:w-64" />
            </div>
          </Card>
        </button>

        <Card padding="lg" className="flex flex-col">
          <GraduationCap className="h-6 w-6 text-apricot-700" aria-hidden="true" />
          <h2 className="mt-3 text-[15px] font-semibold text-brown-dark">{t('Your learning', 'Progres belajarmu')}</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            {read.length}/{articles.length} {t('articles read', 'artikel dibaca')}
          </p>
          <Progress value={progress} className="mt-4" />
          <ul className="mt-5 grid gap-x-6 gap-y-2 sm:grid-cols-2 xl:grid-cols-1">
            {topics.map((tp) => {
              const total = articles.filter((a) => a.topic === tp.value).length
              const done = articles.filter((a) => a.topic === tp.value && read.includes(a.id)).length
              return (
                <li key={tp.value} className="flex items-center gap-2.5 text-sm">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: tp.color }} aria-hidden="true" />
                  <span className="flex-1 truncate text-ink-secondary">{t(tp.label)}</span>
                  <span className="tabular text-xs text-ink-muted">
                    {done}/{total}
                  </span>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(['all', ...topics.map((x) => x.value), 'saved'] as const).map((value) => {
            const active = topic === value
            const label =
              value === 'all' ? t('All topics', 'Semua topik') : value === 'saved' ? t('Saved', 'Disimpan') : t(topicOf(value).label)
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(value)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition',
                  active ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-brown-dark',
                )}
              >
                {value === 'saved' ? <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                {label}
              </button>
            )
          })}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">{t('Search articles', 'Cari artikel')}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search articles…', 'Cari artikel…')}
            className="h-11 w-full rounded-2xl border border-line bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-apricot focus:outline-none focus:ring-[3px] focus:ring-apricot/20"
          />
        </label>
      </div>

      <p className="mt-4 text-sm text-ink-muted">
        {t(`Showing ${list.length} of ${articles.length} articles`, `Menampilkan ${list.length} dari ${articles.length} artikel`)}
      </p>

      {list.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={GraduationCap}
          bear="reading"
          title={t('No articles here yet', 'Belum ada artikel di sini')}
          description={t('Try another topic, or save articles to read later.', 'Coba topik lain, atau simpan artikel untuk dibaca nanti.')}
        />
      ) : (
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((a) => (
            <li key={a.id}>
              <ArticleCard
                article={a}
                read={read.includes(a.id)}
                saved={saved.includes(a.id)}
                onOpen={() => setOpenId(a.id)}
                onSave={() => toggleSaved(a.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <p className="mt-8 text-center text-xs text-ink-muted">
        {t(
          'Educational content, not a diagnosis or a substitute for professional care.',
          'Konten edukasi, bukan diagnosis atau pengganti layanan profesional.',
        )}
      </p>

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? t(topicOf(open.topic).label) : ''} size="lg">
        {open ? (
          <Reader
            article={open}
            read={read.includes(open.id)}
            saved={saved.includes(open.id)}
            onRead={() => markRead(open.id)}
            onSave={() => toggleSaved(open.id)}
          />
        ) : null}
      </Modal>
    </>
  )
}

function ArticleCard({
  article,
  read,
  saved,
  onOpen,
  onSave,
}: {
  article: Article
  read: boolean
  saved: boolean
  onOpen: () => void
  onSave: () => void
}) {
  const { t } = useLang()
  const tp = topicOf(article.topic)
  return (
    <Card padding="none" interactive className="group relative flex h-full flex-col overflow-hidden">
      <button type="button" onClick={onOpen} className="flex flex-1 flex-col text-left">
        <div
          className="relative flex h-40 items-end justify-center overflow-hidden"
          style={{ background: `linear-gradient(160deg, ${tp.color}26, ${tp.color}0d 60%, transparent)` }}
        >
          <span className="dot-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <span
            className="absolute left-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-card"
            style={{ background: tp.color }}
          >
            {t(tp.label)}
          </span>
          <LumifyBear pose={article.pose} scale={0.55} className="relative mb-2 transition-transform duration-500 ease-lumify group-hover:-translate-y-1 group-hover:scale-105" />
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-[16px] font-semibold leading-snug tracking-headline text-brown-dark">{t(article.title)}</h3>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary">{t(article.summary)}</p>
          <div className="mt-auto flex items-center gap-3 pt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.minutes} {t('min read', 'menit baca')}
            </span>
            {read ? (
              <span className="inline-flex items-center gap-1 text-sage-deep">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t('Read', 'Sudah dibaca')}
              </span>
            ) : null}
            <span className="ml-auto font-semibold text-brown">{t('Read →', 'Baca →')}</span>
          </div>
        </div>
      </button>
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? t('Remove from saved', 'Hapus dari simpanan') : t('Save for later', 'Simpan untuk nanti')}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-surface/90 text-brown shadow-card transition hover:scale-105"
      >
        {saved ? <BookmarkCheck className="h-4 w-4 text-apricot-700" /> : <Bookmark className="h-4 w-4" />}
      </button>
    </Card>
  )
}

function Reader({
  article,
  read,
  saved,
  onRead,
  onSave,
}: {
  article: Article
  read: boolean
  saved: boolean
  onRead: () => void
  onSave: () => void
}) {
  const { t } = useLang()
  return (
    <article>
      <div className="flex items-center gap-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {article.minutes} {t('min read', 'menit baca')}
        </span>
      </div>
      <h2 className="mt-2 font-serif text-[30px] leading-tight text-brown-dark">{t(article.title)}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">{t(article.summary)}</p>
      <div className="mt-6 space-y-6">
        {article.sections.map((s) => (
          <section key={s.heading.en}>
            <h3 className="text-[17px] font-semibold tracking-headline text-brown-dark">{t(s.heading)}</h3>
            {s.body ? <p className="mt-2 text-[15px] leading-[1.8] text-ink">{t(s.body)}</p> : null}
            {s.points ? (
              <ul className="mt-3 space-y-2">
                {s.points.map((p) => (
                  <li key={p.en} className="flex gap-3 text-[15px] leading-relaxed text-ink">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-apricot" aria-hidden="true" />
                    {t(p)}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
      <div className="mt-8 flex flex-col gap-4 rounded-3xl border border-apricot-200 bg-gradient-to-br from-apricot-50 to-cream p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <LumifyBear pose="excited" className="w-12" />
          <p className="text-sm font-medium text-brown-dark">{t('Put it into practice', 'Langsung praktikkan')}</p>
        </div>
        <ButtonLink to={article.practice.to} size="sm">
          {t(article.practice.label)}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </ButtonLink>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={onSave} aria-pressed={saved}>
          {saved ? <BookmarkCheck className="h-4 w-4 text-apricot-700" aria-hidden="true" /> : <Bookmark className="h-4 w-4" aria-hidden="true" />}
          {saved ? t('Saved', 'Disimpan') : t('Save for later', 'Simpan untuk nanti')}
        </Button>
        <Button variant={read ? 'secondary' : 'primary'} size="sm" onClick={onRead} disabled={read}>
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {read ? t('Marked as read', 'Sudah ditandai dibaca') : t('Mark as read', 'Tandai sudah dibaca')}
        </Button>
      </div>
    </article>
  )
}
