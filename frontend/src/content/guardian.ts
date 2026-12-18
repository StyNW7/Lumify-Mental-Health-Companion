import type { Text } from '../i18n/core.ts'

/**
 * Editorial material for the guardian view: Parent Coach topics, phrases,
 * warning-sign levels, conversation starters and the weekly support plan.
 * Non-clinical, written for parents and carers of young adults in Indonesia.
 * The step-by-step guides themselves are reviewed content served by the API
 * (`/v1/parent-coach`); this file only groups them and adds the rest.
 */

export type CoachTopic = 'connect' | 'notice' | 'respond' | 'care'

/** A guide's purpose, the same in both languages. */
export type GuideSlot =
  | 'listening'
  | 'gentle-check-in'
  | 'warning-signs'
  | 'exam-stress'
  | 'screen-time'
  | 'im-fine'
  | 'safety-alert'
  | 'ask-self-harm'
  | 'professional-help'
  | 'self-care'
  | 'repair'
  | 'celebrate'

/** Server content IDs (English, Indonesian) for each guide. See migrations 008 and 012. */
const slotIds: Record<GuideSlot, [string, string]> = {
  listening: ['00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000015'],
  'gentle-check-in': ['00000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000016'],
  'warning-signs': ['00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000201'],
  'exam-stress': ['00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000202'],
  'screen-time': ['00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000203'],
  'im-fine': ['00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000204'],
  'safety-alert': ['00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000205'],
  'ask-self-harm': ['00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000206'],
  'professional-help': ['00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000207'],
  'self-care': ['00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000208'],
  repair: ['00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000209'],
  celebrate: ['00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000210'],
}

export const slotTopic: Record<GuideSlot, CoachTopic> = {
  listening: 'connect',
  'gentle-check-in': 'connect',
  'im-fine': 'connect',
  'screen-time': 'connect',
  repair: 'connect',
  celebrate: 'connect',
  'warning-signs': 'notice',
  'exam-stress': 'notice',
  'safety-alert': 'respond',
  'ask-self-harm': 'respond',
  'professional-help': 'respond',
  'self-care': 'care',
}

/** Display order: the gentlest everyday guides first. */
export function guideRank(id: string) {
  const slot = slotOf(id)
  return slot ? (Object.keys(slotIds) as GuideSlot[]).indexOf(slot) : 99
}

export function slotOf(id: string): GuideSlot | undefined {
  return (Object.keys(slotIds) as GuideSlot[]).find((slot) => slotIds[slot].includes(id))
}

export function guideId(slot: GuideSlot, lang: 'en' | 'id') {
  return slotIds[slot][lang === 'id' ? 1 : 0]
}

export const topics: { key: CoachTopic; label: Text; blurb: Text }[] = [
  {
    key: 'connect',
    label: { en: 'Connect', id: 'Terhubung' },
    blurb: { en: 'Everyday ways to stay close and keep them talking.', id: 'Cara sehari-hari untuk tetap dekat dan membuatnya mau bercerita.' },
  },
  {
    key: 'notice',
    label: { en: 'Notice', id: 'Mengenali' },
    blurb: { en: 'What to watch for, and when a change matters.', id: 'Apa yang perlu diperhatikan, dan kapan perubahan itu penting.' },
  },
  {
    key: 'respond',
    label: { en: 'Respond', id: 'Merespons' },
    blurb: { en: 'What to do when they need you now.', id: 'Apa yang dilakukan saat ia membutuhkanmu sekarang.' },
  },
  {
    key: 'care',
    label: { en: 'Care for yourself', id: 'Rawat dirimu' },
    blurb: { en: 'You can only pour from a cup that is not empty.', id: 'Kamu hanya bisa memberi jika dirimu juga terisi.' },
  },
]

/* --------------------------- What to say, and not --------------------------- */

export interface Phrase {
  situation: Text
  avoid: Text
  try: Text
  why: Text
}

