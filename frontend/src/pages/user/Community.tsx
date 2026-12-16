import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Brain,
  CloudMoon,
  Flag,
  Hand,
  HandHeart,
  HeartHandshake,
  Home,
  LifeBuoy,
  Map as MapIcon,
  MessageCircle,
  MessagesSquare,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Trophy,
  UserRound,
  UsersRound,
  VenetianMask,
  Wind,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '../../components/ui/Feedback'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Controls'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useLang } from '../../i18n'
import type { Text } from '../../i18n'
import { cn } from '../../lib/cn'
import { moodByValue, moodScale } from '../../lib/mood'
import type { MoodLevel } from '../../lib/mood'
import { readStorage, writeStorage } from '../../lib/storage'
import {
  crisisPattern,
  harshPattern,
  newAlias,
  personalInfoPattern,
  roomByKey,
  rooms,
  seedPosts,
  supportPhrases,
} from '../../content/community'
import type { Author, Post, ReactionKind, Reply, RoomKey } from '../../content/community'

const STORE_KEY = 'lumify.community.v2'
const MAX_POST = 500
const MAX_REPLY = 300

interface Store {
  alias: string
  posts: Post[]
  replies: Record<string, Reply[]>
  reactions: Record<string, ReactionKind[]>
  replyHugs: string[]
  reported: string[]
}

const roomIcons: Record<RoomKey, LucideIcon> = {
  open: MessagesSquare,
  burnout: Brain,
  night: CloudMoon,
  lonely: UsersRound,
  digital: Smartphone,
  family: Home,
  calm: Wind,
  wins: Trophy,
}

const reactionMeta: { kind: ReactionKind; icon: LucideIcon; label: Text }[] = [
  { kind: 'hug', icon: HandHeart, label: { en: 'Hug', id: 'Peluk' } },
  { kind: 'same', icon: UsersRound, label: { en: 'Me too', id: 'Aku juga' } },
  { kind: 'strength', icon: Sparkles, label: { en: 'You got this', id: 'Semangat' } },
]

type Identity = 'anon' | 'named'
type Sort = 'latest' | 'supported' | 'unanswered'
type Issue = 'crisis' | 'personal' | 'harsh' | null

function check(text: string, kind: 'post' | 'reply'): Issue {
  if (crisisPattern.test(text)) return 'crisis'
  if (personalInfoPattern.test(text)) return 'personal'
  if (kind === 'reply' && harshPattern.test(text)) return 'harsh'
  return null
}

const age = (item: { minutesAgo?: number; createdAt?: number }, now: number) =>
  item.createdAt ? Math.max(0, (now - item.createdAt) / 60000) : item.minutesAgo ?? 0

