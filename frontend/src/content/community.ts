import type { Text } from '../i18n/core.ts'
import type { MoodLevel } from '../lib/mood'

export type RoomKey = 'open' | 'burnout' | 'night' | 'lonely' | 'digital' | 'family' | 'calm' | 'wins'
export type ReactionKind = 'hug' | 'same' | 'strength'

export interface Room {
  key: RoomKey
  name: Text
  description: Text
  members: number
  /** A Lumify tool that helps with what this room talks about. */
  tool: { to: string; label: Text }
}

export const rooms: Room[] = [
  {
    key: 'open',
    name: { en: 'Open stories', id: 'Cerita bebas' },
    description: { en: 'Anything on your mind. No topic is too small.', id: 'Apa pun yang ada di pikiranmu. Tidak ada cerita yang terlalu kecil.' },
    members: 3120,
    tool: { to: '/app/user/journal?write=1', label: { en: 'Write it in your journal', id: 'Tulis di jurnalmu' } },
  },
  {
    key: 'burnout',
    name: { en: 'Study & work burnout', id: 'Burnout kuliah & kerja' },
    description: { en: 'Thesis, exams, deadlines, overtime. Vent and share what helps.', id: 'Skripsi, ujian, tenggat, lembur. Curhat dan berbagi yang membantu.' },
    members: 2480,
    tool: { to: '/app/user/focus', label: { en: 'Try a focus block with breaks', id: 'Coba blok fokus dengan jeda' } },
  },
  {
    key: 'night',
    name: { en: 'Late-night anxiety', id: 'Cemas di malam hari' },
    description: { en: 'For racing thoughts after midnight. Someone is usually awake.', id: 'Untuk pikiran yang berisik lewat tengah malam. Biasanya ada yang masih terjaga.' },
    members: 1860,
    tool: { to: '/app/user/toolkit', label: { en: 'Breathing & grounding', id: 'Latihan napas & grounding' } },
  },
  {
    key: 'lonely',
    name: { en: 'Loneliness & living away', id: 'Kesepian & merantau' },
    description: { en: 'Far from home, new city, or just feeling alone in a crowd.', id: 'Jauh dari rumah, kota baru, atau merasa sendiri di tengah keramaian.' },
    members: 1540,
    tool: { to: '/app/user/circle', label: { en: 'Build your Circle of Trust', id: 'Bangun Lingkar Kepercayaan' } },
  },
  {
    key: 'digital',
    name: { en: 'Digital overload', id: 'Kelelahan digital' },
    description: { en: 'Doomscrolling, comparison, always-online fatigue.', id: 'Doomscrolling, membandingkan diri, lelah selalu online.' },
    members: 1290,
    tool: { to: '/app/user/journal?check=digital_balance', label: { en: 'Take the digital balance check', id: 'Cek keseimbangan digital' } },
  },
  {
    key: 'family',
    name: { en: 'Family & relationships', id: 'Keluarga & hubungan' },
    description: { en: 'Parents, partners, friends. The people we love can be heavy too.', id: 'Orang tua, pasangan, teman. Orang tersayang pun bisa terasa berat.' },
    members: 1730,
    tool: { to: '/app/user/lumify', label: { en: 'Practise the talk with Lumify', id: 'Latih obrolannya dengan Lumify' } },
  },
  {
    key: 'calm',
    name: { en: 'Calm techniques', id: 'Teknik menenangkan' },
    description: { en: 'What actually works for you. Share it so others can try.', id: 'Yang benar-benar berhasil untukmu. Bagikan agar orang lain bisa mencoba.' },
    members: 980,
    tool: { to: '/app/user/toolkit', label: { en: 'Open the calm toolkit', id: 'Buka toolkit tenang' } },
  },
  {
    key: 'wins',
    name: { en: 'Small wins', id: 'Kemenangan kecil' },
    description: { en: 'Got out of bed? Drank water? It counts. Celebrate here.', id: 'Bangun dari kasur? Minum air? Itu berarti. Rayakan di sini.' },
    members: 2210,
    tool: { to: '/app/user/motivation', label: { en: 'Daily motivation', id: 'Motivasi harian' } },
  },
]

export const roomByKey = Object.fromEntries(rooms.map((r) => [r.key, r])) as Record<RoomKey, Room>

export interface Author {
  /** anon: random alias · named: chose to show their name · peer: trained listener · bot: Lumify, automated */
  kind: 'anon' | 'named' | 'peer' | 'bot'
  name: string
}

export interface Reply {
  id: string
  postId: string
  author: Author
  text: Text | string
  /** For replies to a reply: the alias being answered. */
  replyTo?: string
  minutesAgo?: number
  createdAt?: number
  hugs: number
  mine?: boolean
}

