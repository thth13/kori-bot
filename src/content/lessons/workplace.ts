import { choice, translation, typing, word, type LessonContent } from '../schema.js';

const shift = word('work-shift', '근무', 'dinas atau tugas kerja');
const shelf = word('shelf', '선반', 'rak');
const slowly = word('slowly', '천천히', 'pelan-pelan');
const first = word('first', '먼저', 'terlebih dahulu');
const tidyUp = word('tidy-up', '정리하다', 'merapikan');
const tape = word('tape', '테이프', 'selotip');

export const workplaceLessons: LessonContent[] = [
  {
    id: 'day-15', moduleId: 'workplace', order: 15, version: 1, title: 'Membaca jadwal kerja',
    explanation: 'Pada jadwal, 부터 menandai waktu mulai dan 까지 menandai waktu akhir. 근무 시간은 오전 아홉 시부터 오후 세 시까지예요 berarti “Jam kerja dari pukul sembilan pagi sampai pukul tiga sore.”\n출근해요 berarti berangkat atau masuk kerja. Pasangannya, 퇴근해요, berarti pulang kerja.',
    vocabulary: [shift, word('go-to-work', '출근하다', 'berangkat atau masuk kerja'), word('leave-work', '퇴근하다', 'pulang kerja'), word('nine-native', '아홉', 'sembilan (Korea asli)'), word('rest', '휴식', 'istirahat')],
    questions: [
      choice('d15-1', 'Jadwalmu berbunyi 오전 아홉 시부터 오후 세 시까지. Kapan kamu mulai bekerja?', ['09.00', '03.00', '15.00'], 0, '부터 mengikuti waktu mulai. 오전 아홉 시 adalah pukul 09.00.'),
      translation('d15-2', 'Apa arti 오후 세 시에 퇴근해요?', ['Saya istirahat pukul tiga sore.', 'Saya masuk kerja pukul tiga sore.', 'Saya pulang kerja pukul tiga sore.'], 2, '퇴근해요 menyatakan pulang setelah bekerja. 오후 세 시 adalah pukul 15.00.'),
      choice('d15-3', 'Papan jadwal berbunyi 휴식 시간은 오후 한 시부터 한 시 반까지예요. Berapa lama istirahatnya?', ['Satu jam', 'Setengah jam', 'Dua jam'], 1, 'Istirahat berlangsung dari pukul 13.00 sampai 13.30.'),
      typing('d15-4', 'Isi penanda akhir waktu. “Dari pukul satu sampai pukul tiga.” 한 시부터 세 시___.', ['까지'], '까지 langsung menempel pada waktu akhir. 한 시부터 세 시까지 berarti dari pukul satu sampai pukul tiga.'),
    ],
    summary: 'Kamu bisa membaca awal dan akhir jam kerja, mencari waktu istirahat, serta membedakan 출근해요 dan 퇴근해요.',
  },
  {
    id: 'day-16', moduleId: 'workplace', order: 16, version: 1, title: 'Menemukan barang di ruang kerja',
    explanation: 'Untuk mencari barang, tanyakan 가위가 어디에 있어요? (“Gunting ada di mana?”). Untuk menjawab, sebutkan tempatnya lalu 에 있어요. 서랍 안에 있어요 berarti “Ada di dalam laci.” 선반 위에 있어요 berarti “Ada di atas rak.” Kata posisi 안 (dalam) atau 위 (atas) mengikuti benda yang menjadi patokan.',
    vocabulary: [word('scissors', '가위', 'gunting'), word('box', '상자', 'kotak'), shelf, word('drawer', '서랍', 'laci'), word('inside', '안', 'bagian dalam'), word('on-top', '위', 'bagian atas')],
    questions: [
      choice('d16-1', 'Rekan berkata 가위는 서랍 안에 있어요. Di mana kamu mencari gunting?', ['Di atas kotak', 'Di dalam laci', 'Di sebelah rak'], 1, '서랍 adalah laci dan 안에 berarti di dalam.'),
      translation('d16-2', 'Kotaknya ada di atas rak. Pilih keterangan yang sesuai.', ['상자는 서랍 안에 있어요.', '가위는 선반 위에 있어요.', '상자는 선반 위에 있어요.'], 2, '상자 adalah kotak. 선반 위에 menunjukkan posisi di atas rak.'),
      choice('d16-3', 'Kamu ingin menanyakan lokasi gunting. Apa yang kamu katakan?', ['가위가 어디에 있어요?', '가위가 얼마예요?', '몇 시에 만나요?'], 0, '어디에 있어요? menanyakan letak sesuatu. Sebutkan 가위 untuk mencari gunting.'),
      typing('d16-4', 'Barangnya ada di dalam kotak. Tambahkan kata posisi pada 상자 ___에 있어요.', ['안'], '상자 안에 있어요 berarti ada di dalam kotak.'),
    ],
    summary: 'Kamu bisa menanyakan letak barang dan mencarinya berdasarkan dua petunjuk posisi, 안 dan 위.',
  },
  {
    id: 'day-17', moduleId: 'workplace', order: 17, version: 1, title: 'Meminta penjelasan saat belum paham',
    explanation: 'Saat rekan bicara terlalu cepat, ucapkan 천천히 말해 주세요 (“Tolong bicara pelan-pelan”). Jika ingin mendengar ucapannya lagi, katakan 다시 말해 주세요. Untuk meminta penjelasan, gunakan 설명해 주세요. Jika kamu perlu melihat contohnya, gunakan 보여 주세요 (“Tolong tunjukkan”).',
    vocabulary: [word('again', '다시', 'lagi atau sekali lagi'), slowly, word('speak', '말하다', 'berbicara'), word('explain', '설명하다', 'menjelaskan'), word('show', '보여 주다', 'menunjukkan')],
    questions: [
      choice('d17-1', 'Kamu mendengar kata-katanya, tetapi rekan berbicara terlalu cepat. Apa permintaan paling tepat?', ['보여 주세요.', '천천히 말해 주세요.', '물 주세요.'], 1, '천천히 berarti pelan-pelan. Frasa ini meminta rekan memperlambat bicaranya.'),
      translation('d17-2', 'Pilih “Tolong tunjukkan.”', ['보여 주세요.', '설명해 주세요.', '다시 말해 주세요.'], 0, '보여 주세요 meminta orang memperlihatkan sesuatu.'),
      choice('d17-3', 'Kamu menunjuk bagian jadwal yang membingungkan sambil mengatakan 설명해 주세요. Apa yang kamu minta?', ['Memindahkan jadwal', 'Berbicara lebih keras', 'Menjelaskan bagian itu'], 2, '설명하다 berarti menjelaskan. Bentuk permintaannya adalah 설명해 주세요.'),
      typing('d17-4', 'Isi kata yang berarti “sekali lagi”. ___ 말해 주세요.', ['다시'], '다시 말해 주세요 berarti tolong katakan sekali lagi.'),
    ],
    summary: 'Kamu punya empat cara meminta bantuan saat berbicara. Pilih sesuai kebutuhanmu, apakah perlu pengulangan, tempo lebih pelan, penjelasan, atau contoh.',
  },
  {
    id: 'day-18', moduleId: 'workplace', order: 18, version: 1, title: 'Mengikuti urutan pekerjaan',
    explanation: 'Perhatikan kata urutan dalam instruksi. 먼저 berarti terlebih dahulu, 그다음에 berarti sesudah itu, dan 마지막으로 berarti sebagai langkah terakhir.\n먼저 수량을 확인하세요. 그다음에 포장하세요. Artinya “Periksa jumlahnya terlebih dahulu. Sesudah itu, kemaslah.” 확인하세요 dan 포장하세요 adalah instruksi sopan.',
    vocabulary: [first, word('after-that', '그다음에', 'sesudah itu'), word('finally', '마지막으로', 'sebagai langkah terakhir'), word('quantity', '수량', 'jumlah barang'), word('check', '확인하다', 'memeriksa atau memastikan'), word('pack', '포장하다', 'mengemas')],
    questions: [
      choice('d18-1', 'Baca instruksinya. 먼저 수량을 확인하세요. 그다음에 포장하세요. Apa langkah pertama?', ['Membuka kotak', 'Mengemas barang', 'Memeriksa jumlah barang'], 2, '먼저 menandai langkah pertama, yaitu 수량을 확인하세요.'),
      translation('d18-2', 'Pilih instruksi “Sesudah itu, kemaslah.”', ['그다음에 포장하세요.', '먼저 포장하세요.', '마지막으로 확인하세요.'], 0, '그다음에 menunjukkan langkah sesudah langkah sebelumnya. 포장하세요 meminta orang mengemas.'),
      choice('d18-3', 'Catatan berakhir dengan 마지막으로 수량을 확인하세요. Kapan jumlahnya diperiksa?', ['Sebelum semua langkah', 'Pada langkah terakhir', 'Besok pagi'], 1, '마지막으로 menempatkan pemeriksaan di akhir urutan.'),
      typing('d18-4', 'Gunakan kata dari pelajaran ini untuk “terlebih dahulu”. ___ 수량을 확인하세요.', ['먼저'], '먼저 수량을 확인하세요 berarti periksa jumlahnya terlebih dahulu.'),
    ],
    summary: 'Kamu bisa membaca urutan tugas dan membedakan perintah memeriksa jumlah dari perintah mengemas.',
  },
  {
    id: 'day-19', moduleId: 'workplace', order: 19, version: 1, title: 'Melaporkan pekerjaan yang sedang dilakukan',
    explanation: 'Untuk melaporkan kegiatan yang sedang berlangsung, ganti 다 pada kata kerja dengan 고 있어요. 정리하다 menjadi 정리하고 있어요 (“Saya sedang merapikan”). Untuk kegiatan yang sudah dilakukan, kata kerja berakhiran 하다 memakai 했어요.\n지금 청소하고 있어요 berarti “Sekarang saya sedang membersihkan.” 다 청소했어요 berarti “Saya sudah selesai membersihkan semuanya.”',
    vocabulary: [tidyUp, word('clean', '청소하다', 'membersihkan'), word('now', '지금', 'sekarang'), word('all', '다', 'semua atau seluruhnya')],
    questions: [
      choice('d19-1', 'Mana laporan bahwa kamu masih mengemas barang?', ['다 포장했어요.', '지금 포장하고 있어요.', '포장해 주세요.'], 1, '포장하고 있어요 menyatakan kegiatan mengemas yang sedang berlangsung.'),
      translation('d19-2', 'Apa arti 다 청소했어요?', ['Tolong bersihkan semuanya.', 'Saya sedang membersihkan.', 'Saya sudah selesai membersihkan semuanya.'], 2, '청소했어요 melaporkan tindakan yang sudah dilakukan. 다 menegaskan semuanya sudah dibersihkan.'),
      choice('d19-3', 'Rekan bertanya 지금 뭐 하고 있어요? Kamu sedang merapikan kotak. Pilih balasanmu.', ['상자를 정리하고 있어요.', '상자가 얼마예요?', '상자를 다 정리했어요.'], 0, 'Pertanyaannya berarti “Sekarang sedang apa?” 정리하고 있어요 menjawab dengan kegiatan yang sedang berlangsung.'),
      typing('d19-4', 'Lengkapi bentuk sedang berlangsung. 정리하다 → 정리하고 ___.', ['있어요', '있어요.'], '정리하고 있어요 berarti sedang merapikan.'),
    ],
    summary: 'Kamu bisa memberi kabar tentang pekerjaan yang masih berlangsung dengan 고 있어요 dan yang sudah selesai dengan 다 …했어요.',
  },
  {
    id: 'day-20', moduleId: 'workplace', order: 20, version: 1, title: 'Meninggalkan catatan untuk rekan kerja',
    explanation: 'Saat berganti giliran, beri tahu rekan apa yang tersisa dan apa yang diperlukan. 상자 두 개가 남았어요 berarti “Tersisa dua kotak.” 테이프가 부족해요 berarti “Selotipnya kurang.” Jika ada yang perlu ditambah, tulis 봉투가 더 필요해요 (“Perlu lebih banyak kantong”).',
    vocabulary: [tape, word('bag', '봉투', 'kantong atau amplop'), word('remain', '남다', 'tersisa'), word('insufficient', '부족하다', 'kurang atau tidak mencukupi'), word('necessary', '필요하다', 'diperlukan'), word('more', '더', 'lebih banyak atau lagi')],
    questions: [
      choice('d20-1', 'Catatan berbunyi 상자 두 개가 남았어요. Apa isi laporannya?', ['Dua kotak sudah dikemas.', 'Perlu dua kotak lagi.', 'Masih tersisa dua kotak.'], 2, '두 개 adalah dua buah dan 남았어요 menunjukkan jumlah yang tersisa.'),
      translation('d20-2', 'Pilih kalimat “Selotipnya kurang.”', ['테이프가 부족해요.', '봉투가 부족해요.', '테이프가 남았어요.'], 0, '테이프 berarti selotip. 부족해요 menyatakan jumlahnya tidak mencukupi.'),
      choice('d20-3', 'Rekan meninggalkan pesan 봉투가 더 필요해요. Apa yang ia perlukan?', ['Rak baru', 'Kantong tambahan', 'Gunting baru'], 1, '봉투 berarti kantong dalam konteks pengemasan. 더 필요해요 berarti perlu lebih banyak.'),
      typing('d20-4', 'Catat bahwa masih ada satu kotak. Lengkapi dengan bentuk lampau sopan dari 남다. 상자 한 개가 ___.', ['남았어요', '남았어요.'], '상자 한 개가 남았어요 berarti satu kotak tersisa.'),
    ],
    summary: 'Kamu bisa menulis catatan singkat untuk giliran berikutnya tentang barang yang tersisa, kurang, atau perlu ditambah.',
  },
  {
    id: 'day-21', moduleId: 'workplace', order: 21, version: 1, title: 'Ulasan · Satu giliran kerja',
    explanation: 'Bayangkan kamu baru tiba di tempat kerja. Baca jadwalmu, temukan perlengkapan, ikuti instruksi, lalu tinggalkan pesan untuk rekan berikutnya. Kerjakan 10 soal ini seperti menjalani satu giliran kerja.',
    vocabulary: [shift, shelf, slowly, first, tidyUp, tape],
    questions: [
      choice('d21-1', 'Jadwal hari ini berbunyi 오전 아홉 시부터 오후 두 시까지. Kapan giliranmu berakhir?', ['Pukul 09.00', 'Pukul 14.00', 'Pukul 02.00'], 1, '까지 mengikuti waktu akhir. 오후 두 시 berarti pukul 14.00.'),
      translation('d21-2', 'Pesan pertama berbunyi 상자는 선반 위에 있어요. Di mana kotaknya?', ['Di dalam kotak lain', 'Di dalam laci', 'Di atas rak'], 2, '선반 위에 berarti di atas rak. 상자 adalah barang yang dicari.'),
      choice('d21-3', 'Rekan menjelaskan tugas, tetapi kamu melewatkan ucapannya. Bagaimana meminta ia mengulang?', ['다시 말해 주세요.', '가위가 어디에 있어요?', '상자가 남았어요.'], 0, '다시 말해 주세요 berarti tolong katakan sekali lagi.'),
      typing('d21-4', 'Kali ini kamu ingin ia bicara pelan-pelan. Lengkapi ___ 말해 주세요.', ['천천히'], '천천히 말해 주세요 meminta rekan memperlambat bicaranya.'),
      choice('d21-5', 'Instruksinya berbunyi 먼저 수량을 확인하세요. 그다음에 포장하세요. Apa yang dilakukan setelah menghitung dan memeriksa jumlah?', ['Pulang', 'Mengemas', 'Mencari gunting'], 1, '그다음에 memperkenalkan langkah kedua, yaitu 포장하세요.'),
      translation('d21-6', 'Saat ditanya tentang tugasmu, kamu menjawab 지금 포장하고 있어요. Apa artinya?', ['Semuanya sudah dikemas.', 'Tolong kemas sekarang.', 'Saya sedang mengemas sekarang.'], 2, '지금 dan 고 있어요 menunjukkan bahwa pekerjaan sedang berlangsung.'),
      choice('d21-7', 'Setelah selesai merapikan, laporan mana yang sesuai?', ['다 정리했어요.', '정리하고 있어요.', '정리해 주세요.'], 0, '다 정리했어요 menyatakan semuanya sudah selesai dirapikan.'),
      typing('d21-8', 'Tinggalkan pesan bahwa selotipnya kurang. Isi nama barangnya dalam Hangul. ___가 부족해요.', ['테이프'], '테이프가 부족해요 memberi tahu rekan bahwa persediaan selotip kurang.'),
      choice('d21-9', 'Rekan membaca 봉투 세 개가 남았어요. Berapa kantong yang masih tersedia?', ['Dua', 'Tiga', 'Satu'], 1, '세 개 berarti tiga buah. 남았어요 menyatakan jumlah yang tersisa.'),
      choice('d21-10', 'Giliran selesai. Kalimat mana yang memberi tahu rekan bahwa kamu pulang kerja sekarang?', ['지금 출근해요.', '지금 청소하고 있어요.', '지금 퇴근해요.'], 2, '퇴근해요 dipakai saat pulang kerja. 출근해요 dipakai saat berangkat atau masuk kerja.'),
    ],
    summary: 'Kamu sudah membaca jadwal, mengikuti instruksi, dan memberi kabar kepada rekan kerja dalam bahasa Korea. Gunakan kosakata ini lagi saat mengulas kata, berlatih EPS-TOPIK, atau mencoba percakapan.',
  },
];
