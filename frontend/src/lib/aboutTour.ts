import {
  Activity,
  BarChart3,
  Cpu,
  HeartHandshake,
  LifeBuoy,
  Map as MapIcon,
  MessagesSquare,
  Mic,
  NotebookPen,
  Stethoscope,
  Sun,
  Timer,
  Users,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Text } from '../i18n'

export type Pillar = 'detect' | 'support' | 'grow'

/** One Lumify feature as the About page tells it: the problem it answers and where it lives. */
export interface AboutFeature {
  id: string
  pillar: Pillar
  icon: LucideIcon
  title: Text
  /** Short label for the ring and the tour bar. */
  short: Text
  path: string
  /** The moment in Joy's day this answers, in her own words. */
  moment: Text
  quote: Text
  body: Text
  points: Text[]
}

export const pillarMeta: Record<Pillar, { label: Text; verb: Text }> = {
  detect: { label: { en: 'Detect', id: 'Detect' }, verb: { en: 'Notice how you feel', id: 'Kenali perasaanmu' } },
  support: { label: { en: 'Support', id: 'Support' }, verb: { en: 'Get help in the moment', id: 'Dapat bantuan saat itu juga' } },
  grow: { label: { en: 'Grow', id: 'Grow' }, verb: { en: 'Grow stronger over time', id: 'Tumbuh lebih kuat dari waktu ke waktu' } },
}