export const phrases: Phrase[] = [
  {
    situation: { en: 'They say they feel overwhelmed', id: 'Ia bilang merasa kewalahan' },
    avoid: { en: 'Everyone goes through this. Just be grateful.', id: 'Semua orang juga begitu. Bersyukur saja.' },
    try: { en: 'That sounds like a lot. Do you want to tell me about it?', id: 'Kedengarannya berat sekali. Mau cerita ke aku?' },
    why: { en: 'Comparing shrinks the feeling. An invitation makes room for it.', id: 'Membandingkan mengecilkan perasaannya. Ajakan memberi ruang.' },
  },
  {
    situation: { en: 'They are crying or upset', id: 'Ia menangis atau sedih' },
    avoid: { en: 'Stop crying, it is not a big deal.', id: 'Sudah, jangan nangis. Itu bukan masalah besar.' },
    try: { en: 'It is okay to cry. I am right here.', id: 'Nggak apa-apa menangis. Aku di sini.' },
    why: { en: 'Feelings pass faster when they are allowed.', id: 'Perasaan lebih cepat reda saat diizinkan.' },
  },
  {
    situation: { en: 'They got a bad grade', id: 'Nilainya kurang baik' },
    avoid: { en: 'Why can you not be more like your cousin?', id: 'Kenapa nggak bisa seperti sepupumu?' },
    try: { en: 'I saw how hard you worked. What would help next time?', id: 'Aku lihat usahamu. Apa yang bisa membantu lain kali?' },
    why: { en: 'Effort is in their control. Comparison only adds shame.', id: 'Usaha ada dalam kendalinya. Perbandingan hanya menambah malu.' },
  },
  {
    situation: { en: 'They do not want to talk', id: 'Ia tidak mau bercerita' },
    avoid: { en: 'Tell me what is wrong right now.', id: 'Bilang sekarang, kamu kenapa?' },
    try: { en: 'Okay. I will be around whenever you are ready.', id: 'Oke. Aku ada kapan pun kamu siap.' },
    why: { en: 'Pressure closes the door. Patience keeps it open.', id: 'Desakan menutup pintu. Kesabaran menjaganya tetap terbuka.' },
  },
  {
    situation: { en: 'They mention seeing a counsellor', id: 'Ia menyebut ingin ke konselor' },
    avoid: { en: 'You do not need that. You are not crazy.', id: 'Nggak perlu. Kamu kan nggak gila.' },
    try: { en: 'That is a brave step. How can I help you get there?', id: 'Itu langkah berani. Bagaimana aku bisa bantu?' },
    why: { en: 'Stigma is the biggest barrier to care. Your support removes it.', id: 'Stigma adalah hambatan terbesar. Dukunganmu menghapusnya.' },
  },
  {
    situation: { en: 'They are on their phone late at night', id: 'Ia main ponsel sampai larut' },
    avoid: { en: 'You are addicted. Give me that phone.', id: 'Kamu kecanduan. Sini ponselnya.' },
    try: { en: 'I struggle to put mine down too. Want to try a phone-free hour together?', id: 'Aku juga susah lepas ponsel. Mau coba satu jam tanpa ponsel bareng?' },
    why: { en: 'Doing it together turns a rule into a shared habit.', id: 'Melakukannya bersama mengubah aturan jadi kebiasaan bersama.' },
  },
]

export const starters: Text[] = [
  { en: 'What was the best part of your day, and the hardest?', id: 'Apa bagian terbaik hari ini, dan yang paling berat?' },
  { en: 'Is there anything on your mind you have not had a chance to say?', id: 'Ada yang lagi kepikiran tapi belum sempat kamu ceritakan?' },
  { en: 'What is one thing I could do this week that would make things easier for you?', id: 'Satu hal apa yang bisa aku lakukan minggu ini supaya lebih ringan buatmu?' },
  { en: 'Who have you enjoyed spending time with lately?', id: 'Akhir-akhir ini kamu senang menghabiskan waktu dengan siapa?' },
  { en: 'How have you been sleeping?', id: 'Tidurmu gimana akhir-akhir ini?' },
  { en: 'What is something you are looking forward to?', id: 'Ada hal yang sedang kamu nantikan?' },
  { en: 'If you could take one thing off your plate, what would it be?', id: 'Kalau bisa melepas satu beban, kamu pilih yang mana?' },
  { en: 'What helps you feel calm when things get busy?', id: 'Apa yang bikin kamu tenang saat sedang sibuk?' },
  { en: 'I have been thinking about you. How are you, really?', id: 'Aku lagi kepikiran kamu. Kamu gimana, yang sebenarnya?' },
  { en: 'What is something small that made you smile this week?', id: 'Hal kecil apa yang bikin kamu senyum minggu ini?' },
]

/** Short, warm messages to send. `{name}` is replaced with the person's name. */
export const messages: Text[] = [
  { en: 'Thinking of you today, {name}. No need to reply.', id: 'Lagi ingat kamu hari ini, {name}. Nggak perlu dibalas.' },
  { en: 'Proud of you for getting through this week. Want to grab dinner together?', id: 'Bangga kamu sudah melewati minggu ini. Mau makan malam bareng?' },
  { en: 'I am here if you want to talk, or if you just want company.', id: 'Aku ada kalau kamu mau cerita, atau sekadar ditemani.' },
  { en: 'Rest is part of the work too. Take it easy tonight, {name}.', id: 'Istirahat juga bagian dari usaha. Santai dulu malam ini, {name}.' },
]

/* ------------------------------ Warning signs ------------------------------ */

export interface SignLevel {
  key: 'watch' | 'talk' | 'act'
  label: Text
  action: Text
  signs: Text[]
}