export interface Post {
  id: string
  room: RoomKey
  author: Author
  text: Text | string
  mood?: MoodLevel
  minutesAgo?: number
  createdAt?: number
  reactions: Record<ReactionKind, number>
  replies: Reply[]
  mine?: boolean
}

const anon = (name: string): Author => ({ kind: 'anon', name })
const named = (name: string): Author => ({ kind: 'named', name })
const peer = (name: string): Author => ({ kind: 'peer', name })

let n = 0
const reply = (postId: string, author: Author, minutesAgo: number, hugs: number, text: Text, replyTo?: string): Reply => ({
  id: `${postId}-r${++n}`,
  postId,
  author,
  minutesAgo,
  hugs,
  text,
  replyTo,
})

export const seedPosts: Post[] = [
  {
    id: 's1',
    room: 'night',
    author: anon('Awan Tenang #907'),
    mood: 'low',
    minutesAgo: 38,
    reactions: { hug: 29, same: 41, strength: 6 },
    text: {
      en: 'It’s 2 AM and my mind keeps replaying a conversation from today. I know it’s not a big deal but my chest feels tight. Anyone else awake? What helps you fall asleep?',
      id: 'Udah jam 2 pagi dan pikiranku terus mengulang obrolan tadi siang. Aku tahu itu bukan masalah besar, tapi dadaku sesak. Ada yang masih bangun? Apa yang bikin kalian bisa tidur?',
    },
    replies: [],
  },
  {
    id: 's2',
    room: 'burnout',
    author: anon('Beruang Senja #214'),
    mood: 'neutral',
    minutesAgo: 95,
    reactions: { hug: 11, same: 24, strength: 38 },
    text: {
      en: 'Thesis revisions for the third time this month. Today I tried 25-minute focus blocks and actually finished one section. Small, but it felt good.',
      id: 'Revisi skripsi ketiga kalinya bulan ini. Hari ini aku coba blok fokus 25 menit dan beneran selesai satu subbab. Kecil, tapi rasanya lega.',
    },
    replies: [],
  },
  {
    id: 's3',
    room: 'lonely',
    author: named('Rizky A.'),
    mood: 'low',
    minutesAgo: 240,
    reactions: { hug: 44, same: 36, strength: 9 },
    text: {
      en: 'First year living away from home in Yogya. Campus is crowded but I still feel alone most evenings. I’m posting with my name because I’d honestly like to make friends here.',
      id: 'Tahun pertama merantau di Jogja. Kampus ramai, tapi tiap malam aku tetap merasa sendirian. Aku pakai nama asli karena jujur pengin dapat teman di sini.',
    },
    replies: [],
  },
  {
    id: 's4',
    room: 'digital',
    author: anon('Daun Pagi #331'),
    mood: 'good',
    minutesAgo: 420,
    reactions: { hug: 4, same: 12, strength: 27 },
    text: {
      en: 'Day 5 of moving Instagram off my home screen. I check my phone way less at night now, and I don’t compare myself as much.',
      id: 'Hari ke-5 memindahkan Instagram dari layar utama. Sekarang aku jauh lebih jarang cek HP malam-malam, dan nggak terlalu membandingkan diri lagi.',
    },
    replies: [],
  },
  {
    id: 's5',
    room: 'family',
    author: anon('Embun Lembut #48'),
    mood: 'very_low',
    minutesAgo: 610,
    reactions: { hug: 52, same: 18, strength: 14 },
    text: {
      en: 'My parents keep comparing me with my cousin who already works at a bank. I know they mean well, but every family dinner makes me feel like I’m failing.',
      id: 'Orang tuaku terus membandingkan aku dengan sepupu yang sudah kerja di bank. Aku tahu niat mereka baik, tapi tiap makan malam keluarga aku merasa gagal.',
    },
    replies: [],
  },
  {
    id: 's6',
    room: 'calm',
    author: anon('Ombak Pelan #640'),
    mood: 'good',
    minutesAgo: 900,
    reactions: { hug: 15, same: 8, strength: 31 },
    text: {
      en: 'The 5-4-3-2-1 grounding exercise got me through a panic moment on the KRL today. 5 things I see, 4 I can touch, 3 I hear… Sharing in case it helps someone.',
      id: 'Latihan grounding 5-4-3-2-1 bantu aku melewati momen panik di KRL tadi. 5 hal yang kulihat, 4 yang bisa kusentuh, 3 yang kudengar… Berbagi, siapa tahu membantu.',
    },
    replies: [],
  },
  {
    id: 's7',
    room: 'wins',
    author: named('Sinta'),
    mood: 'very_good',
    minutesAgo: 1320,
    reactions: { hug: 52, same: 17, strength: 46 },
    text: {
      en: 'Told my older sister I have been struggling. She just listened, no advice. I did not expect that to feel so light.',
      id: 'Aku cerita ke kakak kalau aku lagi berat. Dia cuma mendengarkan, tanpa nasihat. Nggak nyangka rasanya bisa seringan itu.',
    },
    replies: [],
  },
  {
    id: 's8',
    room: 'burnout',
    author: anon('Kopi Hangat #122'),
    mood: 'very_low',
    minutesAgo: 1500,
    reactions: { hug: 33, same: 47, strength: 12 },
    text: {
      en: 'Third week of overtime. I come home at 10 PM and just stare at the ceiling. I don’t even enjoy weekends anymore because I’m dreading Monday.',
      id: 'Minggu ketiga lembur. Pulang jam 10 malam cuma bisa menatap langit-langit. Akhir pekan pun nggak bisa dinikmati karena sudah takut hari Senin.',
    },
    replies: [],
  },
  {
    id: 's9',
    room: 'open',
    author: anon('Pelangi Biru #775'),
    mood: 'neutral',
    minutesAgo: 1850,
    reactions: { hug: 9, same: 21, strength: 10 },
    text: {
      en: 'Does anyone else feel weird saying “I’m not okay” out loud? Writing it here is the first time.',
      id: 'Ada yang merasa aneh bilang “aku lagi nggak baik-baik saja” secara langsung? Menulis di sini adalah pertama kalinya buatku.',
    },
    replies: [],
  },
  {
    id: 's10',
    room: 'lonely',
    author: anon('Bintang Kecil #58'),
    mood: 'low',
    minutesAgo: 2600,
    reactions: { hug: 27, same: 30, strength: 5 },
    text: {
      en: 'Working remotely from a kos in Jakarta. Some days I realise I haven’t spoken out loud to anyone since morning.',
      id: 'Kerja remote dari kos di Jakarta. Kadang aku sadar belum ngomong sama siapa pun sejak pagi.',
    },
    replies: [],
  },
]

