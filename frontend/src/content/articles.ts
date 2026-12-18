import type { Text } from '../i18n/core.ts'
import type { BearPose } from '../components/ui/LumifyBear'

export type Topic = 'basics' | 'stress' | 'anxiety' | 'sleep' | 'digital' | 'relationships' | 'mindfulness'

export const topics: { value: Topic; label: Text; color: string }[] = [
  { value: 'basics', label: { en: 'Mental health basics', id: 'Dasar kesehatan mental' }, color: '#A98970' },
  { value: 'stress', label: { en: 'Stress & burnout', id: 'Stres & burnout' }, color: '#D4954D' },
  { value: 'anxiety', label: { en: 'Anxiety', id: 'Kecemasan' }, color: '#B5654F' },
  { value: 'sleep', label: { en: 'Sleep & rest', id: 'Tidur & istirahat' }, color: '#7D7AA8' },
  { value: 'digital', label: { en: 'Digital wellbeing', id: 'Kesejahteraan digital' }, color: '#5E8C8A' },
  { value: 'relationships', label: { en: 'Relationships', id: 'Hubungan' }, color: '#C77B8B' },
  { value: 'mindfulness', label: { en: 'Mindfulness', id: 'Mindfulness' }, color: '#7C9070' },
]

export interface Section {
  heading: Text
  body?: Text
  points?: Text[]
}

export interface Article {
  id: string
  topic: Topic
  title: Text
  summary: Text
  minutes: number
  pose: BearPose
  sections: Section[]
  /** A Lumify feature to practise what the article teaches. */
  practice: { to: string; label: Text }
}