export const signLevels: SignLevel[] = [
  {
    key: 'watch',
    label: { en: 'Stay close', id: 'Tetap dekat' },
    action: { en: 'Keep an eye out and spend relaxed time together.', id: 'Perhatikan dan habiskan waktu santai bersama.' },
    signs: [
      { en: 'More tired or irritable than usual for a few days', id: 'Lebih lelah atau mudah tersinggung selama beberapa hari' },
      { en: 'Staying up late on the phone', id: 'Begadang dengan ponsel' },
      { en: 'Worrying a lot about exams or deadlines', id: 'Sangat cemas soal ujian atau tenggat' },
      { en: 'Fewer messages or shorter replies', id: 'Pesan lebih jarang atau balasan lebih singkat' },
    ],
  },
  {
    key: 'talk',
    label: { en: 'Check in this week', id: 'Sapa minggu ini' },
    action: { en: 'Start a gentle conversation and offer support.', id: 'Mulai obrolan lembut dan tawarkan dukungan.' },
    signs: [
      { en: 'Changes in sleep or eating lasting two weeks or more', id: 'Perubahan tidur atau makan selama dua minggu atau lebih' },
      { en: 'Pulling away from friends, family or hobbies', id: 'Menjauh dari teman, keluarga, atau hobi' },
      { en: 'Grades or attendance dropping suddenly', id: 'Nilai atau kehadiran turun tiba-tiba' },
      { en: 'Several heavy days in their shared mood trend', id: 'Beberapa hari berat dalam tren mood yang dibagikan' },
    ],
  },
  {
    key: 'act',
    label: { en: 'Get help today', id: 'Cari bantuan hari ini' },
    action: { en: 'Stay with them and contact a crisis line or 112.', id: 'Temani dan hubungi layanan krisis atau 112.' },
    signs: [
      { en: 'Talking about wanting to die or being a burden', id: 'Bicara ingin mati atau merasa jadi beban' },
      { en: 'Hurting themselves, or looking for ways to', id: 'Menyakiti diri, atau mencari cara untuk itu' },
      { en: 'Giving away belongings or saying goodbye', id: 'Membagikan barang atau mengucapkan selamat tinggal' },
      { en: 'Sudden calm after a long period of distress', id: 'Tiba-tiba tenang setelah lama tertekan' },
    ],
  },
]

export const crisisLines: { name: string; number: string; tel: string; detail: Text }[] = [
  { name: '112', number: '112', tel: '112', detail: { en: 'Emergency services, 24 hours', id: 'Layanan darurat, 24 jam' } },
  { name: 'SEJIWA', number: '119 ext. 8', tel: '119', detail: { en: 'Mental health support line', id: 'Layanan dukungan kesehatan jiwa' } },
]

/* --------------------------- Weekly support plan --------------------------- */

export const supportActions: { id: string; label: Text; hint: Text }[] = [
  {
    id: 'ask-open',
    label: { en: 'Ask one open question', id: 'Ajukan satu pertanyaan terbuka' },
    hint: { en: 'Use a starter from Parent Coach.', id: 'Pakai pembuka obrolan dari Panduan.' },
  },
  {
    id: 'warm-message',
    label: { en: 'Send a warm message, no reply needed', id: 'Kirim pesan hangat tanpa perlu dibalas' },
    hint: { en: 'Small and often beats big and rare.', id: 'Kecil tapi sering lebih baik dari besar tapi jarang.' },
  },
  {
    id: 'time-together',
    label: { en: 'Share 20 minutes with no agenda', id: 'Luangkan 20 menit tanpa agenda' },
    hint: { en: 'A walk, a meal, a drive.', id: 'Jalan kaki, makan, atau menyetir bersama.' },
  },
  {
    id: 'phone-free',
    label: { en: 'Have one phone-free meal together', id: 'Satu kali makan bersama tanpa ponsel' },
    hint: { en: 'You put yours away too.', id: 'Kamu juga menyimpan ponselmu.' },
  },
  {
    id: 'notice-effort',
    label: { en: 'Name one thing they did well', id: 'Sebutkan satu hal baik yang ia lakukan' },
    hint: { en: 'Be specific about the effort.', id: 'Sebutkan usahanya dengan spesifik.' },
  },
  {
    id: 'self-care',
    label: { en: 'Do one thing for yourself', id: 'Lakukan satu hal untuk dirimu' },
    hint: { en: 'Rest helps you show up calmly.', id: 'Istirahat membantumu hadir dengan tenang.' },
  },
]

export const selfCare: { title: Text; text: Text }[] = [
  {
    title: { en: 'Name the worry', id: 'Namai kekhawatiranmu' },
    text: { en: 'Fear is a sign of love. Saying it out loud to yourself makes it lighter.', id: 'Takut adalah tanda sayang. Mengucapkannya pada diri sendiri membuatnya lebih ringan.' },
  },
  {
    title: { en: 'Share the load', id: 'Bagi bebannya' },
    text: { en: 'Talk with one adult you trust. You do not have to carry this alone.', id: 'Bicaralah dengan satu orang dewasa yang kamu percaya. Kamu tidak harus menanggungnya sendiri.' },
  },
  {
    title: { en: 'Keep your basics', id: 'Jaga kebutuhan dasarmu' },
    text: { en: 'Sleep, regular meals and a short walk help you stay calm and patient.', id: 'Tidur, makan teratur, dan jalan kaki singkat membantumu tetap tenang dan sabar.' },
  },
  {
    title: { en: 'Progress is not a straight line', id: 'Kemajuan tidak selalu lurus' },
    text: { en: 'A hard day after a good week is normal. Look at the trend, not one point.', id: 'Hari berat setelah minggu yang baik itu wajar. Lihat trennya, bukan satu titik.' },
  },
]