// Replies are written against their post so the conversation reads naturally.
seedPosts[0].replies = [
  reply('s1', peer('Kak Laras'), 30, 18, {
    en: 'I’m here. Replaying conversations is your mind trying to keep you safe, not proof you did something wrong. Try breathing in for 4, holding 7, out for 8, three times. Want to tell us what part keeps looping?',
    id: 'Aku di sini. Mengulang-ulang obrolan itu cara pikiranmu menjaga dirimu, bukan bukti kamu salah. Coba tarik napas 4 hitungan, tahan 7, buang 8, tiga kali. Mau cerita bagian mana yang terus berulang?',
  }),
  reply('s1', anon('Daun Pagi #331'), 26, 7, {
    en: 'Same here last week. What helped me: writing the thought on paper and telling myself “I’ll deal with it at 10 AM.” Sounds silly but it works.',
    id: 'Sama, minggu lalu aku juga gitu. Yang bantu aku: tulis pikirannya di kertas lalu bilang ke diri sendiri “nanti aku urus jam 10 pagi.” Kedengarannya konyol tapi berhasil.',
  }),
  reply(
    's1',
    anon('Awan Tenang #907'),
    20,
    5,
    { en: 'Thank you both. Trying the paper thing now. Feels a bit lighter already.', id: 'Makasih kalian berdua. Lagi coba cara kertasnya. Udah sedikit lebih ringan.' },
    'Daun Pagi #331',
  ),
]
seedPosts[1].replies = [
  reply('s2', named('Dimas'), 80, 9, {
    en: 'A finished section is a finished section! Revisions mean your supervisor is reading closely. You’re closer than you think.',
    id: 'Satu subbab selesai itu nyata! Revisi artinya dosenmu membaca dengan serius. Kamu lebih dekat dari yang kamu kira.',
  }),
]
seedPosts[2].replies = [
  reply('s3', anon('Embun Lembut #48'), 200, 12, {
    en: 'I was a rantau kid too. The second semester got so much better once I joined one small club. Not big events, small ones.',
    id: 'Aku juga anak rantau. Semester dua jauh lebih baik setelah aku ikut satu UKM kecil. Bukan acara besar, yang kecil aja.',
  }),
  reply('s3', peer('Kak Bima'), 180, 15, {
    en: 'Thank you for being brave enough to use your name, Rizky. Feeling lonely in a crowd is very common in the first year. Is there one person in class you could invite for a quick angkringan chat this week?',
    id: 'Terima kasih sudah berani pakai nama, Rizky. Merasa sepi di tengah keramaian itu sangat umum di tahun pertama. Ada satu orang di kelas yang bisa kamu ajak ngobrol di angkringan minggu ini?',
  }),
  reply(
    's3',
    named('Rizky A.'),
    150,
    8,
    { en: 'There is actually. I’ll try asking him after Thursday’s class. Thanks Kak.', id: 'Sebenarnya ada. Aku coba ajak dia habis kelas Kamis. Makasih Kak.' },
    'Kak Bima',
  ),
]
seedPosts[4].replies = [
  reply('s5', peer('Kak Laras'), 590, 21, {
    en: 'Being compared hurts, especially at the table where you should feel at home. Your path is not late, it’s yours. If you want, you could tell them one sentence: “I know you care, and comparisons make me feel smaller.”',
    id: 'Dibandingkan itu menyakitkan, apalagi di meja makan yang seharusnya terasa seperti rumah. Jalanmu tidak terlambat, itu jalanmu. Kalau mau, coba sampaikan satu kalimat: “Aku tahu kalian peduli, tapi dibandingkan bikin aku merasa kecil.”',
  }),
]
seedPosts[6].replies = [
  reply('s7', anon('Bintang Kecil #58'), 1300, 6, {
    en: 'This made me smile. Maybe I’ll text my brother tonight.',
    id: 'Ini bikin aku senyum. Mungkin aku chat kakakku malam ini.',
  }),
]
seedPosts[7].replies = [
  reply('s8', anon('Beruang Senja #214'), 1450, 10, {
    en: 'Dreading Monday from Saturday is so real. You’re not weak, three weeks of overtime would drain anyone.',
    id: 'Takut Senin dari hari Sabtu itu nyata banget. Kamu nggak lemah, tiga minggu lembur bisa menguras siapa pun.',
  }),
  reply('s8', peer('Kak Bima'), 1400, 16, {
    en: 'This sounds like burnout, and it’s worth taking seriously. If the heaviness stays for two weeks or more, talking to a psychologist can really help. The Professional Support page can prepare a summary for you.',
    id: 'Ini terdengar seperti burnout, dan layak ditanggapi serius. Kalau rasa berat bertahan dua minggu atau lebih, bicara dengan psikolog bisa sangat membantu. Halaman Bantuan Profesional bisa menyiapkan ringkasannya untukmu.',
  }),
]
seedPosts[8].replies = [
  reply('s9', anon('Ombak Pelan #640'), 1800, 8, {
    en: 'Writing it is still saying it. Proud of you for the first step.',
    id: 'Menulis juga termasuk mengatakannya. Bangga sama kamu untuk langkah pertamanya.',
  }),
]