const initialsOf = (name: string) =>
  name
    .replace(/#\d+/, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

export default function CommunityPage() {
  const { t } = useLang()
  const { user } = useAuth()
  const { toast } = useToast()
  const [store, setStore] = useState<Store>(() => {
    const saved = readStorage<Partial<Store> | null>(STORE_KEY, null)
    const initial: Store = {
      alias: saved?.alias ?? newAlias(),
      posts: saved?.posts ?? [],
      replies: saved?.replies ?? {},
      reactions: saved?.reactions ?? {},
      replyHugs: saved?.replyHugs ?? [],
      reported: saved?.reported ?? [],
    }
    // Keep one anonymous name per device, so a conversation stays coherent.
    if (!saved?.alias) writeStorage(STORE_KEY, initial)
    return initial
  })
  const [room, setRoom] = useState<RoomKey | 'all'>('all')
  const [sort, setSort] = useState<Sort>('latest')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [now] = useState(() => Date.now())

  const save = (next: Store) => {
    setStore(next)
    writeStorage(STORE_KEY, next)
  }

  const me = (identity: Identity): Author => (identity === 'named' && user?.name ? { kind: 'named', name: user.name } : { kind: 'anon', name: store.alias })

  const all = useMemo(
    () => [...store.posts, ...seedPosts].map((p) => ({ ...p, replies: [...p.replies, ...(store.replies[p.id] ?? [])] })),
    [store.posts, store.replies],
  )

  const people = (p: Post) => p.replies.filter((r) => r.author.kind !== 'bot').length
  const supportOf = (p: Post) => {
    const mine = store.reactions[p.id] ?? []
    return p.reactions.hug + p.reactions.same + p.reactions.strength + mine.length + people(p) * 2
  }

  const feed = all
    .filter((p) => room === 'all' || p.room === room)
    .filter((p) => sort !== 'unanswered' || people(p) === 0)
    .sort((a, b) => (sort === 'supported' ? supportOf(b) - supportOf(a) : age(a, now) - age(b, now)))

  const counts = Object.fromEntries(
    rooms.map((r) => [r.key, all.filter((p) => p.room === r.key && age(p, now) < 1440).length]),
  ) as Record<RoomKey, number>
  const unanswered = all.filter((p) => (room === 'all' || p.room === room) && people(p) === 0).length

  const myReplies = Object.values(store.replies).flat().filter((r) => r.mine && r.author.kind !== 'bot').length
  const given = Object.values(store.reactions).reduce((a, list) => a + list.length, 0) + store.replyHugs.length

  /* ---------- Actions ---------- */

  function publish(text: string, roomKey: RoomKey, identity: Identity, mood: MoodLevel | null) {
    const id = `mine-${Date.now()}`
    const post: Post = {
      id,
      room: roomKey,
      author: me(identity),
      text,
      mood: mood ?? undefined,
      createdAt: Date.now(),
      reactions: { hug: 0, same: 0, strength: 0 },
      replies: [],
      mine: true,
    }
    // An automated, clearly labelled welcome so nobody posts into silence.
    const welcome: Reply = {
      id: `${id}-bot`,
      postId: id,
      author: { kind: 'bot', name: 'Lumify' },
      createdAt: Date.now(),
      hugs: 0,
      text: {
        en: `Thank you for sharing in “${roomByKey[roomKey].name.en}”. Your story is now visible to members and our trained listeners. While you wait for replies, this might help:`,
        id: `Terima kasih sudah berbagi di ruang “${roomByKey[roomKey].name.id}”. Ceritamu sekarang bisa dibaca anggota dan pendengar terlatih kami. Sambil menunggu balasan, ini mungkin membantu:`,
      },
    }
    save({ ...store, posts: [post, ...store.posts].slice(0, 30), replies: { ...store.replies, [id]: [welcome] } })
    setOpen((o) => ({ ...o, [id]: true }))
    if (room !== 'all' && room !== roomKey) setRoom(roomKey)
    setSort('latest')
    toast(identity === 'anon' ? t('Shared anonymously', 'Dibagikan secara anonim') : t('Shared with your name', 'Dibagikan dengan namamu'), { tone: 'success' })
  }

  function addReply(post: Post, text: string, identity: Identity, replyTo?: string) {
    const r: Reply = { id: `${post.id}-mine-${Date.now()}`, postId: post.id, author: me(identity), text, replyTo, createdAt: Date.now(), hugs: 0, mine: true }
    save({ ...store, replies: { ...store.replies, [post.id]: [...(store.replies[post.id] ?? []), r] } })
    toast(t('Reply sent. Thank you for showing up for someone.', 'Balasan terkirim. Terima kasih sudah hadir untuk sesama.'), { tone: 'success' })
  }

  const react = (id: string, kind: ReactionKind) => {
    const cur = store.reactions[id] ?? []
    save({ ...store, reactions: { ...store.reactions, [id]: cur.includes(kind) ? cur.filter((k) => k !== kind) : [...cur, kind] } })
  }
  const hugReply = (id: string) =>
    save({ ...store, replyHugs: store.replyHugs.includes(id) ? store.replyHugs.filter((x) => x !== id) : [...store.replyHugs, id] })
  const report = (id: string) => {
    save({ ...store, reported: store.reported.includes(id) ? store.reported.filter((x) => x !== id) : [...store.reported, id] })
  }
  const removePost = (id: string) => {
    const { [id]: _drop, ...replies } = store.replies
    save({ ...store, posts: store.posts.filter((p) => p.id !== id), replies })
    toast(t('Post deleted', 'Cerita dihapus'))
  }
  const removeReply = (postId: string, id: string) =>
    save({ ...store, replies: { ...store.replies, [postId]: (store.replies[postId] ?? []).filter((r) => r.id !== id) } })

  const activeRoom = room === 'all' ? null : roomByKey[room]

  return (
    <>
      <PageHeader
        title={t('Community', 'Komunitas')}
        description={t(
          'A safe space to share what you carry, reply to each other and give support. Post anonymously or with your name, your choice.',
          'Ruang aman untuk berbagi beban, saling membalas, dan memberi dukungan. Bercerita secara anonim atau dengan namamu, kamu yang pilih.',
        )}
        action={
          <Link
            to="/app/user/moodmap"
            className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-brown-dark shadow-card transition hover:border-apricot-300"
          >
            <MapIcon className="h-4 w-4 text-apricot-700" aria-hidden="true" />
            {t('Open MoodMap', 'Buka MoodMap')}
          </Link>
        }
      />

      {/* Rooms as chips on small screens */}
      <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 2xl:hidden">
        <RoomChip active={room === 'all'} onClick={() => setRoom('all')} label={t('All rooms', 'Semua ruang')} icon={MessagesSquare} />
        {rooms.map((r) => (
          <RoomChip key={r.key} active={room === r.key} onClick={() => setRoom(r.key)} label={t(r.name)} icon={roomIcons[r.key]} count={counts[r.key]} />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[240px_minmax(0,1fr)_300px]">
        {/* Rooms */}
        <aside className="hidden 2xl:block">
          <Card padding="sm" className="sticky top-24">
            <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Rooms', 'Ruang')}</p>
            <nav className="space-y-0.5" aria-label={t('Rooms', 'Ruang')}>
              <RoomLink active={room === 'all'} onClick={() => setRoom('all')} icon={MessagesSquare} label={t('All rooms', 'Semua ruang')} count={rooms.reduce((a, r) => a + counts[r.key], 0)} />
              {rooms.map((r) => (
                <RoomLink key={r.key} active={room === r.key} onClick={() => setRoom(r.key)} icon={roomIcons[r.key]} label={t(r.name)} count={counts[r.key]} />
              ))}
            </nav>
            <p className="mt-3 border-t border-line px-2 pt-3 text-[11px] leading-relaxed text-ink-muted">
              {t('Number = new stories in the last 24 hours.', 'Angka = cerita baru dalam 24 jam terakhir.')}
            </p>
          </Card>
        </aside>

        {/* Feed */}
        <div className="min-w-0 space-y-4">
          {activeRoom ? (
            <Card padding="md" tone="cream" className="mesh-warm">
              <div className="flex items-start gap-3">
                <RoomIcon room={activeRoom.key} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold tracking-headline text-brown-dark">{t(activeRoom.name)}</h2>
                  <p className="text-sm text-ink-secondary">{t(activeRoom.description)}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {activeRoom.members.toLocaleString()} {t('members', 'anggota')}
                  </p>
                </div>
              </div>
            </Card>
          ) : null}

          <Composer
            defaultRoom={room === 'all' ? 'open' : room}
            alias={store.alias}
            name={user?.name ?? ''}
            initials={user?.avatarInitials ?? 'L'}
            onPost={publish}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs<Sort>
              size="sm"
              value={sort}
              onChange={setSort}
              tabs={[
                { value: 'latest', label: t('Latest', 'Terbaru') },
                { value: 'supported', label: t('Most supported', 'Paling didukung') },
                { value: 'unanswered', label: t('Needs a reply', 'Belum dibalas'), count: unanswered },
              ]}
            />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-xs font-medium text-sage-deep">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Moderated safe space', 'Ruang aman yang dimoderasi')}
            </span>
          </div>

          {sort === 'unanswered' && feed.length ? (
            <p className="rounded-2xl bg-apricot-50 px-4 py-3 text-sm text-apricot-900">
              {t('These stories have no replies yet. One kind sentence can change someone’s night.', 'Cerita-cerita ini belum dibalas. Satu kalimat baik bisa mengubah malam seseorang.')}
            </p>
          ) : null}

          {feed.length ? (
            <ul className="space-y-4">
              {feed.map((p) => (
                <li key={p.id}>
                  <PostCard
                    post={p}
                    now={now}
                    expanded={!!open[p.id]}
                    onToggle={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}
                    myReactions={store.reactions[p.id] ?? []}
                    replyHugs={store.replyHugs}
                    reported={store.reported}
                    alias={store.alias}
                    name={user?.name ?? ''}
                    onReact={(kind) => react(p.id, kind)}
                    onHugReply={hugReply}
                    onReport={report}
                    onDelete={() => removePost(p.id)}
                    onDeleteReply={(id) => removeReply(p.id, id)}
                    onReply={(text, identity, replyTo) => addReply(p, text, identity, replyTo)}
                    showRoom={room === 'all'}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Card padding="lg" className="text-center">
              <HeartHandshake className="mx-auto h-8 w-8 text-apricot" aria-hidden="true" />
              <p className="mt-3 font-semibold text-brown-dark">
                {sort === 'unanswered' ? t('Every story here has a reply', 'Semua cerita di sini sudah dibalas') : t('No stories here yet', 'Belum ada cerita di sini')}
              </p>
              <p className="mt-1 text-sm text-ink-secondary">{t('Be the first to share. Someone out there feels the same.', 'Jadilah yang pertama berbagi. Ada orang lain yang merasakan hal sama.')}</p>
            </Card>
          )}
        </div>

        {/* Side */}
        <aside className="space-y-4">
          {activeRoom ? (
            <Card padding="md">
              <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Helps with this room', 'Membantu untuk ruang ini')}</p>
              <Link to={activeRoom.tool.to} className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-muted px-3.5 py-3 text-sm font-semibold text-brown-dark transition hover:bg-muted-deep">
                {t(activeRoom.tool.label)}
                <ArrowRight className="h-4 w-4 text-apricot-700" aria-hidden="true" />
              </Link>
            </Card>
          ) : null}

          <Card padding="md">
            <p className="text-xs font-semibold uppercase tracking-eyebrow text-ink-muted">{t('Your impact', 'Dampakmu')}</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { v: store.posts.length, l: t('stories', 'cerita') },
                { v: myReplies, l: t('replies', 'balasan') },
                { v: given, l: t('support given', 'dukungan') },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl bg-muted px-2 py-3">
                  <p className="font-serif text-[26px] leading-none text-brown-dark tabular">{s.v}</p>
                  <p className="mt-1 text-[11px] text-ink-secondary">{s.l}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-secondary">
              {t('Your anonymous name here:', 'Nama anonimmu di sini:')} <b className="text-brown-dark">{store.alias}</b>
            </p>
          </Card>

          <Card padding="md" tone="cream">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-brown-dark">
              <ShieldCheck className="h-4 w-4 text-sage-deep" aria-hidden="true" />
              {t('Safe space guidelines', 'Pedoman ruang aman')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              {[
                t('Listen first. No judging, no lecturing.', 'Dengarkan dulu. Tanpa menghakimi, tanpa menggurui.'),
                t('Share experience, not diagnoses or medication advice.', 'Bagikan pengalaman, bukan diagnosis atau saran obat.'),
                t('No names, phone numbers, @handles or addresses.', 'Tanpa nama orang lain, nomor HP, @akun, atau alamat.'),
                t('Stories about self-harm go to a trained person first.', 'Cerita tentang menyakiti diri diteruskan ke orang terlatih lebih dulu.'),
              ].map((rule) => (
                <li key={rule} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" aria-hidden="true" />
                  {rule}
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1.5 border-t border-custard/50 pt-3 text-xs text-ink-secondary">
              <p className="flex items-center gap-2">
                <AuthorBadge kind="peer" />
                {t('volunteers trained in active listening', 'relawan terlatih mendengarkan aktif')}
              </p>
              <p className="flex items-center gap-2">
                <AuthorBadge kind="bot" />
                {t('automated messages from Lumify', 'pesan otomatis dari Lumify')}
              </p>
            </div>
          </Card>

          <Card padding="md" tone="terracotta">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold text-terracotta-dark">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
              {t('Need help right now?', 'Butuh bantuan sekarang?')}
            </h3>
            <p className="mt-1 text-sm text-terracotta-dark/90">
              {t('The community is not an emergency service. Call 112 or SEJIWA 119 ext. 8.', 'Komunitas bukan layanan darurat. Hubungi 112 atau SEJIWA 119 ext. 8.')}
            </p>
            <Link to="/app/user/sos" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-dark underline underline-offset-4">
              {t('Open SOS help', 'Buka bantuan SOS')}
            </Link>
          </Card>

          <p className="px-1 text-[11px] leading-relaxed text-ink-muted">
            {t(
              'Prototype: example stories are shown with yours; your posts, replies and reactions are kept on this device until the moderated server goes live.',
              'Prototipe: cerita contoh ditampilkan bersama ceritamu; unggahan, balasan, dan reaksimu disimpan di perangkat ini sampai server termoderasi aktif.',
            )}
          </p>
        </aside>
      </div>
    </>
  )
}

/* ---------- Composer ---------- */

function IdentitySwitch({ value, onChange, alias, name, compact }: { value: Identity; onChange: (v: Identity) => void; alias: string; name: string; compact?: boolean }) {
  const { t } = useLang()
  const options: { v: Identity; icon: LucideIcon; label: string; hint: string }[] = [
    { v: 'anon', icon: VenetianMask, label: t('Anonymous', 'Anonim'), hint: alias },
    { v: 'named', icon: UserRound, label: t('My name', 'Namaku'), hint: name || t('Your name', 'Namamu') },
  ]
  return (
    <div role="radiogroup" aria-label={t('Post as', 'Kirim sebagai')} className="inline-flex rounded-xl border border-line bg-muted p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          title={o.hint}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-[10px] px-2.5 py-1.5 text-xs font-medium transition',
            value === o.v ? 'bg-surface text-brown-dark shadow-card' : 'text-ink-secondary hover:text-brown-dark',
          )}
        >
          <o.icon className="h-3.5 w-3.5" aria-hidden="true" />
          {o.label}
          {!compact && value === o.v ? <span className="hidden max-w-[140px] truncate font-normal text-ink-muted md:inline">· {o.hint}</span> : null}
        </button>
      ))}
    </div>
  )
}

function IssueNote({ issue, kind }: { issue: Issue; kind: 'post' | 'reply' }) {
  const { t } = useLang()
  if (!issue) return null
  if (issue === 'crisis')
    return (
      <div className="mt-3 rounded-2xl border border-terracotta/30 bg-terracotta-soft p-3.5 text-sm text-terracotta-dark" role="alert">
        <p className="font-semibold">{t('It sounds like you are going through a lot. You matter.', 'Sepertinya kamu sedang melalui banyak hal. Kamu berarti.')}</p>
        <p className="mt-1 text-xs leading-relaxed">
          {kind === 'post'
            ? t('Stories like this go to a trained person first instead of the public feed. Please reach out now: call 112 or SEJIWA 119 ext. 8.', 'Cerita seperti ini diteruskan ke orang terlatih lebih dulu, bukan ke linimasa publik. Mohon hubungi bantuan sekarang: 112 atau SEJIWA 119 ext. 8.')
            : t('If someone is in danger, please point them to 112 or SEJIWA 119 ext. 8, and open SOS help.', 'Jika seseorang dalam bahaya, arahkan ke 112 atau SEJIWA 119 ext. 8, dan buka bantuan SOS.')}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link to="/app/user/sos" className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2">
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Open SOS help', 'Buka bantuan SOS')}
          </Link>
          <Link to="/app/user/lumify" className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-2">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {t('Talk to Lumify now', 'Ngobrol dengan Lumify sekarang')}
          </Link>
        </div>
      </div>
    )
  return (
    <p className="mt-3 rounded-2xl border border-amber/30 bg-amber-soft px-3.5 py-2.5 text-xs leading-relaxed text-amber-deep" role="alert">
      {issue === 'personal'
        ? t('Please remove phone numbers, emails, @handles or addresses to keep everyone anonymous.', 'Hapus nomor HP, email, @akun, atau alamat agar semua tetap anonim.')
        : t('This might sound judgemental to someone who is hurting. Try saying how you relate, or simply that you are here.', 'Ini mungkin terdengar menghakimi bagi orang yang sedang terluka. Coba ceritakan kesamaanmu, atau cukup bilang kamu ada di sini.')}
    </p>
  )
}

function Composer({
  defaultRoom,
  alias,
  name,
  initials,
  onPost,
}: {
  defaultRoom: RoomKey
  alias: string
  name: string
  initials: string
  onPost: (text: string, room: RoomKey, identity: Identity, mood: MoodLevel | null) => void
}) {
  const { t } = useLang()
  const [text, setText] = useState('')
  const [roomKey, setRoomKey] = useState<RoomKey>(defaultRoom)
  const [lastDefault, setLastDefault] = useState(defaultRoom)
  const [identity, setIdentity] = useState<Identity>('anon')
  const [mood, setMood] = useState<MoodLevel | null>(null)
  const [issue, setIssue] = useState<Issue>(null)
  const [focused, setFocused] = useState(false)
  // Follow the room the person is browsing, until they pick one themselves.
  if (defaultRoom !== lastDefault) {
    setLastDefault(defaultRoom)
    setRoomKey(defaultRoom)
  }

  function submit() {
    const clean = text.trim()
    if (!clean) return
    const found = check(clean, 'post')
    setIssue(found)
    if (found) return
    onPost(clean, roomKey, identity, mood)
    setText('')
    setMood(null)
    setFocused(false)
  }

  const expanded = focused || !!text
  return (
    <Card padding="md">
      <div className="flex gap-3">
        <AuthorAvatar author={identity === 'anon' ? { kind: 'anon', name: alias } : { kind: 'named', name }} fallback={initials} />
        <div className="min-w-0 flex-1">
          <textarea
            value={text}
            maxLength={MAX_POST}
            rows={expanded ? 4 : 2}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setText(e.target.value)
              setIssue(null)
            }}
            placeholder={t('What’s on your heart today? This is a safe place to say it.', 'Apa yang sedang kamu rasakan hari ini? Di sini aman untuk menceritakannya.')}
            aria-label={t('Share a story', 'Bagikan cerita')}
            className="w-full resize-none bg-transparent pt-2 text-[15px] leading-relaxed text-ink placeholder:text-ink-faint focus:outline-none"
          />
          {expanded ? (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-ink-muted">{t('Feeling', 'Perasaan')}:</span>
                {moodScale.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={mood === m.value}
                    onClick={() => setMood(mood === m.value ? null : m.value)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition',
                      mood === m.value ? 'border-transparent text-white' : 'border-line bg-surface text-ink-secondary hover:border-line-strong',
                    )}
                    style={mood === m.value ? { background: m.color } : undefined}
                  >
                    <span className="h-2 w-2 rounded-full ring-1 ring-white/70" style={{ background: m.color }} aria-hidden="true" />
                    {t(m.short)}
                  </button>
                ))}
              </div>
              <IssueNote issue={issue} kind="post" />
            </>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <select
              value={roomKey}
              onChange={(e) => setRoomKey(e.target.value as RoomKey)}
              className="h-9 max-w-[200px] rounded-xl border border-line bg-surface px-2.5 text-xs font-medium text-brown-dark focus:border-apricot focus:outline-none"
              aria-label={t('Room', 'Ruang')}
            >
              {rooms.map((r) => (
                <option key={r.key} value={r.key}>
                  {t(r.name)}
                </option>
              ))}
            </select>
            <IdentitySwitch value={identity} onChange={setIdentity} alias={alias} name={name} />
            <span className="ml-auto text-[11px] text-ink-muted tabular">
              {text.length}/{MAX_POST}
            </span>
            <Button size="sm" disabled={!text.trim()} onClick={submit}>
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Share', 'Bagikan')}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

/* ---------- Posts ---------- */

function AuthorAvatar({ author, fallback, size = 'md' }: { author: Author; fallback?: string; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-10 w-10 text-sm'
  if (author.kind === 'bot')
    return (
      <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-cream ring-1 ring-custard/60', box)} aria-hidden="true">
        <img src="/lumify-mark.svg" alt="" className="h-[60%] w-[60%]" />
      </span>
    )
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-semibold shadow-inset',
        box,
        author.kind === 'peer'
          ? 'bg-gradient-to-br from-sage to-sage-deep text-white'
          : author.kind === 'named'
            ? 'bg-gradient-to-br from-apricot-400 to-apricot-700 text-white'
            : 'bg-gradient-to-br from-cream to-cream-deep text-brown-dark ring-1 ring-custard/60',
      )}
      aria-hidden="true"
    >
      {initialsOf(author.name) || fallback}
    </span>
  )
}

function AuthorBadge({ kind, mine }: { kind: Author['kind']; mine?: boolean }) {
  const { t } = useLang()
  const meta = {
    anon: { cls: 'bg-muted text-ink-secondary', label: t('Anonymous', 'Anonim') },
    named: null,
    peer: { cls: 'bg-sage-soft text-sage-deep', label: t('Trained listener', 'Pendengar terlatih') },
    bot: { cls: 'bg-apricot-50 text-apricot-800', label: t('Automated', 'Otomatis') },
  }[kind]
  return (
    <>
      {meta ? <span className={cn('whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold', meta.cls)}>{meta.label}</span> : null}
      {mine ? <span className="rounded-full bg-brown-100 px-2 py-0.5 text-[10.5px] font-semibold text-brown-700">{t('You', 'Kamu')}</span> : null}
    </>
  )
}

function useAgo() {
  const { t } = useLang()
  return (minutes: number) => {
    if (minutes < 1) return t('just now', 'baru saja')
    if (minutes < 60) return t(`${Math.floor(minutes)}m`, `${Math.floor(minutes)} mnt`)
    if (minutes < 1440) return t(`${Math.floor(minutes / 60)}h`, `${Math.floor(minutes / 60)} jam`)
    return t(`${Math.floor(minutes / 1440)}d`, `${Math.floor(minutes / 1440)} hr`)
  }
}

function PostCard({
  post,
  now,
  expanded,
  onToggle,
  myReactions,
  replyHugs,
  reported,
  alias,
  name,
  onReact,
  onHugReply,
  onReport,
  onDelete,
  onDeleteReply,
  onReply,
  showRoom,
}: {
  post: Post
  now: number
  expanded: boolean
  onToggle: () => void
  myReactions: ReactionKind[]
  replyHugs: string[]
  reported: string[]
  alias: string
  name: string
  onReact: (kind: ReactionKind) => void
  onHugReply: (id: string) => void
  onReport: (id: string) => void
  onDelete: () => void
  onDeleteReply: (id: string) => void
  onReply: (text: string, identity: Identity, replyTo?: string) => void
  showRoom: boolean
}) {
  const { t } = useLang()
  const ago = useAgo()
  const [target, setTarget] = useState<string | undefined>()
  const room = roomByKey[post.room]
  const RoomGlyph = roomIcons[post.room]
  const people = post.replies.filter((r) => r.author.kind !== 'bot').length
  const replies = [...post.replies].sort((a, b) => age(b, now) - age(a, now))

  if (reported.includes(post.id))
    return (
      <Card padding="md" className="flex items-center justify-between gap-3 text-sm text-ink-secondary">
        <span className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          {t('You reported this story. A moderator will review it.', 'Kamu melaporkan cerita ini. Moderator akan meninjaunya.')}
        </span>
        <button type="button" onClick={() => onReport(post.id)} className="text-xs font-semibold text-apricot-700 underline underline-offset-4">
          {t('Undo', 'Batalkan')}
        </button>
      </Card>
    )

  return (
    <Card padding="none" className="overflow-hidden">
      <article className="p-5 sm:p-6">
        <div className="flex gap-3">
          <div className="flex flex-col items-center">
            <AuthorAvatar author={post.author} />
            {expanded && replies.length ? <span className="mt-2 w-px flex-1 bg-line" aria-hidden="true" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-semibold text-brown-dark">{post.author.name}</span>
              <AuthorBadge kind={post.author.kind} mine={post.mine} />
              <span className="text-xs text-ink-muted">· {ago(age(post, now))}</span>
              <span className="ml-auto flex items-center gap-1">
                {post.mine ? (
                  <IconAction label={t('Delete', 'Hapus')} icon={Trash2} onClick={onDelete} />
                ) : (
                  <IconAction label={t('Report', 'Laporkan')} icon={Flag} onClick={() => onReport(post.id)} />
                )}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-ink-muted">
              {showRoom ? (
                <span className="inline-flex items-center gap-1">
                  <RoomGlyph className="h-3 w-3" aria-hidden="true" />
                  {t(room.name)}
                </span>
              ) : null}
              {post.mood ? (
                <span className="inline-flex items-center gap-1">
                  {showRoom ? '·' : null}
                  <span className="h-2 w-2 rounded-full" style={{ background: moodByValue[post.mood].color }} aria-hidden="true" />
                  {t('feeling', 'merasa')} {t(moodByValue[post.mood].label).toLowerCase()}
                </span>
              ) : null}
            </div>
            <p className="mt-2.5 whitespace-pre-line text-[15px] leading-relaxed text-ink">{typeof post.text === 'string' ? post.text : t(post.text)}</p>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {reactionMeta.map(({ kind, icon: Icon, label }) => {
                const on = myReactions.includes(kind)
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onReact(kind)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition',
                      on ? 'border-apricot-300 bg-apricot-50 text-apricot-800' : 'border-line text-ink-secondary hover:border-line-strong hover:text-brown-dark',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {t(label)}
                    <span className="tabular">{post.reactions[kind] + (on ? 1 : 0)}</span>
                  </button>
                )
              })}
              <button
                type="button"
                aria-expanded={expanded}
                onClick={onToggle}
                className={cn(
                  'ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition',
                  expanded ? 'bg-brown-dark text-cream' : 'bg-muted text-brown-dark hover:bg-muted-deep',
                )}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {people ? t(`${people} ${people === 1 ? 'reply' : 'replies'}`, `${people} balasan`) : t('Reply', 'Balas')}
              </button>
            </div>
            {!expanded && !people ? (
              <p className="mt-2 text-[11.5px] text-apricot-800">{t('No replies yet. Be the first to show up.', 'Belum ada balasan. Jadilah yang pertama hadir.')}</p>
            ) : null}
          </div>
        </div>
      </article>

      {expanded ? (
        <div className="border-t border-line bg-cream-tint/50 px-5 pb-5 pt-1 sm:px-6">
          {replies.length ? (
            <ul>
              {replies.map((r, i) => (
                <ReplyItem
                  key={r.id}
                  reply={r}
                  now={now}
                  last={i === replies.length - 1}
                  hugged={replyHugs.includes(r.id)}
                  reported={reported.includes(r.id)}
                  onHug={() => onHugReply(r.id)}
                  onReport={() => onReport(r.id)}
                  onDelete={() => onDeleteReply(r.id)}
                  onReplyTo={() => setTarget(r.author.name)}
                  tool={r.author.kind === 'bot' ? room.tool : undefined}
                />
              ))}
            </ul>
          ) : null}
          <ReplyComposer
            alias={alias}
            name={name}
            target={target}
            clearTarget={() => setTarget(undefined)}
            onSend={(text, identity) => {
              onReply(text, identity, target)
              setTarget(undefined)
            }}
          />
        </div>
      ) : null}
    </Card>
  )
}

function IconAction({ label, icon: Icon, onClick }: { label: string; icon: LucideIcon; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition hover:bg-muted hover:text-brown-dark"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  )
}

function ReplyItem({
  reply,
  now,
  last,
  hugged,
  reported,
  onHug,
  onReport,
  onDelete,
  onReplyTo,
  tool,
}: {
  reply: Reply
  now: number
  last: boolean
  hugged: boolean
  reported: boolean
  onHug: () => void
  onReport: () => void
  onDelete: () => void
  onReplyTo: () => void
  tool?: { to: string; label: Text }
}) {
  const { t } = useLang()
  const ago = useAgo()
  if (reported)
    return (
      <li className="flex items-center justify-between gap-2 py-3 pl-[52px] text-xs text-ink-muted">
        {t('Reply reported and hidden.', 'Balasan dilaporkan dan disembunyikan.')}
        <button type="button" onClick={onReport} className="font-semibold text-apricot-700 underline underline-offset-4">
          {t('Undo', 'Batalkan')}
        </button>
      </li>
    )
  return (
    <li className="flex gap-3 pt-4">
      <div className="flex w-10 flex-col items-center">
        <AuthorAvatar author={reply.author} size="sm" />
        {!last ? <span className="mt-2 w-px flex-1 bg-line" aria-hidden="true" /> : null}
      </div>
      <div className="min-w-0 flex-1 pb-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[13px] font-semibold text-brown-dark">{reply.author.name}</span>
          <AuthorBadge kind={reply.author.kind} mine={reply.mine} />
          <span className="text-xs text-ink-muted">· {ago(age(reply, now))}</span>
        </div>
        {reply.replyTo ? (
          <p className="text-[11.5px] text-ink-muted">
            {t('replying to', 'membalas')} <span className="font-medium text-ink-secondary">{reply.replyTo}</span>
          </p>
        ) : null}
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{typeof reply.text === 'string' ? reply.text : t(reply.text)}</p>
        {tool ? (
          <Link to={tool.to} className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-xs font-semibold text-brown-dark ring-1 ring-line transition hover:ring-apricot-300">
            {t(tool.label)}
            <ArrowRight className="h-3.5 w-3.5 text-apricot-700" aria-hidden="true" />
          </Link>
        ) : (
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            <button
              type="button"
              aria-pressed={hugged}
              onClick={onHug}
              className={cn('inline-flex items-center gap-1 font-medium transition', hugged ? 'text-apricot-800' : 'text-ink-muted hover:text-brown-dark')}
            >
              <Hand className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Thanks', 'Terima kasih')} <span className="tabular">{reply.hugs + (hugged ? 1 : 0)}</span>
            </button>
            <button type="button" onClick={onReplyTo} className="font-medium text-ink-muted transition hover:text-brown-dark">
              {t('Reply', 'Balas')}
            </button>
            {reply.mine ? (
              <button type="button" onClick={onDelete} className="font-medium text-ink-muted transition hover:text-terracotta-dark">
                {t('Delete', 'Hapus')}
              </button>
            ) : (
              <button type="button" onClick={onReport} className="font-medium text-ink-muted transition hover:text-terracotta-dark">
                {t('Report', 'Laporkan')}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  )
}

function ReplyComposer({
  alias,
  name,
  target,
  clearTarget,
  onSend,
}: {
  alias: string
  name: string
  target?: string
  clearTarget: () => void
  onSend: (text: string, identity: Identity) => void
}) {
  const { t } = useLang()
  const [text, setText] = useState('')
  const [identity, setIdentity] = useState<Identity>('anon')
  const [issue, setIssue] = useState<Issue>(null)

  function send() {
    const clean = text.trim()
    if (!clean) return
    const found = check(clean, 'reply')
    setIssue(found)
    if (found) return
    onSend(clean, identity)
    setText('')
  }

  return (
    <div className="mt-4 rounded-2xl border border-line bg-surface p-3.5">
      {target ? (
        <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11.5px] text-ink-secondary">
          {t('Replying to', 'Membalas')} <b className="text-brown-dark">{target}</b>
          <button type="button" onClick={clearTarget} aria-label={t('Cancel', 'Batal')} className="text-ink-muted hover:text-brown-dark">
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </p>
      ) : null}
      <textarea
        value={text}
        maxLength={MAX_REPLY}
        rows={2}
        onChange={(e) => {
          setText(e.target.value)
          setIssue(null)
        }}
        placeholder={t('Write something kind…', 'Tulis sesuatu yang hangat…')}
        aria-label={t('Reply', 'Balasan')}
        className="w-full resize-none bg-transparent text-sm leading-relaxed text-ink placeholder:text-ink-faint focus:outline-none"
      />
      {!text ? (
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {supportPhrases.map((p) => (
            <button
              key={p.en}
              type="button"
              onClick={() => setText(t(p))}
              className="shrink-0 rounded-full border border-dashed border-line-strong px-2.5 py-1 text-[11.5px] text-ink-secondary transition hover:border-apricot-300 hover:text-brown-dark"
            >
              {t(p)}
            </button>
          ))}
        </div>
      ) : null}
      <IssueNote issue={issue} kind="reply" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <IdentitySwitch value={identity} onChange={setIdentity} alias={alias} name={name} compact />
        <span className="ml-auto text-[11px] text-ink-muted tabular">
          {text.length}/{MAX_REPLY}
        </span>
        <Button size="sm" disabled={!text.trim()} onClick={send}>
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Reply', 'Balas')}
        </Button>
      </div>
    </div>
  )
}

/* ---------- Rooms ---------- */

function RoomIcon({ room }: { room: RoomKey }) {
  const Icon = roomIcons[room]
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-apricot-700 shadow-card">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  )
}

function RoomLink({ active, onClick, icon: Icon, label, count }: { active: boolean; onClick: () => void; icon: LucideIcon; label: string; count: number }) {
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition',
        active ? 'bg-brown-dark font-semibold text-cream' : 'text-ink-secondary hover:bg-muted hover:text-brown-dark',
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 truncate">{label}</span>
      {count ? (
        <span className={cn('rounded-full px-1.5 text-[10.5px] font-semibold tabular', active ? 'bg-cream/20 text-cream' : 'bg-apricot-50 text-apricot-800')}>{count}</span>
      ) : null}
    </button>
  )
}

function RoomChip({ active, onClick, label, icon: Icon, count }: { active: boolean; onClick: () => void; label: string; icon: LucideIcon; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition',
        active ? 'border-brown-dark bg-brown-dark text-cream' : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-brown-dark',
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
      {count ? <span className="tabular text-xs opacity-70">{count}</span> : null}
    </button>
  )
}
