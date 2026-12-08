import { choice as c, translation as tr, typing as t, word as w, type LessonContent } from '../schema.js';

export const beginnerLessons: LessonContent[] = [
  {
    id: 'day-1', moduleId: 'beginner', order: 1, version: 1, title: 'Dasar Hangul',
    explanation: 'Hangul adalah alfabet Korea. Huruf disusun menjadi blok suku kata: ㄴ + ㅏ = 나 (na).\nㅏ berbunyi a; ㅓ ditulis eo, bunyinya seperti o dengan mulut lebih terbuka dan bibir tidak dibulatkan. ㅗ (o) memakai bibir membulat; ㅜ berbunyi u. ㄱ mendekati k/g, ㄴ = n, dan ㅁ = m. Bunyi ㄱ berubah menurut posisinya.\nContoh: 나 = saya (bentuk santai), 무 = lobak. Romanisasi hanya petunjuk, bukan pengganti Hangul.',
    vocabulary: [w('hangul-a', 'ㅏ', 'vokal a', 'a'), w('hangul-eo', 'ㅓ', 'vokal eo (o terbuka)', 'eo'), w('hangul-o', 'ㅗ', 'vokal o (bibir membulat)', 'o'), w('hangul-u', 'ㅜ', 'vokal u', 'u'), w('hangul-na', '나', 'saya (santai)', 'na'), w('hangul-mu', '무', 'lobak', 'mu')],
    questions: [
      c('d1-1', 'Huruf mana yang berbunyi a?', ['ㅓ', 'ㅏ', 'ㅗ', 'ㅜ'], 1, 'ㅏ berbunyi a, seperti a pada kata “apa”.'),
      c('d1-2', 'Bagaimana membaca ㄴ?', ['m', 'n', 's', 'r'], 1, 'ㄴ berbunyi n. ㄴ + ㅏ membentuk 나 (na).'),
      c('d1-3', 'Blok mana yang dibaca mu?', ['나', '가', '무', '너'], 2, 'ㅁ + ㅜ membentuk 무 (mu), artinya lobak.'),
      c('d1-4', 'Pilih vokal o dengan bibir membulat.', ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'], 2, 'ㅗ dibaca o. Jangan tertukar dengan ㅓ (eo), yang lebih terbuka.'),
    ], summary: 'Kamu sudah mengenal ㅏ, ㅓ, ㅗ, ㅜ, ㄱ, ㄴ, dan ㅁ serta cara menyusun blok Hangul. Besok kita memakai sapaan sederhana.',
  },
  {
    id: 'day-2', moduleId: 'beginner', order: 2, version: 1, title: 'Sapaan sehari-hari',
    explanation: 'Gunakan 안녕하세요 untuk menyapa dengan sopan. Saat berpisah, perhatikan siapa yang pergi: 안녕히 가세요 diucapkan kepada orang yang pergi; 안녕히 계세요 kepada orang yang tetap tinggal. 감사합니다 adalah ucapan terima kasih yang sopan.',
    vocabulary: [w('hello', '안녕하세요', 'halo', 'annyeonghaseyo'), w('thanks', '감사합니다', 'terima kasih', 'gamsahamnida'), w('goodbye-go', '안녕히 가세요', 'selamat jalan (kepada yang pergi)', 'annyeonghi gaseyo'), w('goodbye-stay', '안녕히 계세요', 'selamat tinggal (kepada yang tinggal)', 'annyeonghi gyeseyo')],
    questions: [
      tr('d2-1', 'Bagaimana mengucapkan “Terima kasih” dengan sopan?', ['안녕하세요', '감사합니다', '안녕히 가세요', '안녕히 계세요'], 1, '감사합니다 berarti terima kasih.'),
      c('d2-2', 'Temanmu pergi, kamu tetap di rumah. Apa yang kamu ucapkan?', ['안녕히 계세요', '감사합니다', '안녕히 가세요', '저는 학생입니다'], 2, 'Ucapkan 안녕히 가세요 kepada orang yang pergi.'),
      c('d2-3', 'Apa arti 안녕하세요?', ['Selamat jalan', 'Maaf', 'Terima kasih', 'Halo'], 3, '안녕하세요 adalah sapaan sopan yang umum dipakai.'),
      t('d2-4', 'Ketik sapaan sopan “Halo” dalam Hangul.\nPetunjuk: 안녕하세요', ['안녕하세요', '안녕하세요.', '안녕하세요!'], 'Ejaan yang tepat adalah 안녕하세요. Artinya halo.'),
    ], summary: 'Kamu bisa menyapa, berterima kasih, dan membedakan salam perpisahan berdasarkan siapa yang pergi.',
  },
  {
    id: 'day-3', moduleId: 'beginner', order: 3, version: 1, title: 'Memperkenalkan diri',
    explanation: 'Pola 저는 …입니다 berarti “Saya …”. 저는 학생입니다 = Saya seorang pelajar. Untuk nama: 제 이름은 …입니다 = Nama saya ….\n입니다 adalah bentuk sopan formal yang melekat pada kata benda. Contoh: 제 이름은 리나입니다 = Nama saya Rina. Dalam ejaan Korea, Rina dapat ditulis 리나.',
    vocabulary: [w('i-polite', '저', 'saya (rendah hati)', 'jeo'), w('name', '이름', 'nama', 'ireum'), w('student', '학생', 'pelajar', 'haksaeng'), w('indonesia', '인도네시아', 'Indonesia', 'indonesia'), w('worker', '근로자', 'pekerja', 'geulloja')],
    questions: [
      c('d3-1', 'Apa arti 저는 학생입니다?', ['Saya seorang pelajar.', 'Nama saya Rina.', 'Saya minum air.', 'Selamat jalan.'], 0, '저는 berarti “saya” sebagai topik, 학생 berarti pelajar, dan 입니다 adalah akhiran sopan formal.'),
      tr('d3-2', 'Pilih kalimat “Nama saya Rina.”', ['저는 학생입니다.', '제 이름은 리나입니다.', '안녕히 가세요.', '물을 마셔요.'], 1, '제 이름은 리나입니다 berarti Nama saya Rina.'),
      c('d3-3', 'Kata Korea untuk “pekerja” adalah …', ['이름', '학생', '근로자', '물'], 2, '근로자 berarti pekerja, kata yang berguna dalam konteks pekerjaan.'),
      t('d3-4', 'Ketik “Saya seorang pelajar.”\nPetunjuk: 저는 학생입니다', ['저는 학생입니다', '저는 학생입니다.'], '저는 학생입니다. = Saya seorang pelajar.'),
    ], summary: 'Kamu sudah bisa memperkenalkan nama dan pekerjaan dengan pola sopan 저는 …입니다 dan 제 이름은 …입니다.',
  },
  {
    id: 'day-4', moduleId: 'beginner', order: 4, version: 1, title: 'Dua sistem angka Korea',
    explanation: 'Korea memiliki dua sistem angka. Sino-Korea: 일, 이, 삼 (1, 2, 3), digunakan antara lain untuk menit, tanggal, dan harga. Korea asli: 하나, 둘, 셋 (1, 2, 3), digunakan antara lain untuk jam dan menghitung benda.\nSebelum kata satuan, 하나/둘/셋 menjadi 한/두/세: 한 시 = pukul satu, 두 개 = dua buah. Jangan mencampur fungsi kedua sistem.',
    vocabulary: [w('sino-1', '일', 'satu (Sino-Korea)', 'il'), w('sino-2', '이', 'dua (Sino-Korea)', 'i'), w('sino-3', '삼', 'tiga (Sino-Korea)', 'sam'), w('native-1', '하나', 'satu (Korea asli)', 'hana'), w('native-2', '둘', 'dua (Korea asli)', 'dul'), w('native-3', '셋', 'tiga (Korea asli)', 'set')],
    questions: [
      c('d4-1', 'Angka 3 dalam sistem Sino-Korea adalah …', ['셋', '둘', '삼', '이'], 2, '삼 adalah 3 dalam Sino-Korea. 셋 adalah 3 dalam Korea asli.'),
      c('d4-2', 'Pilih angka 2 dalam sistem Korea asli.', ['일', '둘', '이', '삼'], 1, '둘 berarti dua dalam sistem Korea asli.'),
      c('d4-3', 'Untuk menyebut menit, sistem mana yang digunakan?', ['Sino-Korea', 'Korea asli', 'Keduanya selalu bebas dipakai'], 0, 'Menit memakai Sino-Korea: 삼 분 = tiga menit. Jam memakai Korea asli: 세 시 = pukul tiga.'),
      tr('d4-4', 'Bagaimana menyebut “pukul satu”?', ['일 시', '하나 분', '한 시', '삼 분'], 2, '하나 menjadi 한 sebelum 시. 한 시 = pukul satu.'),
    ], summary: 'Kamu mengenal 일/이/삼 dan 하나/둘/셋. Ingat: Sino-Korea untuk menit; Korea asli untuk jam.',
  },
  {
    id: 'day-5', moduleId: 'beginner', order: 5, version: 1, title: 'Benda dan tempat sehari-hari',
    explanation: 'Mulai hari ini, coba baca Hangul sebelum melihat bantuan romanisasi. 물 = air, 밥 = nasi atau makanan, 집 = rumah. Pola … 주세요 berarti “Tolong beri …”. 물 주세요 = Tolong beri air. 밥 주세요 = Tolong beri nasi.',
    vocabulary: [w('water', '물', 'air', 'mul'), w('rice', '밥', 'nasi; makanan', 'bap'), w('home', '집', 'rumah', 'jip'), w('school', '학교', 'sekolah', 'hakgyo'), w('book', '책', 'buku', 'chaek'), w('restroom', '화장실', 'toilet', 'hwajangsil')],
    questions: [
      c('d5-1', 'Apa arti 물?', ['Makanan', 'Air', 'Rumah', 'Sekolah'], 1, '물 berarti air. 물 주세요 = Tolong beri air.'),
      tr('d5-2', 'Pilih kata “rumah” dalam bahasa Korea.', ['책', '학교', '집', '밥'], 2, '집 berarti rumah.'),
      c('d5-3', 'Apa arti 화장실?', ['Buku', 'Pabrik', 'Sekolah', 'Toilet'], 3, '화장실 berarti toilet atau kamar kecil.'),
      t('d5-4', 'Ketik “Tolong beri air.” dalam bahasa Korea.', ['물 주세요', '물 주세요.'], '물 주세요. = Tolong beri air. 주세요 dipakai untuk meminta sesuatu dengan sopan.'),
    ], summary: 'Kamu mengenal enam kata sehari-hari dan bisa meminta air dengan sopan: 물 주세요.',
  },
  {
    id: 'day-6', moduleId: 'beginner', order: 6, version: 1, title: 'Bahasa Korea di tempat kerja',
    explanation: 'Pahami kata dasar di tempat kerja: 공장 = pabrik, 작업 = pekerjaan atau kegiatan kerja, 안전 = keselamatan. 안전모 berarti helm keselamatan.\n안전모를 쓰세요 = Pakailah helm keselamatan. 쉬는 시간입니다 = Ini waktu istirahat. Latihan bahasa ini membantu memahami istilah; ikuti instruksi keselamatan resmi di tempat kerja.',
    vocabulary: [w('factory', '공장', 'pabrik', 'gongjang'), w('work-task', '작업', 'pekerjaan; kegiatan kerja', 'jageop'), w('safety', '안전', 'keselamatan', 'anjeon'), w('helmet', '안전모', 'helm keselamatan', 'anjeonmo'), w('time', '시간', 'waktu; jam (durasi)', 'sigan'), w('machine', '기계', 'mesin', 'gigye')],
    questions: [
      c('d6-1', 'Apa arti 안전?', ['Kecepatan', 'Keselamatan', 'Harga', 'Makanan'], 1, '안전 berarti keselamatan, kata penting di tempat kerja.'),
      tr('d6-2', 'Pilih kata Korea untuk “pabrik”.', ['학교', '집', '공장', '화장실'], 2, '공장 berarti pabrik.'),
      c('d6-3', '안전모를 쓰세요. Apa yang diminta?', ['Minum air.', 'Pakai helm keselamatan.', 'Buka buku.', 'Pulang ke rumah.'], 1, '안전모 = helm keselamatan; 쓰세요 = pakailah (untuk sesuatu di kepala).'),
      t('d6-4', 'Ketik kata Korea untuk “mesin”.', ['기계'], '기계 berarti mesin.'),
    ], summary: 'Kamu mengenal istilah pabrik, pekerjaan, mesin, waktu, dan keselamatan, serta kalimat 안전모를 쓰세요.',
  },
  {
    id: 'day-7', moduleId: 'beginner', order: 7, version: 2, title: 'Ulasan dan tes kecil',
    explanation: 'Saatnya mengulang! Kerjakan 10 soal dari enam pelajaran sebelumnya. Tidak ada batas waktu. Kesalahan membantumu menemukan materi yang perlu diulang.\nIngat: sapaan sopan, perkenalan, dua sistem angka, benda sehari-hari, dan istilah kerja.',
    vocabulary: [w('hello', '안녕하세요', 'halo', 'annyeonghaseyo'), w('thanks', '감사합니다', 'terima kasih', 'gamsahamnida'), w('water', '물', 'air', 'mul'), w('student', '학생', 'pelajar', 'haksaeng'), w('helmet', '안전모', 'helm keselamatan', 'anjeonmo'), w('factory', '공장', 'pabrik', 'gongjang')],
    questions: [
      c('d7-1', 'Huruf mana yang berbunyi u?', ['ㅓ', 'ㅏ', 'ㅗ', 'ㅜ'], 3, 'ㅜ berbunyi u.'),
      tr('d7-2', 'Pilih ucapan “Terima kasih”.', ['안녕하세요', '감사합니다', '안녕히 계세요', '물 주세요'], 1, '감사합니다 berarti terima kasih.'),
      c('d7-3', 'Kamu pergi, teman tetap tinggal. Ucapan yang tepat?', ['안녕히 계세요', '안녕히 가세요', '저는 학생입니다', '한 시'], 0, '안녕히 계세요 diucapkan kepada orang yang tetap tinggal.'),
      c('d7-4', 'Apa arti 제 이름은 리나입니다?', ['Saya pekerja.', 'Saya di rumah.', 'Nama saya Rina.', 'Ini buku.'], 2, '제 이름은 …입니다 adalah pola untuk menyebut nama.'),
      c('d7-5', 'Pilih angka 2 dalam Sino-Korea.', ['하나', '둘', '셋', '이'], 3, '이 adalah 2 dalam Sino-Korea; 둘 adalah 2 dalam Korea asli.'),
      c('d7-6', 'Apa arti 두 개?', ['Dua buah', 'Tiga menit', 'Pukul satu', 'Satu rumah'], 0, '둘 berubah menjadi 두 sebelum satuan 개.'),
      t('d7-7', 'Ketik kata Korea untuk “air”.', ['물'], '물 berarti air.'),
      tr('d7-8', 'Pilih kata Korea untuk “buku”.', ['밥', '책', '집', '시간'], 1, '책 berarti buku.'),
      c('d7-9', 'Apa arti 공장?', ['Sekolah', 'Rumah', 'Pabrik', 'Toilet'], 2, '공장 berarti pabrik.'),
      c('d7-10', '안전모를 쓰세요 berarti …', ['Pakailah helm keselamatan.', 'Bacalah buku.', 'Minumlah air.', 'Istirahatlah.'], 0, '안전모를 쓰세요. = Pakailah helm keselamatan.'),
    ], summary: 'Ulasan dasar selesai! Pada pelajaran berikutnya kamu akan memakai bahasa Korea untuk menceritakan rutinitas pagimu.',
  },
];