/** Short, kind phrases people can tap when they don't know what to write. */
export const supportPhrases: Text[] = [
  { en: 'You’re not alone in this.', id: 'Kamu nggak sendirian.' },
  { en: 'I’ve felt this too.', id: 'Aku juga pernah merasakannya.' },
  { en: 'Proud of you for sharing.', id: 'Bangga kamu mau berbagi.' },
  { en: 'Take it one step at a time.', id: 'Pelan-pelan aja, satu langkah dulu.' },
  { en: 'Sending you a warm hug.', id: 'Kirim peluk hangat buat kamu.' },
]

export const crisisPattern =
  /(bunuh diri|ingin mati|pengen mati|pingin mati|mau mati|mati aja|akhiri hidup|mengakhiri hidup|menyakiti diri|melukai diri|self.?harm|suicid|kill myself|end my life|want to die)/i

/** Personal details that would break anonymity: phone numbers, emails, @handles, addresses. */
export const personalInfoPattern =
  /(\+?62|\b0)8\d{7,11}\b|[\w.+-]+@[\w-]+\.[\w.]+|(^|\s)@[a-z0-9_.]{3,}|\b(jl\.?|jalan)\s+[a-z]/i

/** Judgemental phrases we gently stop in a safe space. */
export const harshPattern =
  /\b(lebay|alay|cengeng|lemah banget|bodoh|tolol|goblok|baper doang|drama queen|kurang iman|kurang bersyukur|cari perhatian|caper|stupid|pathetic|attention seeker|just get over it)\b/i

const aliasWords = ['Beruang', 'Awan', 'Daun', 'Bintang', 'Ombak', 'Kopi', 'Pelangi', 'Embun', 'Senja', 'Bulan']
const aliasTones = ['Senja', 'Tenang', 'Pagi', 'Kecil', 'Pelan', 'Hangat', 'Lembut', 'Biru', 'Teduh', 'Ramah']
export function newAlias() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
  return `${pick(aliasWords)} ${pick(aliasTones)} #${Math.floor(100 + Math.random() * 900)}`
}