export const articles: Article[] = [
  {
    id: 'understanding-anxiety',
    topic: 'anxiety',
    title: { en: 'Understanding anxiety: why your body sounds the alarm', id: 'Memahami kecemasan: kenapa tubuhmu membunyikan alarm' },
    summary: {
      en: 'Anxiety is your body trying to protect you. Learn what is happening and three ways to turn the volume down.',
      id: 'Kecemasan adalah cara tubuh melindungimu. Pahami apa yang terjadi dan tiga cara untuk meredakannya.',
    },
    minutes: 6,
    pose: 'threeQuarter',
    sections: [
      {
        heading: { en: 'What anxiety is', id: 'Apa itu kecemasan' },
        body: {
          en: 'Anxiety is the brain’s threat system switching on: the heart speeds up, breathing gets shallow and thoughts race towards “what if”. It is useful before an exam or a busy road. It becomes a problem when it switches on often, stays on for a long time, or appears without a clear reason.',
          id: 'Kecemasan adalah sistem tanda bahaya otak yang menyala: jantung berdebar, napas jadi pendek, dan pikiran berlari ke “bagaimana kalau”. Ini berguna sebelum ujian atau saat menyeberang jalan. Ia jadi masalah kalau sering muncul, bertahan lama, atau datang tanpa alasan yang jelas.',
        },
      },
      {
        heading: { en: 'Common signs', id: 'Tanda yang sering muncul' },
        points: [
          { en: 'Restlessness, a tight chest or stomach, trembling hands', id: 'Gelisah, dada atau perut terasa tegang, tangan gemetar' },
          { en: 'Overthinking, especially late at night', id: 'Overthinking, terutama larut malam' },
          { en: 'Avoiding places, people or tasks that feel risky', id: 'Menghindari tempat, orang, atau tugas yang terasa berisiko' },
          { en: 'Trouble falling or staying asleep', id: 'Sulit tidur atau sering terbangun' },
        ],
      },
      {
        heading: { en: 'Three things that help right now', id: 'Tiga hal yang membantu saat ini' },
        points: [
          { en: 'Slow your exhale: breathe in for 4, out for 6. A longer out-breath tells the body it is safe.', id: 'Perlambat hembusan: tarik napas 4 hitungan, hembuskan 6. Hembusan panjang memberi tahu tubuh bahwa kamu aman.' },
          { en: 'Name it: “I notice I am feeling anxious.” Naming a feeling lowers its intensity.', id: 'Namai: “Aku sadar aku sedang cemas.” Menamai perasaan menurunkan intensitasnya.' },
          { en: 'Ground yourself with 5-4-3-2-1: five things you see, four you can touch, three you hear, two you smell, one you taste.', id: 'Grounding 5-4-3-2-1: lima hal yang kamu lihat, empat yang bisa disentuh, tiga yang didengar, dua yang dicium, satu yang dirasa.' },
        ],
      },
      {
        heading: { en: 'When to get help', id: 'Kapan perlu bantuan' },
        body: {
          en: 'If anxiety gets in the way of study, work or sleep for more than two weeks, talk to a counsellor or psychologist. Panic attacks that keep returning are very treatable, and you do not have to wait for things to get worse.',
          id: 'Jika kecemasan mengganggu kuliah, kerja, atau tidur lebih dari dua minggu, bicaralah dengan konselor atau psikolog. Serangan panik yang berulang sangat bisa ditangani, dan kamu tidak perlu menunggu keadaan memburuk.',
        },
      },
    ],
    practice: { to: '/app/user/toolkit', label: { en: 'Try a grounding exercise', id: 'Coba latihan grounding' } },
  },
  {
    id: 'burnout-signs',
    topic: 'stress',
    title: { en: 'Burnout is not laziness: spotting it early', id: 'Burnout bukan malas: mengenalinya sejak dini' },
    summary: {
      en: 'Exhaustion, cynicism and feeling ineffective. How burnout builds up in students and young workers, and how to recover.',
      id: 'Lelah, sinis, dan merasa tidak berguna. Bagaimana burnout menumpuk pada mahasiswa dan pekerja muda, serta cara pulih.',
    },
    minutes: 7,
    pose: 'working',
    sections: [
      {
        heading: { en: 'Three signs of burnout', id: 'Tiga tanda burnout' },
        points: [
          { en: 'Exhaustion that sleep does not fix', id: 'Kelelahan yang tidak hilang meski sudah tidur' },
          { en: 'Feeling distant or cynical about your work or studies', id: 'Merasa jauh atau sinis terhadap kerja atau kuliah' },
          { en: 'Feeling that nothing you do is good enough', id: 'Merasa apa pun yang kamu lakukan tidak pernah cukup' },
        ],
      },
      {
        heading: { en: 'Why it happens', id: 'Kenapa bisa terjadi' },
        body: {
          en: 'Burnout grows when demands stay high for a long time and recovery stays low: back-to-back deadlines, part-time jobs, always-on chats and no real breaks. It is a sign of overload, not a sign of weakness.',
          id: 'Burnout tumbuh saat tuntutan tinggi dalam waktu lama sementara pemulihan rendah: tenggat beruntun, kerja paruh waktu, grup chat yang tak pernah sepi, dan tanpa jeda yang sungguhan. Ini tanda kelebihan beban, bukan tanda lemah.',
        },
      },
      {
        heading: { en: 'Small steps to recover', id: 'Langkah kecil untuk pulih' },
        points: [
          { en: 'Work in focused blocks with real breaks away from the screen', id: 'Bekerja dalam blok fokus dengan jeda sungguhan jauh dari layar' },
          { en: 'Pick one thing you can say no to this week', id: 'Pilih satu hal yang bisa kamu tolak minggu ini' },
          { en: 'Protect sleep like an appointment', id: 'Jaga jam tidur seperti janji temu' },
          { en: 'Tell one person how you are really doing', id: 'Ceritakan ke satu orang bagaimana keadaanmu sebenarnya' },
        ],
      },
    ],
    practice: { to: '/app/user/focus', label: { en: 'Start a focus session', id: 'Mulai sesi fokus' } },
  },
  {
    id: 'digital-balance',
    topic: 'digital',
    title: { en: 'Doomscrolling and your mood: building a healthier screen routine', id: 'Doomscrolling dan suasana hati: membangun rutinitas layar yang lebih sehat' },
    summary: {
      en: 'Endless feeds are designed to keep you scrolling. Simple, realistic habits that give you back control.',
      id: 'Linimasa tanpa ujung dirancang agar kamu terus menggulir. Kebiasaan sederhana dan realistis untuk mengambil kendali lagi.',
    },
    minutes: 5,
    pose: 'walking',
    sections: [
      {
        heading: { en: 'Why it is hard to stop', id: 'Kenapa sulit berhenti' },
        body: {
          en: 'Feeds give unpredictable rewards: sometimes something funny, sometimes nothing. That uncertainty is exactly what keeps the thumb moving. Comparing yourself with highlight reels can also lower mood and self-esteem.',
          id: 'Linimasa memberi hadiah yang tidak terduga: kadang lucu, kadang kosong. Ketidakpastian itulah yang membuat jempol terus bergerak. Membandingkan diri dengan sorotan hidup orang lain juga bisa menurunkan mood dan harga diri.',
        },
      },
      {
        heading: { en: 'Habits that work', id: 'Kebiasaan yang berhasil' },
        points: [
          { en: 'Turn off non-essential notifications. Keep only people, not apps.', id: 'Matikan notifikasi yang tidak penting. Simpan dari orang, bukan dari aplikasi.' },
          { en: 'Move social apps off your home screen.', id: 'Pindahkan aplikasi media sosial dari layar utama.' },
          { en: 'Set a digital sunset 45 minutes before bed.', id: 'Tetapkan digital sunset 45 menit sebelum tidur.' },
          { en: 'Before opening an app, ask: “What am I looking for?”', id: 'Sebelum membuka aplikasi, tanya: “Apa yang sedang kucari?”' },
        ],
      },
      {
        heading: { en: 'Notice how you feel', id: 'Perhatikan perasaanmu' },
        body: {
          en: 'After 15 minutes of scrolling, check in with yourself. Lighter or heavier? Logging it for a week often shows a clear pattern you can act on.',
          id: 'Setelah 15 menit menggulir, cek dirimu. Terasa lebih ringan atau lebih berat? Mencatatnya selama seminggu sering memperlihatkan pola yang jelas untuk ditindaklanjuti.',
        },
      },
    ],
    practice: { to: '/app/user/journal?check=digital_balance', label: { en: 'Take the digital balance check', id: 'Ikuti cek keseimbangan digital' } },
  },
  {
    id: 'sleep-hygiene',
    topic: 'sleep',
    title: { en: 'Sleep hygiene: small changes for deeper rest', id: 'Sleep hygiene: perubahan kecil untuk tidur lebih nyenyak' },
    summary: {
      en: 'Sleep and mood are tightly linked. Practical tips to fall asleep sooner and wake up clearer.',
      id: 'Tidur dan suasana hati saling terkait erat. Tips praktis untuk lebih cepat terlelap dan bangun lebih segar.',
    },
    minutes: 5,
    pose: 'sleeping',
    sections: [
      {
        heading: { en: 'Why sleep matters for your mind', id: 'Kenapa tidur penting untuk pikiran' },
        body: {
          en: 'A short night makes the brain’s alarm centre more reactive, so small problems feel bigger the next day. Most young adults need 7 to 9 hours.',
          id: 'Malam yang pendek membuat pusat alarm otak lebih reaktif, sehingga masalah kecil terasa lebih besar keesokan harinya. Kebanyakan dewasa muda butuh 7 sampai 9 jam.',
        },
      },
      {
        heading: { en: 'A calmer evening routine', id: 'Rutinitas malam yang lebih tenang' },
        points: [
          { en: 'Go to bed and wake up at roughly the same time, weekends included.', id: 'Tidur dan bangun di jam yang kurang lebih sama, termasuk akhir pekan.' },
          { en: 'Avoid caffeine after 2 PM.', id: 'Hindari kafein setelah pukul 14.00.' },
          { en: 'Dim the lights and screens in the last hour.', id: 'Redupkan lampu dan layar di satu jam terakhir.' },
          { en: 'If you cannot sleep after 20 minutes, get up and do something quiet until sleepy.', id: 'Jika belum bisa tidur setelah 20 menit, bangun dan lakukan hal tenang sampai mengantuk.' },
        ],
      },
      {
        heading: { en: 'Racing thoughts at night', id: 'Pikiran berisik di malam hari' },
        body: {
          en: 'Write the worries down before bed and add one next step for each. Your brain can let go more easily once it knows nothing will be forgotten.',
          id: 'Tuliskan kekhawatiranmu sebelum tidur, tambahkan satu langkah berikutnya untuk masing-masing. Otak lebih mudah melepas setelah tahu tidak ada yang terlupa.',
        },
      },
    ],
    practice: { to: '/app/user/journal?write=1', label: { en: 'Write a worry list', id: 'Tulis daftar kekhawatiran' } },
  },
  {
    id: 'naming-feelings',
    topic: 'basics',
    title: { en: 'Name it to tame it: why labelling feelings helps', id: 'Namai untuk menenangkan: kenapa melabeli perasaan itu membantu' },
    summary: {
      en: 'Putting feelings into words is one of the simplest ways to calm them. A short guide to building your emotional vocabulary.',
      id: 'Mengungkapkan perasaan lewat kata adalah salah satu cara paling sederhana untuk menenangkannya. Panduan singkat memperkaya kosakata emosi.',
    },
    minutes: 4,
    pose: 'reading',
    sections: [
      {
        heading: { en: 'Beyond “fine” and “bad”', id: 'Lebih dari “baik” dan “buruk”' },
        body: {
          en: 'Studies on affect labelling show that naming an emotion can lower its intensity. The more precise the word, the easier it is to know what you need: “disappointed” asks for something different than “exhausted”.',
          id: 'Penelitian tentang affect labelling menunjukkan bahwa menamai emosi dapat menurunkan intensitasnya. Semakin tepat katanya, semakin mudah tahu apa yang kamu butuhkan: “kecewa” butuh hal yang berbeda dengan “kelelahan”.',
        },
      },
      {
        heading: { en: 'Try these words', id: 'Coba kata-kata ini' },
        points: [
          { en: 'Instead of “sad”: lonely, disappointed, homesick, grieving', id: 'Selain “sedih”: kesepian, kecewa, rindu rumah, berduka' },
          { en: 'Instead of “stressed”: overwhelmed, pressured, stuck, behind', id: 'Selain “stres”: kewalahan, tertekan, buntu, tertinggal' },
          { en: 'Instead of “okay”: calm, content, relieved, hopeful', id: 'Selain “oke”: tenang, puas, lega, penuh harap' },
        ],
      },
      {
        heading: { en: 'Make it a habit', id: 'Jadikan kebiasaan' },
        body: {
          en: 'A daily check-in takes ten seconds. Over a few weeks, your mood history shows what lifts you and what drains you.',
          id: 'Check-in harian hanya butuh sepuluh detik. Dalam beberapa minggu, riwayat mood-mu akan menunjukkan apa yang menguatkan dan apa yang menguras.',
        },
      },
    ],
    practice: { to: '/app/user/journal', label: { en: 'Do a mood check-in', id: 'Lakukan check-in mood' } },
  },
  {
    id: 'asking-for-support',
    topic: 'relationships',
    title: { en: 'How to tell someone you are not okay', id: 'Cara bilang ke seseorang bahwa kamu sedang tidak baik-baik saja' },
    summary: {
      en: 'Opening up is hard, especially when you fear being judged. Simple scripts for starting the conversation.',
      id: 'Terbuka itu sulit, apalagi kalau takut dihakimi. Kalimat sederhana untuk memulai percakapan.',
    },
    minutes: 5,
    pose: 'love',
    sections: [
      {
        heading: { en: 'Choose your person', id: 'Pilih orangnya' },
        body: {
          en: 'It does not need to be the closest person, just a safe one: someone who listens more than they lecture. A friend, sibling, lecturer or counsellor all count.',
          id: 'Tidak harus orang yang paling dekat, cukup yang aman: seseorang yang lebih banyak mendengar daripada menasihati. Teman, saudara, dosen, atau konselor semuanya bisa.',
        },
      },
      {
        heading: { en: 'Words you can borrow', id: 'Kalimat yang bisa kamu pinjam' },
        points: [
          { en: '“Can I tell you something? I don’t need advice, I just need someone to listen.”', id: '“Boleh aku cerita? Aku nggak butuh saran, cuma butuh didengar.”' },
          { en: '“I’ve been having a hard time lately and I didn’t know who to tell.”', id: '“Akhir-akhir ini aku lagi berat, dan aku bingung mau cerita ke siapa.”' },
          { en: '“It’s hard for me to say this, but I think I need some help.”', id: '“Susah buatku ngomong ini, tapi kayaknya aku butuh bantuan.”' },
        ],
      },
      {
        heading: { en: 'If it does not go well', id: 'Kalau tidak berjalan baik' },
        body: {
          en: 'Some people react badly because they are scared or do not know what to say. That says more about them than about you. Try someone else; your feelings are still valid.',
          id: 'Sebagian orang bereaksi kurang baik karena takut atau tidak tahu harus bilang apa. Itu lebih mencerminkan mereka daripada kamu. Coba ke orang lain; perasaanmu tetap valid.',
        },
      },
    ],
    practice: { to: '/app/user/circle', label: { en: 'Set up your Circle of Trust', id: 'Atur Lingkar Kepercayaanmu' } },
  },
  {
    id: 'mindfulness-beginners',
    topic: 'mindfulness',
    title: { en: 'Mindfulness for beginners: two minutes is enough', id: 'Mindfulness untuk pemula: dua menit sudah cukup' },
    summary: {
      en: 'No incense, no hour-long sessions. A practical introduction to paying attention on purpose.',
      id: 'Tanpa dupa, tanpa sesi berjam-jam. Pengantar praktis untuk memperhatikan dengan sengaja.',
    },
    minutes: 4,
    pose: 'front',
    sections: [
      {
        heading: { en: 'What it is (and is not)', id: 'Apa itu (dan bukan apa)' },
        body: {
          en: 'Mindfulness is noticing what is happening right now, inside and around you, without judging it. It is not emptying your mind. Wandering thoughts are normal; noticing them and coming back is the practice.',
          id: 'Mindfulness adalah menyadari apa yang terjadi saat ini, di dalam dan di sekitarmu, tanpa menghakimi. Ini bukan mengosongkan pikiran. Pikiran yang melayang itu normal; menyadarinya lalu kembali, itulah latihannya.',
        },
      },
      {
        heading: { en: 'A two-minute practice', id: 'Latihan dua menit' },
        points: [
          { en: 'Sit comfortably and let your eyes rest.', id: 'Duduk nyaman dan istirahatkan matamu.' },
          { en: 'Feel three slow breaths moving in and out.', id: 'Rasakan tiga napas pelan yang masuk dan keluar.' },
          { en: 'Notice sounds around you, near and far.', id: 'Perhatikan suara di sekitarmu, yang dekat dan yang jauh.' },
          { en: 'Notice where your body touches the chair or floor.', id: 'Rasakan bagian tubuh yang menyentuh kursi atau lantai.' },
          { en: 'Take one more breath, then return to your day.', id: 'Ambil satu napas lagi, lalu kembali ke harimu.' },
        ],
      },
    ],
    practice: { to: '/app/user/toolkit', label: { en: 'Breathe with Lumify', id: 'Bernapas bersama Lumify' } },
  },
  {
    id: 'when-to-see-professional',
    topic: 'basics',
    title: { en: 'When is it time to see a professional?', id: 'Kapan waktunya menemui tenaga profesional?' },
    summary: {
      en: 'Counsellors, psychologists and psychiatrists: what each does, and signs that self-help is not enough.',
      id: 'Konselor, psikolog, dan psikiater: apa peran masing-masing, dan tanda bahwa self-help saja tidak cukup.',
    },
    minutes: 6,
    pose: 'wave',
    sections: [
      {
        heading: { en: 'Signs it is time', id: 'Tanda sudah waktunya' },
        points: [
          { en: 'Low mood or worry most days for more than two weeks', id: 'Mood rendah atau cemas hampir setiap hari selama lebih dari dua minggu' },
          { en: 'Struggling to study, work, eat or sleep', id: 'Kesulitan belajar, bekerja, makan, atau tidur' },
          { en: 'Using alcohol, substances or self-harm to cope', id: 'Memakai alkohol, zat, atau menyakiti diri untuk bertahan' },
          { en: 'Thoughts that life is not worth living. If so, reach out today.', id: 'Pikiran bahwa hidup tidak layak dijalani. Jika ya, hubungi bantuan hari ini.' },
        ],
      },
      {
        heading: { en: 'Who does what', id: 'Siapa melakukan apa' },
        points: [
          { en: 'Counsellor: a listening partner for everyday struggles; often free at campuses.', id: 'Konselor: teman bicara untuk masalah sehari-hari; sering gratis di kampus.' },
          { en: 'Psychologist: assessment and talking therapies such as CBT.', id: 'Psikolog: asesmen dan terapi bicara seperti CBT.' },
          { en: 'Psychiatrist: a medical doctor who can diagnose and prescribe medication.', id: 'Psikiater: dokter yang bisa mendiagnosis dan meresepkan obat.' },
        ],
      },
      {
        heading: { en: 'Getting started in Indonesia', id: 'Memulai di Indonesia' },
        body: {
          en: 'Your campus counselling unit and the local Puskesmas are good first stops; many Puskesmas provide psychology services and BPJS can cover referrals. In an emergency call 112, or SEJIWA on 119 ext. 8.',
          id: 'Unit konseling kampus dan Puskesmas terdekat adalah langkah awal yang baik; banyak Puskesmas menyediakan layanan psikologi dan BPJS dapat menanggung rujukan. Dalam keadaan darurat hubungi 112, atau SEJIWA di 119 ext. 8.',
        },
      },
    ],
    practice: { to: '/app/user/support', label: { en: 'Open Professional Support', id: 'Buka Bantuan Profesional' } },
  },
  {
    id: 'self-compassion',
    topic: 'mindfulness',
    title: { en: 'Self-compassion: talking to yourself like a friend', id: 'Self-compassion: berbicara pada diri sendiri seperti ke sahabat' },
    summary: {
      en: 'Being harsh with yourself rarely helps you do better. How kindness towards yourself builds resilience.',
      id: 'Bersikap keras pada diri sendiri jarang membuatmu lebih baik. Bagaimana kebaikan pada diri sendiri membangun ketahanan.',
    },
    minutes: 4,
    pose: 'excited',
    sections: [
      {
        heading: { en: 'The inner critic', id: 'Kritikus di dalam diri' },
        body: {
          en: 'Many high achievers carry a loud inner critic. It feels motivating, but over time it feeds anxiety and makes mistakes feel dangerous.',
          id: 'Banyak orang berprestasi membawa kritikus batin yang keras. Rasanya memotivasi, tapi lama-lama justru memupuk kecemasan dan membuat kesalahan terasa menakutkan.',
        },
      },
      {
        heading: { en: 'A three-step reset', id: 'Tiga langkah untuk menenangkan diri' },
        points: [
          { en: 'Mindfulness: “This is a hard moment.”', id: 'Kesadaran: “Ini momen yang berat.”' },
          { en: 'Common humanity: “Other people feel this too.”', id: 'Kemanusiaan bersama: “Orang lain juga merasakan ini.”' },
          { en: 'Kindness: “What do I need right now?”', id: 'Kebaikan: “Apa yang kubutuhkan sekarang?”' },
        ],
      },
    ],
    practice: { to: '/app/user/journal?write=1', label: { en: 'Write a kind note to yourself', id: 'Tulis catatan baik untuk dirimu' } },
  },
]