export const aboutFeatures: AboutFeature[] = [
  {
    id: 'checkin',
    pillar: 'detect',
    icon: NotebookPen,
    title: { en: 'Mood check-in & journal', id: 'Check-in mood & jurnal' },
    short: { en: 'Check-in', id: 'Check-in' },
    path: '/app/user/journal',
    moment: { en: 'Evening · after a long day', id: 'Malam · setelah hari yang panjang' },
    quote: { en: '“I can’t even find the words for what I feel.”', id: '“Aku bahkan tidak bisa menemukan kata untuk perasaanku.”' },
    body: {
      en: 'One tap to name today’s mood, and a private journal with gentle prompts for when words are hard. Every entry becomes a pattern you can see.',
      id: 'Satu ketukan untuk menamai mood hari ini, dan jurnal privat dengan pertanyaan lembut saat kata-kata sulit ditemukan. Setiap catatan menjadi pola yang bisa kamu lihat.',
    },
    points: [
      { en: 'Five moods plus “not sure”, in a second', id: 'Lima mood plus “tidak yakin”, dalam sedetik' },
      { en: 'Guided prompts, drafts saved as you type', id: 'Pertanyaan pemandu, draf tersimpan otomatis' },
      { en: 'Only you can read it', id: 'Hanya kamu yang bisa membacanya' },
    ],
  },
  {
    id: 'wellbeing',
    pillar: 'detect',
    icon: Activity,
    title: { en: 'Wellbeing & digital balance check', id: 'Cek kesejahteraan & keseimbangan digital' },
    short: { en: 'Wellbeing check', id: 'Cek wellbeing' },
    path: '/app/user/check',
    moment: { en: 'Weekend · when she finally stops', id: 'Akhir pekan · saat akhirnya berhenti' },
    quote: { en: '“Am I just tired, or is it something more?”', id: '“Aku cuma capek, atau ini sesuatu yang lebih?”' },
    body: {
      en: 'The WHO-5 Wellbeing Index and a short digital balance check turn a vague feeling into a score you can track, with a clear next step for each result.',
      id: 'WHO-5 Wellbeing Index dan cek keseimbangan digital singkat mengubah perasaan yang samar menjadi skor yang bisa dipantau, lengkap dengan langkah berikutnya.',
    },
    points: [
      { en: 'WHO-5: a validated, non-diagnostic index', id: 'WHO-5: indeks tervalidasi, bukan diagnosis' },
      { en: 'Screen habits, sleep and focus in 6 questions', id: 'Kebiasaan layar, tidur, dan fokus dalam 6 pertanyaan' },
      { en: 'History shows if things are getting better', id: 'Riwayat menunjukkan apakah keadaan membaik' },
    ],
  },
  {
    id: 'talk',
    pillar: 'support',
    icon: Mic,
    title: { en: 'Talk to Lumify', id: 'Ngobrol dengan Lumify' },
    short: { en: 'Talk', id: 'Ngobrol' },
    path: '/app/user/lumify',
    moment: { en: '2 a.m. · when no one is awake', id: 'Pukul 02.00 · saat semua sudah tidur' },
    quote: { en: '“There’s no one I can talk to right now.”', id: '“Tidak ada yang bisa kuajak bicara sekarang.”' },
    body: {
      en: 'An AI companion that listens first, by voice or text, in Bahasa Indonesia or English. A safety layer watches every turn and points to real help when it matters.',
      id: 'Teman AI yang mendengar lebih dulu, lewat suara atau teks, dalam Bahasa Indonesia atau Inggris. Lapisan keamanan memantau setiap percakapan dan mengarahkan ke bantuan nyata saat dibutuhkan.',
    },
    points: [
      { en: 'Private mode keeps nothing', id: 'Mode privat tidak menyimpan apa pun' },
      { en: 'You choose what becomes a journal entry', id: 'Kamu yang memilih apa yang jadi catatan jurnal' },
      { en: 'Crisis words lead to SEJIWA 119 and 112', id: 'Kata krisis diarahkan ke SEJIWA 119 dan 112' },
    ],
  },
  {
    id: 'focus',
    pillar: 'support',
    icon: Timer,
    title: { en: 'Focus timer & mindful breaks', id: 'Timer fokus & jeda mindful' },
    short: { en: 'Focus', id: 'Fokus' },
    path: '/app/user/focus',
    moment: { en: 'Afternoon · deadline week', id: 'Siang · minggu deadline' },
    quote: { en: '“I open my laptop to study and end up scrolling for an hour.”', id: '“Buka laptop mau belajar, malah scrolling sejam.”' },
    body: {
      en: 'A calm Pomodoro with a full-screen focus mode, gentle breaks and a digital sunset that winds the evening down. Productivity without burning out.',
      id: 'Pomodoro yang tenang dengan mode fokus layar penuh, jeda lembut, dan digital sunset untuk menutup malam. Produktif tanpa burnout.',
    },
    points: [
      { en: 'Gentle, classic or deep-work rhythms', id: 'Ritme gentle, klasik, atau deep work' },
      { en: 'A mini timer follows you across pages', id: 'Mini timer ikut di setiap halaman' },
      { en: 'Bedtime wind-down for better sleep', id: 'Wind-down sebelum tidur agar tidur lebih baik' },
    ],
  },
  {
    id: 'toolkit',
    pillar: 'support',
    icon: Wind,
    title: { en: 'Grounding & breathing', id: 'Grounding & napas' },
    short: { en: 'Breathe', id: 'Napas' },
    path: '/app/user/toolkit',
    moment: { en: 'Before a presentation', id: 'Sebelum presentasi' },
    quote: { en: '“My chest gets tight and my thoughts won’t stop.”', id: '“Dadaku sesak dan pikiranku tidak mau berhenti.”' },
    body: {
      en: 'Short guided exercises that work in minutes: breathe with the circle, 5-4-3-2-1 grounding, a body scan. Each one walks you through it step by step.',
      id: 'Latihan terpandu singkat yang bekerja dalam hitungan menit: bernapas mengikuti lingkaran, grounding 5-4-3-2-1, body scan. Dipandu langkah demi langkah.',
    },
    points: [
      { en: 'One minute is enough to start', id: 'Satu menit sudah cukup untuk mulai' },
      { en: 'Timer and a “done” for every step', id: 'Timer dan tanda “selesai” di tiap langkah' },
      { en: 'Reviewed, non-clinical content', id: 'Konten non-klinis yang sudah ditinjau' },
    ],
  },
  {
    id: 'sos',
    pillar: 'support',
    icon: LifeBuoy,
    title: { en: 'SOS help', id: 'Bantuan SOS' },
    short: { en: 'SOS', id: 'SOS' },
    path: '/app/user/sos',
    moment: { en: 'The worst night', id: 'Malam terberat' },
    quote: { en: '“When it gets really bad, I don’t know who to call.”', id: '“Saat benar-benar berat, aku tidak tahu harus menghubungi siapa.”' },
    body: {
      en: 'One button, on every page. A calm panic protocol, a breathing guide, Indonesian crisis lines and your trusted people, all on one screen.',
      id: 'Satu tombol, di setiap halaman. Protokol panik yang tenang, panduan napas, layanan krisis Indonesia, dan orang terpercayamu, semua di satu layar.',
    },
    points: [
      { en: '112 and SEJIWA 119 ext. 8, one tap away', id: '112 dan SEJIWA 119 ext. 8, satu ketukan' },
      { en: 'Steps that work while you panic', id: 'Langkah yang bisa dijalani saat panik' },
      { en: 'Reach your Circle of Trust instantly', id: 'Hubungi Lingkar Kepercayaan seketika' },
    ],
  },
  {
    id: 'companion',
    pillar: 'support',
    icon: Cpu,
    title: { en: 'Lumify Companion', id: 'Lumify Companion' },
    short: { en: 'Companion', id: 'Companion' },
    path: '/app/user/device',
    moment: { en: 'Alone in a boarding room', id: 'Sendirian di kamar kos' },
    quote: { en: '“I wish there was something I could just hold.”', id: '“Andai ada sesuatu yang bisa kupeluk.”' },
    body: {
      en: 'A huggable AIoT plush that listens and talks back, with a calming haptic hug. Inclusive by design for people who can’t rely on a screen.',
      id: 'Boneka AIoT yang bisa dipeluk, mendengar, dan menjawab, dengan getaran pelukan yang menenangkan. Inklusif bagi mereka yang tidak bisa mengandalkan layar.',
    },
    points: [
      { en: 'Voice in, voice out: no screen needed', id: 'Suara masuk, suara keluar: tanpa layar' },
      { en: 'Haptic hug and soft light', id: 'Pelukan getar dan cahaya lembut' },
      { en: 'Paired and managed from the app', id: 'Dipasangkan dan diatur dari aplikasi' },
    ],
  },
  {
    id: 'circle',
    pillar: 'support',
    icon: Users,
    title: { en: 'Circle of Trust', id: 'Lingkar Kepercayaan' },
    short: { en: 'Circle', id: 'Lingkar' },
    path: '/app/user/circle',
    moment: { en: 'When she needs someone real', id: 'Saat butuh orang nyata' },
    quote: { en: '“I don’t want to be a burden, but I don’t want to be alone.”', id: '“Aku tidak mau jadi beban, tapi aku tidak mau sendirian.”' },
    body: {
      en: 'Keep your trusted people one tap away. If they use Lumify too, invite them and switch on exactly what they may see, like a safety alert. Off by default.',
      id: 'Simpan orang terpercaya dalam satu ketukan. Jika mereka juga memakai Lumify, undang dan nyalakan hanya yang boleh mereka lihat, seperti peringatan keamanan. Mati secara bawaan.',
    },
    points: [
      { en: 'Call or WhatsApp from the contact card', id: 'Telepon atau WhatsApp dari kartu kontak' },
      { en: 'One-time invitation codes', id: 'Kode undangan sekali pakai' },
      { en: 'Every permission is a switch you control', id: 'Setiap izin adalah tombol yang kamu kendalikan' },
    ],
  },
  {
    id: 'insights',
    pillar: 'grow',
    icon: BarChart3,
    title: { en: 'Weekly insights', id: 'Insight mingguan' },
    short: { en: 'Insights', id: 'Insight' },
    path: '/app/user',
    moment: { en: 'Sunday night · looking back', id: 'Minggu malam · melihat ke belakang' },
    quote: { en: '“I never notice how bad it got until it’s too late.”', id: '“Aku tidak pernah sadar seberapa berat sampai terlambat.”' },
    body: {
      en: 'Your check-ins, focus sessions and wellbeing scores come together in one overview: trends, streaks and a suggested next step for the week.',
      id: 'Check-in, sesi fokus, dan skor kesejahteraanmu berkumpul dalam satu ringkasan: tren, streak, dan saran langkah untuk minggu ini.',
    },
    points: [
      { en: 'Mood patterns across weeks', id: 'Pola mood dari minggu ke minggu' },
      { en: 'Early signals, noticed early', id: 'Sinyal awal, disadari lebih awal' },
      { en: 'A downloadable summary for a counsellor', id: 'Ringkasan yang bisa diunduh untuk konselor' },
    ],
  },
  {
    id: 'motivation',
    pillar: 'grow',
    icon: Sun,
    title: { en: 'Daily motivation & micro-challenges', id: 'Motivasi harian & tantangan kecil' },
    short: { en: 'Motivation', id: 'Motivasi' },
    path: '/app/user/motivation',
    moment: { en: 'Morning · before opening social media', id: 'Pagi · sebelum membuka media sosial' },
    quote: { en: '“Some days I need a small reason to keep going.”', id: '“Ada hari di mana aku butuh alasan kecil untuk terus jalan.”' },
    body: {
      en: 'A kind note for the day, one small digital habit to try, and a jar of small wins. Little steps that build resilience over time.',
      id: 'Catatan baik untuk hari ini, satu kebiasaan digital kecil untuk dicoba, dan toples kemenangan kecil. Langkah kecil yang membangun ketangguhan.',
    },
    points: [
      { en: 'A new micro-challenge every day', id: 'Tantangan kecil baru setiap hari' },
      { en: 'Streaks that stay gentle', id: 'Streak yang tetap santai' },
      { en: 'A resilience bloom that grows with you', id: 'Bunga ketangguhan yang tumbuh bersamamu' },
    ],
  },
  {
    id: 'community',
    pillar: 'grow',
    icon: MessagesSquare,
    title: { en: 'Peer community', id: 'Komunitas sebaya' },
    short: { en: 'Community', id: 'Komunitas' },
    path: '/app/user/community',
    moment: { en: 'When she feels like the only one', id: 'Saat merasa cuma dia sendiri' },
    quote: { en: '“Am I the only one who feels this way?”', id: '“Apakah cuma aku yang merasa begini?”' },
    body: {
      en: 'Anonymous, moderated circles by topic, where people share what helped them. Connection without exposure.',
      id: 'Lingkaran anonim per topik yang dimoderasi, tempat orang berbagi apa yang membantu mereka. Terhubung tanpa harus terekspos.',
    },
    points: [
      { en: 'Anonymous by default', id: 'Anonim secara bawaan' },
      { en: 'Topic circles: study, work, sleep, family', id: 'Lingkaran topik: kuliah, kerja, tidur, keluarga' },
      { en: 'Gentle community guidelines', id: 'Pedoman komunitas yang lembut' },
    ],
  },
  {
    id: 'moodmap',
    pillar: 'grow',
    icon: MapIcon,
    title: { en: 'MoodMap Indonesia', id: 'MoodMap Indonesia' },
    short: { en: 'MoodMap', id: 'MoodMap' },
    path: '/app/user/moodmap',
    moment: { en: 'Curious about everyone else', id: 'Penasaran dengan yang lain' },
    quote: { en: '“How is everyone else doing?”', id: '“Bagaimana kabar orang lain?”' },
    body: {
      en: 'An anonymous, aggregated map of how Indonesia is feeling. Personal moods stay private; together they show where support is needed.',
      id: 'Peta anonim dan teragregasi tentang perasaan Indonesia. Mood pribadi tetap privat; bersama-sama menunjukkan di mana dukungan dibutuhkan.',
    },
    points: [
      { en: 'Aggregated, never individual', id: 'Teragregasi, tidak pernah individual' },
      { en: 'City-level wellbeing index', id: 'Indeks kesejahteraan per kota' },
      { en: 'Plain-language insights', id: 'Insight dengan bahasa sederhana' },
    ],
  },
  {
    id: 'professional',
    pillar: 'grow',
    icon: Stethoscope,
    title: { en: 'Professional support', id: 'Bantuan profesional' },
    short: { en: 'Professional', id: 'Profesional' },
    path: '/app/user/support',
    moment: { en: 'Ready for the next step', id: 'Siap untuk langkah berikutnya' },
    quote: { en: '“A psychologist feels expensive and far away.”', id: '“Psikolog terasa mahal dan jauh.”' },
    body: {
      en: 'From your own data to the right professional: a directory of nearby counsellors and psychologists, free and low-cost options first, and a tracker for each step.',
      id: 'Dari datamu sendiri ke profesional yang tepat: direktori konselor dan psikolog terdekat, opsi gratis dan murah lebih dulu, dan pelacak untuk setiap langkah.',
    },
    points: [
      { en: 'Map of nearby services', id: 'Peta layanan terdekat' },
      { en: 'A summary you choose to share', id: 'Ringkasan yang kamu pilih untuk dibagikan' },
      { en: 'Lumify leads to care; it doesn’t replace it', id: 'Lumify mengantar ke layanan; bukan menggantikannya' },
    ],
  },
]

export const guardianFeature = {
  icon: HeartHandshake,
  path: '/app/guardian',
}

/* ----------------------------- The guided tour ----------------------------- */

const TOUR_KEY = 'lumify.about.tour'

export interface TourState {
  id: string
  startedAt: string
}

/** Session-only: the tour ends with the browser tab. */
function session() {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function readTour(): TourState | null {
  const raw = session()?.getItem(TOUR_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as TourState
  } catch {
    return null
  }
}

export function startTour(id: string) {
  session()?.setItem(TOUR_KEY, JSON.stringify({ id, startedAt: new Date().toISOString() }))
  window.dispatchEvent(new Event('lumify:tour'))
}

export function endTour() {
  session()?.removeItem(TOUR_KEY)
  window.dispatchEvent(new Event('lumify:tour'))
}

/** Where "Back to About" lands: the feature ring, with this feature selected. */
export const aboutReturnPath = (id: string) => `/about?feature=${encodeURIComponent(id)}#solution`

export function featureIndex(id: string) {
  return aboutFeatures.findIndex((f) => f.id === id)
}

