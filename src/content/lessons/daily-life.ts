import { choice, translation, typing, word, type LessonContent } from '../schema.js';

const wakeUp = word('wake-up', '일어나다', 'bangun tidur');
const station = word('station', '역', 'stasiun');
const portion = word('portion', '인분', 'porsi (untuk orang)');
const won = word('won', '원', 'won (mata uang Korea)');
const beside = word('beside', '옆', 'sebelah');
const afternoon = word('afternoon', '오후', 'setelah tengah hari (PM)');

export const dailyLifeLessons: LessonContent[] = [
  {
    id: 'day-8', moduleId: 'daily-life', order: 8, version: 1, title: 'Bercerita tentang rutinitas pagi',
    explanation: 'Di kamus, kata kerja Korea berakhir dengan 다. Saat bercerita dengan sopan, bentuknya berubah. 일어나다 menjadi 일어나요, 씻다 menjadi 씻어요, dan 먹다 menjadi 먹어요.\n아침에 일어나요. 씻어요. 밥을 먹어요. Artinya “Saya bangun pada pagi hari. Saya membersihkan diri. Saya makan nasi.” 에 setelah 아침 menunjukkan kapan kegiatan itu terjadi.',
    vocabulary: [wakeUp, word('morning', '아침', 'pagi'), word('wash', '씻다', 'mencuci atau membersihkan diri'), word('eat', '먹다', 'makan')],
    questions: [
      choice('d8-1', 'Baca urutannya. 일어나요. 씻어요. 밥을 먹어요. Apa yang dilakukan sesudah bangun?', ['Makan nasi', 'Membersihkan diri', 'Pergi bekerja'], 1, '씻어요 muncul setelah 일어나요. Orang itu membersihkan diri setelah bangun.'),
      translation('d8-2', 'Pilih kalimat “Saya makan nasi.”', ['아침에 일어나요.', '물 주세요.', '밥을 먹어요.'], 2, '밥 adalah nasi. Bentuk sopan dari 먹다 adalah 먹어요.'),
      choice('d8-3', 'Dalam 아침에 일어나요, bagian mana yang menunjukkan waktu?', ['아침에', '일어나요', '요'], 0, '아침에 berarti pada pagi hari. 일어나요 menyatakan kegiatannya.'),
      typing('d8-4', 'Ubah 일어나다 menjadi bentuk sopan yang berakhir dengan 요.', ['일어나요', '일어나요.'], '일어나요 berarti “saya bangun” saat kamu menceritakan rutinitasmu.'),
    ],
    summary: 'Kamu bisa menceritakan tiga kegiatan pagi. Coba ucapkan urutan pagimu sendiri memakai 일어나요, 씻어요, dan 먹어요.',
  },
  {
    id: 'day-9', moduleId: 'daily-life', order: 9, version: 1, title: 'Menyebut tujuan perjalanan',
    explanation: '어디에 가요? berarti “Mau pergi ke mana?” Jawab dengan tempat + 에 가요. 시장에 가요 berarti “Saya pergi ke pasar.” Untuk tempat berlangsungnya kegiatan, gunakan 에서. 시장에서 밥을 먹어요 berarti “Saya makan di pasar.”',
    vocabulary: [station, word('market', '시장', 'pasar'), word('company', '회사', 'perusahaan atau kantor'), word('go', '가다', 'pergi'), word('where', '어디', 'di mana atau ke mana')],
    questions: [
      choice('d9-1', 'Teman bertanya 어디에 가요? Kamu menuju stasiun. Apa jawabanmu?', ['시장에서 먹어요.', '역에 가요.', '집에 가요.'], 1, '역 adalah stasiun. 역에 가요 menyebut tujuan perjalananmu.'),
      translation('d9-2', 'Apa arti 시장에서 밥을 먹어요?', ['Saya pergi ke pasar.', 'Saya makan nasi di rumah.', 'Saya makan nasi di pasar.'], 2, '시장 diberi 에서 karena pasar adalah tempat kegiatan makan.'),
      choice('d9-3', 'Isi bagian kosong. “Saya pergi ke kantor.” 회사___ 가요.', ['에', '에서', '를'], 0, 'Tujuan dari 가요 ditandai dengan 에. Bentuk lengkapnya 회사에 가요.'),
      typing('d9-4', 'Lengkapi dengan satu kata. “Saya pergi ke pasar.” ___에 가요.', ['시장'], '시장에 가요. 시장 berarti pasar.'),
    ],
    summary: 'Kamu bisa bertanya ke mana seseorang pergi dan membedakan tujuan (역에 가요) dari tempat berkegiatan (집에서 먹어요).',
  },
  {
    id: 'day-10', moduleId: 'daily-life', order: 10, version: 1, title: 'Memesan makanan di kedai',
    explanation: 'Saat memesan, sebutkan makanan, jumlah, lalu 주세요. 김밥 한 줄 주세요 berarti “Tolong beri satu gulung kimbap.” 줄 dipakai untuk gulungan kimbap. Untuk jumlah porsi, gunakan 인분. 비빔밥 이 인분 주세요 berarti “Tolong beri dua porsi bibimbap.” Di sini 인분 memakai angka Sino-Korea, seperti 이 untuk dua.',
    vocabulary: [word('gimbap', '김밥', 'kimbap'), word('bibimbap', '비빔밥', 'bibimbap (nasi campur Korea)'), word('roll-counter', '줄', 'satuan gulungan kimbap'), portion],
    questions: [
      translation('d10-1', 'Bagaimana memesan satu gulung kimbap?', ['김밥 한 줄 주세요.', '김밥 두 줄 주세요.', '비빔밥 이 인분 주세요.'], 0, '한 줄 adalah satu gulung. Letakkan 주세요 di akhir permintaan.'),
      choice('d10-2', 'Pesanan tertulis 비빔밥 이 인분. Berapa porsi bibimbap yang dipesan?', ['Satu', 'Tiga', 'Dua'], 2, '이 adalah dua dalam sistem Sino-Korea. 이 인분 berarti dua porsi.'),
      choice('d10-3', 'Kamu ingin dua gulung kimbap. Lengkapi 김밥 ___ 줄 주세요.', ['둘', '두', '이'], 1, 'Untuk menghitung gulungan, 둘 berubah menjadi 두 sebelum 줄.'),
      typing('d10-4', 'Isi satuan yang hilang untuk dua porsi. 비빔밥 이 ___ 주세요.', ['인분'], '인분 menyatakan jumlah porsi. 이 인분 berarti porsi untuk dua orang.'),
    ],
    summary: 'Kamu bisa memesan 김밥 dua gulung dengan 두 줄 dan 비빔밥 dua porsi dengan 이 인분.',
  },
  {
    id: 'day-11', moduleId: 'daily-life', order: 11, version: 1, title: 'Membaca harga di pasar',
    explanation: 'Tunjuk barang dan tanyakan 이거 얼마예요? (“Ini berapa harganya?”). Harga memakai angka Sino-Korea diikuti 원. 백 원 adalah 100 won, 천 원 adalah 1.000 won, dan 이천 원 adalah 2.000 won.\n사과 한 개에 천 원이에요 berarti “Satu apel harganya 1.000 won.” 한 개에 memberi tahu harga per buah.',
    vocabulary: [word('apple', '사과', 'apel'), word('how-much', '얼마', 'berapa (harga atau jumlah)'), word('hundred', '백', 'seratus'), word('thousand', '천', 'seribu'), won],
    questions: [
      choice('d11-1', 'Kamu memegang apel dan ingin tahu harganya. Apa yang kamu tanyakan?', ['어디에 가요?', '이거 얼마예요?', '아침에 일어나요?'], 1, '이거 berarti ini. 얼마예요? menanyakan harganya.'),
      translation('d11-2', 'Pada label tertulis 이천 원. Berapa harganya?', ['200 won', '1.000 won', '2.000 won'], 2, '이 dikalikan 천 menghasilkan 2.000. 원 adalah mata uangnya.'),
      choice('d11-3', 'Penjual mengatakan 사과 한 개에 천 원이에요. Apa yang bisa kamu beli dengan 2.000 won?', ['Dua apel', 'Satu apel', 'Tiga apel'], 0, '한 개에 천 원 berarti 1.000 won per buah. Dua apel harganya 2.000 won.'),
      typing('d11-4', 'Tulis “seribu” dalam Hangul untuk melengkapi harga 1.000 won. ___ 원.', ['천'], '천 원 dibaca cheon won dan berarti 1.000 won.'),
    ],
    summary: 'Kamu bisa membaca harga dalam won, menanyakan harga barang, dan mengenali harga per buah.',
  },
  {
    id: 'day-12', moduleId: 'daily-life', order: 12, version: 1, title: 'Mencari jalan dan mengenali arah',
    explanation: '역이 어디예요? berarti “Stasiun di mana?” Jawaban bisa berupa petunjuk jalan. 똑바로 가세요 berarti “Jalan lurus.” 왼쪽으로 가세요 berarti “Pergilah ke kiri.” Untuk posisi, sebutkan patokan lebih dulu. 은행 옆에 있어요 berarti “Ada di sebelah bank.”',
    vocabulary: [word('left-side', '왼쪽', 'sebelah kiri'), word('right-side', '오른쪽', 'sebelah kanan'), word('straight', '똑바로', 'lurus'), word('bank', '은행', 'bank'), beside],
    questions: [
      choice('d12-1', 'Petunjuk pertama berbunyi 똑바로 가세요. Ke mana kamu harus berjalan?', ['Ke kiri', 'Ke kanan', 'Lurus'], 2, '똑바로 berarti lurus.'),
      translation('d12-2', 'Pilih petunjuk “Pergilah ke kanan.”', ['오른쪽으로 가세요.', '왼쪽으로 가세요.', '똑바로 가세요.'], 0, '오른쪽 berarti sebelah kanan. 으로 menunjukkan arah gerakan.'),
      choice('d12-3', 'Kamu bertanya 역이 어디예요? dan dijawab 은행 옆에 있어요. Di mana stasiunnya?', ['Di dalam pasar', 'Di sebelah bank', 'Di sebelah sekolah'], 1, '은행 adalah patokannya. 옆에 berarti di sebelahnya.'),
      typing('d12-4', 'Lengkapi petunjuk “Pergilah ke kiri.” ___으로 가세요.', ['왼쪽'], '왼쪽으로 가세요 mengarahkan orang ke kiri.'),
    ],
    summary: 'Kamu bisa menanyakan lokasi, mengikuti petunjuk kiri atau kanan, dan memakai bangunan sebagai patokan.',
  },
  {
    id: 'day-13', moduleId: 'daily-life', order: 13, version: 1, title: 'Menentukan waktu bertemu',
    explanation: '몇 시에 만나요? berarti “Kita bertemu pukul berapa?” Untuk menyebut waktu, pakai angka Korea asli sebelum 시. 반 setelah jam berarti lewat setengah jam. 내일 오후 두 시 반에 만나요 berarti “Besok kita bertemu pukul 14.30.” 오전 menunjukkan waktu sebelum tengah hari dan 오후 sesudahnya.',
    vocabulary: [word('today', '오늘', 'hari ini'), word('tomorrow', '내일', 'besok'), word('am', '오전', 'sebelum tengah hari (AM)'), afternoon, word('half', '반', 'setengah'), word('meet', '만나다', 'bertemu')],
    questions: [
      choice('d13-1', 'Pesan teman berbunyi 내일 오후 두 시 반에 만나요. Kapan kalian bertemu?', ['Besok pukul 14.30', 'Hari ini pukul 14.30', 'Besok pukul 02.30'], 0, '내일 berarti besok. 오후 두 시 반 berarti pukul 14.30.'),
      translation('d13-2', 'Bagaimana menanyakan pukul berapa kalian bertemu?', ['이거 얼마예요?', '몇 시에 만나요?', '역이 어디예요?'], 1, '몇 시 menanyakan jam. 에 menandai waktu pertemuan.'),
      choice('d13-3', 'Teman mengubah waktu dari 오후 세 시 menjadi 오후 세 시 반. Berapa menit lebih lambat?', ['10 menit', '15 menit', '30 menit'], 2, '반 setelah 시 menambah setengah jam. Waktu berubah dari 15.00 menjadi 15.30.'),
      typing('d13-4', 'Lengkapi pesan untuk bertemu besok. “___ 오후 두 시에 만나요.” Tulis kata untuk besok.', ['내일'], '내일 오후 두 시에 만나요 berarti besok kita bertemu pukul 14.00.'),
    ],
    summary: 'Kamu bisa menyepakati hari dan jam pertemuan serta membaca perbedaan antara 오전 dan 오후.',
  },
  {
    id: 'day-14', moduleId: 'daily-life', order: 14, version: 1, title: 'Ulasan · Janjian di pasar',
    explanation: 'Kamu akan menemui teman di pasar, membeli makanan, lalu membayar. Ikuti percakapan dari pesan pertama sampai di kedai. Gunakan petunjuk waktu, tempat, jumlah, dan harga untuk menjawab 10 soal.',
    vocabulary: [wakeUp, station, portion, won, beside, afternoon],
    questions: [
      choice('d14-1', 'Pesan pertama berbunyi 내일 오후 세 시에 만나요. Kapan janji kalian?', ['Besok pukul 03.00', 'Besok pukul 15.00', 'Hari ini pukul 15.00'], 1, '내일 menunjukkan besok dan 오후 세 시 berarti pukul 15.00.'),
      typing('d14-2', 'Paginya kamu menulis 아침에 ___. Lengkapi dengan bentuk sopan 일어나다 (bangun).', ['일어나요', '일어나요.'], '아침에 일어나요 berarti saya bangun pada pagi hari.'),
      choice('d14-3', 'Teman bertanya 어디에 가요? Kamu sedang menuju pasar. Pilih balasanmu.', ['집에 가요.', '회사에 가요.', '시장에 가요.'], 2, '시장에 가요 menyebut pasar sebagai tujuan.'),
      translation('d14-4', 'Teman mengirim 시장은 역 옆에 있어요. Di mana pasarnya?', ['Di sebelah stasiun', 'Di sebelah bank', 'Di dalam kantor'], 0, '역 옆에 menunjukkan posisi di sebelah stasiun.'),
      choice('d14-5', 'Dari stasiun kamu mendapat petunjuk 똑바로 가세요. Pilih tindakanmu.', ['Pergi ke kiri', 'Berjalan lurus', 'Pergi ke kanan'], 1, '똑바로 가세요 berarti jalan lurus.'),
      choice('d14-6', 'Kamu sampai di kedai. Bagaimana meminta dua gulung kimbap?', ['김밥 한 줄 주세요.', '비빔밥 이 인분 주세요.', '김밥 두 줄 주세요.'], 2, '두 줄 adalah dua gulung. Makanan yang kamu pesan adalah 김밥.'),
      typing('d14-7', 'Temanmu memesan bibimbap untuk dua orang. Isi satuannya. 비빔밥 이 ___ 주세요.', ['인분'], '이 인분 berarti dua porsi.'),
      translation('d14-8', 'Di kios buah kamu bertanya 이거 얼마예요? Apa yang ingin kamu ketahui?', ['Harga barang ini', 'Arah ke pasar', 'Waktu bertemu'], 0, '얼마예요? dipakai untuk bertanya harga.'),
      choice('d14-9', 'Tulisan di kios berbunyi 사과 한 개에 이천 원. Berapa harga satu apel?', ['200 won', '2.000 won', '1.000 won'], 1, '한 개에 berarti per buah. 이천 원 adalah 2.000 won.'),
      choice('d14-10', 'Sore itu kamu bercerita bahwa kamu makan di pasar. Lengkapi 시장___ 밥을 먹어요.', ['을', '에', '에서'], 2, '에서 menandai tempat kegiatan makan. 시장에서 밥을 먹어요 berarti saya makan di pasar.'),
    ],
    summary: 'Kamu sudah memakai bahasa Korea untuk bertemu teman, mencari jalan, memesan makanan, dan membayar. Berikutnya kamu akan membaca jadwal dan berbicara dengan rekan kerja.',
  },
];
