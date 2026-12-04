import type { BedtimeTrack, ChildProfile, Story, StoryPage, TextSegment } from '@/types/models';
import generatedSegments from '../../generated_segments.json';

export const SEED_PROFILES: ChildProfile[] = [
  {
    id: 'profile-adek',
    name: 'Adek',
    ageBracket: '3-5',
    ageYears: 5,
    avatarKey: 'kancil',
    readingLevel: 3,
    streakCount: 5,
    lastReadDate: null,
  },
  {
    id: 'profile-kakak',
    name: 'Kakak',
    ageBracket: '6-8',
    ageYears: 8,
    avatarKey: 'cendrawasih',
    readingLevel: 6,
    streakCount: 3,
    lastReadDate: null,
  },
];

export const SEED_STORIES: Story[] = [
  {
    id: 'timun-mas',
    slug: 'timun-mas',
    title: 'Timun Mas dan Buto Ijo',
    island: 'Jawa',
    province: 'Jawa Tengah',
    durationMinutes: 8,
    ageMin: 5,
    ageMax: 10,
    isInteractive: true,
    isFeatured: true,
    narratorName: 'Narator Kak Bima',
    synopsis:
      'Kisah seorang gadis cilik pemberani yang lahir dari mentimun emas ajaib. Berbekal empat bungkusan sakti pemberian pertapa budiman, ia bertekad menyelamatkan diri dari kejaran raksasa Buto Ijo.',
    moralMessage:
      'Keberanian, doa yang tulus, dan kecerdikan akan mengalahkan niat jahat.',
    artworkKey: 'timun-mas',
    isOfflineDownloaded: true,
  },
  {
    id: 'sang-kancil',
    slug: 'sang-kancil',
    title: 'Sang Kancil & Kawanan Buaya',
    island: 'Jawa',
    province: 'Jawa Barat',
    durationMinutes: 7,
    ageMin: 3,
    ageMax: 8,
    isInteractive: true,
    isFeatured: true,
    narratorName: 'Narator Kak Bima',
    synopsis:
      'Kecerdikan Si Kancil menyeberangi sungai deras penuh buaya lapar dengan akal sehat, ketenangan berpikir, dan kecerdasan.',
    moralMessage:
      'Kecerdikan dan ketenangan berpikir dapat membantu kita keluar dari masalah sulit.',
    artworkKey: 'sang-kancil',
    isOfflineDownloaded: true,
  },
  {
    id: 'danau-toba',
    slug: 'danau-toba',
    title: 'Legenda Danau Toba',
    island: 'Sumatera',
    province: 'Sumatera Utara',
    durationMinutes: 8,
    ageMin: 5,
    ageMax: 10,
    isInteractive: true,
    isFeatured: false,
    narratorName: 'Narator Bunda Sari',
    synopsis:
      'Kisah seorang pemuda bernama Toba yang menolong ikan mas ajaib dan pelajaran berharga tentang pentingnya menjaga janji yang telah diucapkan.',
    moralMessage:
      'Selalu tepati janji yang sudah kita ucapkan dan kendalikan amarah dengan sabar.',
    artworkKey: 'danau-toba',
    isOfflineDownloaded: true,
  },
  {
    id: 'bawang-merah',
    slug: 'bawang-merah',
    title: 'Bawang Merah & Bawang Putih',
    island: 'Sumatera',
    province: 'Riau',
    durationMinutes: 9,
    ageMin: 6,
    ageMax: 12,
    isInteractive: true,
    isFeatured: false,
    narratorName: 'Narator Bunda Sari',
    synopsis:
      'Kisah dua saudara tiri dengan sifat bertolak belakang yang mengajarkan bahwa ketulusan, kesabaran, dan budi pekerti akan selalu membuahkan kebaikan.',
    moralMessage:
      'Kebaikan hati, ketulusan, dan kesabaran akan membawa kebahagiaan di kemudian hari.',
    artworkKey: 'bawang-merah',
    isOfflineDownloaded: true,
  },
  {
    id: 'pesut-mahakam',
    slug: 'pesut-mahakam',
    title: 'Legenda Pesut Mahakam',
    island: 'Kalimantan',
    province: 'Kalimantan Timur',
    durationMinutes: 7,
    ageMin: 5,
    ageMax: 10,
    isInteractive: true,
    isFeatured: false,
    narratorName: 'Narator Bunda Sari',
    synopsis:
      'Kisah asal-usul lumba-lumba air tawar Sungai Mahakam yang mengajarkan anak-anak agar selalu mematuhi nasihat orang tua dan tidak tergesa-gesa.',
    moralMessage:
      'Kesabaran dan kepatuhan pada nasihat orang tua melindungi kita dari bahaya.',
    artworkKey: 'nature',
    isOfflineDownloaded: false,
  },
  {
    id: 'nene-mallomo',
    slug: 'nene-mallomo',
    title: 'Kebijaksanaan Nene Mallomo',
    island: 'Sulawesi',
    province: 'Sulawesi Selatan',
    durationMinutes: 6,
    ageMin: 6,
    ageMax: 12,
    isInteractive: true,
    isFeatured: false,
    narratorName: 'Narator Kak Bima',
    synopsis:
      'Kisah cendekiawan bijak dari Tanah Bugis yang menegakkan keadilan dan kejujuran tanpa pandang bulu demi kedamaian masyarakat.',
    moralMessage:
      'Kejujuran dan keadilan adalah kunci utama menjaga kepercayaan sesama.',
    artworkKey: 'gamelan',
    isOfflineDownloaded: false,
  },
  {
    id: 'cendrawasih-papua',
    slug: 'cendrawasih-papua',
    title: 'Legenda Burung Cendrawasih',
    island: 'Papua',
    province: 'Papua Barat',
    durationMinutes: 8,
    ageMin: 4,
    ageMax: 10,
    isInteractive: true,
    isFeatured: true,
    narratorName: 'Narator Bunda Sari',
    synopsis:
      'Kisah Kweiya yang penuh kasih sayang dan ketabahan hingga berubah menjadi burung surga berbulu emas yang memukau di tanah Papua.',
    moralMessage:
      'Hati yang tulus, pemaaf, dan penuh kasih sayang akan memancarkan keindahan sejati.',
    artworkKey: 'nature',
    isOfflineDownloaded: true,
  },
];

const RAW_STORY_PAGES: StoryPage[] = [
  // ==========================================
  // 1. TIMUN MAS DAN BUTO IJO (8 Halaman)
  // ==========================================
  {
    id: 'timun-mas-1',
    storyId: 'timun-mas',
    pageNumber: 1,
    artworkKey: 'timun-mas',
    text: 'Dahulu kala di sebuah desa yang asri di Jawa Tengah, hiduplah seorang janda baik hati bernama Mbok Srini. Setiap hari ia berdoa agar dikaruniai seorang anak untuk menemani hari-harinya.',
    highlightPhrase: 'berdoa agar dikaruniai seorang anak',
    hotspots: [
      {
        id: 'tm-1-hs1',
        label: 'Kicau Burung Pagi 🐦',
        xPercent: 72,
        yPercent: 26,
        sfxKey: 'sfx_chime',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'timun-mas-2',
    storyId: 'timun-mas',
    pageNumber: 2,
    artworkKey: 'timun-mas',
    text: 'Suatu malam raksasa hijau bernama Buto Ijo muncul dan memberi Mbok Srini biji mentimun ajaib. Namun ada satu syarat: saat anak itu berusia enam belas tahun, ia harus diserahkan kepada Buto Ijo.',
    highlightPhrase: 'biji mentimun ajaib',
    hotspots: [
      {
        id: 'tm-2-hs1',
        label: 'Sentuh Biji Ajaib ✨',
        xPercent: 48,
        yPercent: 54,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'timun-mas-3',
    storyId: 'timun-mas',
    pageNumber: 3,
    artworkKey: 'timun-mas',
    text: 'Dua minggu kemudian, di antara tanaman hijau tumbuh sebutir mentimun besar berwarna emas berkilau. Saat dibelah dengan hati-hati, lahirlah bayi perempuan cantik yang diberi nama Timun Mas.',
    highlightPhrase: 'mentimun besar berwarna emas berkilau',
    hotspots: [
      {
        id: 'tm-3-hs1',
        label: 'Kilau Timun Emas ✨',
        xPercent: 52,
        yPercent: 58,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'timun-mas-4',
    storyId: 'timun-mas',
    pageNumber: 4,
    artworkKey: 'timun-mas',
    text: 'Timun Mas tumbuh menjadi gadis yang cerdas dan penyayang. Ketika waktu perjanjian tiba, Mbok Srini meminta bantuan seorang pertapa bijak di gunung yang membekali Timun Mas empat bungkusan sakti.',
    highlightPhrase: 'empat bungkusan sakti',
    hotspots: [
      {
        id: 'tm-4-hs1',
        label: 'Lihat 4 Bungkusan 🎒',
        xPercent: 38,
        yPercent: 60,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
  {
    id: 'timun-mas-5',
    storyId: 'timun-mas',
    pageNumber: 5,
    artworkKey: 'timun-mas',
    text: 'Buto Ijo marah besar dan mengejar Timun Mas masuk ke hutan. Timun Mas segera menaburkan bungkusan pertama berisi biji mentimun yang seketika tumbuh menjadi ladang sulur berduri lebat!',
    highlightPhrase: 'ladang sulur berduri lebat',
    hotspots: [
      {
        id: 'tm-5-hs1',
        label: 'Sentuh Sulur Hutan 🌿',
        xPercent: 62,
        yPercent: 64,
        sfxKey: 'sfx_chime',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'timun-mas-6',
    storyId: 'timun-mas',
    pageNumber: 6,
    artworkKey: 'timun-mas',
    text: 'Raksasa itu berhasil lolos dan berlari kian dekat. Timun Mas pun melemparkan bungkusan jarum yang berubah menjadi hutan bambu tinggi menjulang, lalu menaburkan garam hingga tercipta lautan luas berombak kencang!',
    highlightPhrase: 'lautan luas berombak kencang',
    hotspots: [
      {
        id: 'tm-6-hs1',
        label: 'Sentuh Garam ✨',
        xPercent: 26,
        yPercent: 46,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
      {
        id: 'tm-6-hs2',
        label: 'Suara Ombak 🌊',
        xPercent: 64,
        yPercent: 70,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'timun-mas-7',
    storyId: 'timun-mas',
    pageNumber: 7,
    artworkKey: 'timun-mas',
    text: 'Buto Ijo masih terus berenang mengejar. Dengan sisa keberaniannya, Timun Mas melemparkan bungkusan terakhir berisi terasi yang seketika berubah menjadi lautan lumpur panas menggelegak dan menghentikan langkah Buto Ijo.',
    highlightPhrase: 'lautan lumpur panas menggelegak',
    hotspots: [
      {
        id: 'tm-7-hs1',
        label: 'Bungkusan Terakhir 🔥',
        xPercent: 45,
        yPercent: 55,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
  {
    id: 'timun-mas-8',
    storyId: 'timun-mas',
    pageNumber: 8,
    artworkKey: 'timun-mas',
    text: 'Akhirnya Timun Mas selamat dan berlari pulang memeluk Mbok Srini dengan penuh syukur. Sejak hari itu mereka hidup tenang, damai, dan berbahagia bersama seluruh warga desa.',
    highlightPhrase: 'hidup tenang, damai, dan berbahagia',
    hotspots: [
      {
        id: 'tm-8-hs1',
        label: 'Bintang Kebahagiaan ⭐',
        xPercent: 50,
        yPercent: 30,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },

  // ==========================================
  // 2. SANG KANCIL & KAWANAN BUAYA (5 Halaman)
  // ==========================================
  {
    id: 'sang-kancil-1',
    storyId: 'sang-kancil',
    pageNumber: 1,
    artworkKey: 'sang-kancil',
    text: 'Di tepi hutan rimba yang sejuk, Si Kancil sedang berjalan santai mencari buah segar. Di seberang sungai berair jernih terlihat pohon jambu air berbuah merah ranum.',
    highlightPhrase: 'pohon jambu air berbuah merah ranum',
    hotspots: [
      {
        id: 'sk-1-hs1',
        label: 'Gemercik Sungai 🌊',
        xPercent: 55,
        yPercent: 68,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'sang-kancil-2',
    storyId: 'sang-kancil',
    pageNumber: 2,
    artworkKey: 'sang-kancil',
    text: 'Namun sungai itu dijaga kawanan buaya besar yang sedang lapar. Si Kancil tidak panik; ia duduk tenang di atas batu sambil memikirkan cara terbaik untuk menyeberang.',
    highlightPhrase: 'duduk tenang di atas batu',
    hotspots: [
      {
        id: 'sk-2-hs1',
        label: 'Ide Cerdik Kancil 💡',
        xPercent: 35,
        yPercent: 38,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'sang-kancil-3',
    storyId: 'sang-kancil',
    pageNumber: 3,
    artworkKey: 'sang-kancil',
    text: 'Dengan suara lantang dan ramah, Si Kancil berseru bahwa ia membawa pesan dari Raja Hutan untuk menghitung jumlah seluruh buaya agar pembagian daging pesta hutan merata.',
    highlightPhrase: 'menghitung jumlah seluruh buaya',
    hotspots: [
      {
        id: 'sk-3-hs1',
        label: 'Sapaan Kancil ✨',
        xPercent: 30,
        yPercent: 46,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
  {
    id: 'sang-kancil-4',
    storyId: 'sang-kancil',
    pageNumber: 4,
    artworkKey: 'sang-kancil',
    text: 'Para buaya pun berbaris rapi membentuk jembatan panjang dari tepi ke tepi sungai. Satu per satu Si Kancil melompat lincah di atas punggung mereka sambil menghitung lantang.',
    highlightPhrase: 'berbaris rapi membentuk jembatan panjang',
    hotspots: [
      {
        id: 'sk-4-hs1',
        label: 'Lompatan Kancil 🐾',
        xPercent: 52,
        yPercent: 54,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
      {
        id: 'sk-4-hs2',
        label: 'Cipratan Air 🌊',
        xPercent: 68,
        yPercent: 72,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'sang-kancil-5',
    storyId: 'sang-kancil',
    pageNumber: 5,
    artworkKey: 'sang-kancil',
    text: 'Setibanya di seberang dengan selamat, Si Kancil berterima kasih dengan sopan dan mengingatkan para buaya agar selalu berpikir cermat serta tidak mudah terbujuk janji manis.',
    highlightPhrase: 'selalu berpikir cermat',
    hotspots: [
      {
        id: 'sk-5-hs1',
        label: 'Pohon Jambu Manis 🍎',
        xPercent: 66,
        yPercent: 40,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },

  // ==========================================
  // 3. LEGENDA DANAU TOBA (6 Halaman)
  // ==========================================
  {
    id: 'danau-toba-1',
    storyId: 'danau-toba',
    pageNumber: 1,
    artworkKey: 'danau-toba',
    text: 'Di lembah hijau yang subur di Sumatera Utara, seorang petani muda bernama Toba memancing seekor ikan mas besar bersisik keemasan yang berkilau indah.',
    highlightPhrase: 'ikan mas besar bersisik keemasan',
    hotspots: [
      {
        id: 'dt-1-hs1',
        label: 'Kilau Ikan Mas ✨',
        xPercent: 50,
        yPercent: 55,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'danau-toba-2',
    storyId: 'danau-toba',
    pageNumber: 2,
    artworkKey: 'danau-toba',
    text: 'Betapa terkejutnya Toba ketika ikan mas itu berbicara dan berubah menjadi seorang putri jelita. Ia bersedia menjadi istri Toba dengan satu syarat: rahasia asal-usulnya tidak boleh diceritakan kepada siapa pun.',
    highlightPhrase: 'rahasia asal-usulnya tidak boleh diceritakan',
    hotspots: [
      {
        id: 'dt-2-hs1',
        label: 'Cahaya Ajaib ✨',
        xPercent: 48,
        yPercent: 45,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'danau-toba-3',
    storyId: 'danau-toba',
    pageNumber: 3,
    artworkKey: 'danau-toba',
    text: 'Mereka hidup bahagia dan dikaruniai seorang putra lincah bernama Samosir. Suatu siang Samosir diminta ibunya mengantar bekal makanan untuk ayahnya yang sedang bekerja di ladang.',
    highlightPhrase: 'mengantar bekal makanan untuk ayahnya',
    hotspots: [
      {
        id: 'dt-3-hs1',
        label: 'Bekal Makan Siang 🍱',
        xPercent: 42,
        yPercent: 60,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
  {
    id: 'danau-toba-4',
    storyId: 'danau-toba',
    pageNumber: 4,
    artworkKey: 'danau-toba',
    text: 'Di tengah perjalanan Samosir merasa sangat lapar dan memakan sebagian bekal itu. Ketika tiba di ladang, Toba yang kelelahan kehilangan kesabaran dan melanggar janjinya di hadapan Samosir.',
    highlightPhrase: 'melanggar janjinya',
    hotspots: [],
  },
  {
    id: 'danau-toba-5',
    storyId: 'danau-toba',
    pageNumber: 5,
    artworkKey: 'danau-toba',
    text: 'Samosir berlari pulang sambil menangis mengadukan ucapan ayahnya. Sang ibu sangat bersedih karena janji suci telah diingkari, lalu meminta Samosir segera naik ke puncak bukit tertinggi.',
    highlightPhrase: 'naik ke puncak bukit tertinggi',
    hotspots: [
      {
        id: 'dt-5-hs1',
        label: 'Awan Mendung 🌧️',
        xPercent: 54,
        yPercent: 25,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'danau-toba-6',
    storyId: 'danau-toba',
    pageNumber: 6,
    artworkKey: 'danau-toba',
    text: 'Hujan deras turun menggenangi seluruh lembah hingga terbentuk danau luas yang kini dikenal sebagai Danau Toba dengan Pulau Samosir di tengahnya—pengingat untuk selalu menjaga janji dan kesabaran.',
    highlightPhrase: 'selalu menjaga janji dan kesabaran',
    hotspots: [
      {
        id: 'dt-6-hs1',
        label: 'Air Danau Toba 🌊',
        xPercent: 50,
        yPercent: 68,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },

  // ==========================================
  // 4. BAWANG MERAH & BAWANG PUTIH (5 Halaman)
  // ==========================================
  {
    id: 'bawang-merah-1',
    storyId: 'bawang-merah',
    pageNumber: 1,
    artworkKey: 'bawang-merah',
    text: 'Bawang Putih adalah gadis rajin dan lembut tutur katanya yang tinggal bersama ibu tiri serta saudara tirinya, Bawang Merah, di sebuah desa yang asri di Riau.',
    highlightPhrase: 'gadis rajin dan lembut tutur katanya',
    hotspots: [],
  },
  {
    id: 'bawang-merah-2',
    storyId: 'bawang-merah',
    pageNumber: 2,
    artworkKey: 'bawang-merah',
    text: 'Suatu hari kain kesayangan ibu tirinya hanyut terbawa arus sungai. Bawang Putih menyusuri tepi sungai dengan sabar hingga bertemu seorang nenek baik hati yang menyimpan kain tersebut.',
    highlightPhrase: 'menyusuri tepi sungai dengan sabar',
    hotspots: [
      {
        id: 'bm-2-hs1',
        label: 'Aliran Sungai 🌊',
        xPercent: 45,
        yPercent: 66,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'bawang-merah-3',
    storyId: 'bawang-merah',
    pageNumber: 3,
    artworkKey: 'bawang-merah',
    text: 'Selama seminggu Bawang Putih membantu pekerjaan sang nenek dengan tulus tanpa mengeluh. Sebelum pulang, nenek memberinya hadiah sebuah labu kecil berisi perhiasan berkilau.',
    highlightPhrase: 'membantu pekerjaan sang nenek dengan tulus',
    hotspots: [
      {
        id: 'bm-3-hs1',
        label: 'Sentuh Labu Ajaib ✨',
        xPercent: 52,
        yPercent: 50,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'bawang-merah-4',
    storyId: 'bawang-merah',
    pageNumber: 4,
    artworkKey: 'bawang-merah',
    text: 'Melihat hadiah itu, Bawang Merah dan ibunya ingin mendapatkan hal serupa dengan cara berpura-pura baik dan memilih labu terbesar tanpa mau membantu pekerjaan sang nenek.',
    highlightPhrase: 'memilih labu terbesar',
    hotspots: [],
  },
  {
    id: 'bawang-merah-5',
    storyId: 'bawang-merah',
    pageNumber: 5,
    artworkKey: 'bawang-merah',
    text: 'Ternyata labu besar itu hanya berisi hewan-hewan hutan yang membuat mereka jera. Sejak hari itu mereka menyadari bahwa ketulusan dan kerendahan hati selalu mendatangkan berkah.',
    highlightPhrase: 'ketulusan dan kerendahan hati',
    hotspots: [
      {
        id: 'bm-5-hs1',
        label: 'Bintang Kebaikan ⭐',
        xPercent: 50,
        yPercent: 32,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },

  // ==========================================
  // 5. LEGENDA PESUT MAHAKAM (4 Halaman)
  // ==========================================
  {
    id: 'pesut-mahakam-1',
    storyId: 'pesut-mahakam',
    pageNumber: 1,
    artworkKey: 'nature',
    text: 'Di tepi Sungai Mahakam, Kalimantan Timur, hiduplah sepasang kakak beradik yang ceria. Suatu hari sang ayah berpesan agar mereka tidak menyentuh bubur panas yang baru dimasak sebelum dingin.',
    highlightPhrase: 'tidak menyentuh bubur panas',
    hotspots: [
      {
        id: 'pm-1-hs1',
        label: 'Aliran Sungai Mahakam 🌊',
        xPercent: 62,
        yPercent: 66,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'pesut-mahakam-2',
    storyId: 'pesut-mahakam',
    pageNumber: 2,
    artworkKey: 'nature',
    text: 'Karena tidak sabar menahan lapar, kedua anak itu memakan bubur yang masih sangat panas. Mulut dan tubuh mereka terasa kepanasan hingga mereka berlari mencari air dingin.',
    highlightPhrase: 'tidak sabar menahan lapar',
    hotspots: [],
  },
  {
    id: 'pesut-mahakam-3',
    storyId: 'pesut-mahakam',
    pageNumber: 3,
    artworkKey: 'nature',
    text: 'Mereka langsung melompat masuk ke dalam Sungai Mahakam yang sejuk. Keajaiban pun terjadi: tubuh keduanya perlahan berubah menjadi ikan besar bersirip lembut yang menyemburkan air dari kepalanya.',
    highlightPhrase: 'ikan besar bersirip lembut',
    hotspots: [
      {
        id: 'pm-3-hs1',
        label: 'Lompatan Pesut 🐬',
        xPercent: 48,
        yPercent: 52,
        sfxKey: 'sfx_wave',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'pesut-mahakam-4',
    storyId: 'pesut-mahakam',
    pageNumber: 4,
    artworkKey: 'nature',
    text: 'Sejak saat itu masyarakat mengenal satwa ramah tersebut sebagai Pesut Mahakam, pengingat agar kita selalu bersabar dan mematuhi nasihat baik dari orang tua.',
    highlightPhrase: 'selalu bersabar dan mematuhi nasihat',
    hotspots: [
      {
        id: 'pm-4-hs1',
        label: 'Kilau Sungai ✨',
        xPercent: 50,
        yPercent: 45,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },

  // ==========================================
  // 6. KEBIJAKSANAAN NENE MALLOMO (4 Halaman)
  // ==========================================
  {
    id: 'nene-mallomo-1',
    storyId: 'nene-mallomo',
    pageNumber: 1,
    artworkKey: 'gamelan',
    text: 'Di Kerajaan Sidenreng, Sulawesi Selatan, hidup seorang penasihat raja bernama Nene Mallomo yang terkenal sangat jujur, cerdas, dan mencintai keadilan bagi seluruh rakyat.',
    highlightPhrase: 'sangat jujur, cerdas, dan mencintai keadilan',
    hotspots: [
      {
        id: 'nm-1-hs1',
        label: 'Rumah Adat Bugis 🏛️',
        xPercent: 52,
        yPercent: 44,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'nene-mallomo-2',
    storyId: 'nene-mallomo',
    pageNumber: 2,
    artworkKey: 'gamelan',
    text: 'Suatu hari terjadi perselisihan di desa karena ada warga yang mengambil alat bajak sawah milik tetangganya tanpa izin. Nene Mallomo menegaskan bahwa aturan berlaku sama bagi siapa saja tanpa pengecualian.',
    highlightPhrase: 'aturan berlaku sama bagi siapa saja',
    hotspots: [],
  },
  {
    id: 'nene-mallomo-3',
    storyId: 'nene-mallomo',
    pageNumber: 3,
    artworkKey: 'gamelan',
    text: 'Ternyata pelaku pelanggaran itu adalah putranya sendiri yang khilaf. Meski hatinya berat, Nene Mallomo tetap menjatuhkan sanksi yang adil demi menjaga kejujuran dan kepercayaan masyarakat.',
    highlightPhrase: 'menjaga kejujuran dan kepercayaan',
    hotspots: [
      {
        id: 'nm-3-hs1',
        label: 'Timbangan Keadilan ⚖️',
        xPercent: 46,
        yPercent: 50,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
  {
    id: 'nene-mallomo-4',
    storyId: 'nene-mallomo',
    pageNumber: 4,
    artworkKey: 'gamelan',
    text: 'Sikap tegas dan jujur Nene Mallomo membuat negeri Sidenreng hidup rukun, aman, dan sejahtera. Namanya dikenang sepanjang masa sebagai teladan kejujuran dari Tanah Bugis.',
    highlightPhrase: 'teladan kejujuran dari Tanah Bugis',
    hotspots: [
      {
        id: 'nm-4-hs1',
        label: 'Bintang Teladan ⭐',
        xPercent: 50,
        yPercent: 32,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },

  // ==========================================
  // 7. LEGENDA BURUNG CENDRAWASIH (5 Halaman)
  // ==========================================
  {
    id: 'cendrawasih-papua-1',
    storyId: 'cendrawasih-papua',
    pageNumber: 1,
    artworkKey: 'nature',
    text: 'Di pegunungan hijau Tanah Papua yang sejuk, hiduplah seorang anak laki-laki berhati lembut bernama Kweiya bersama ibu dan adik-adik tirinya.',
    highlightPhrase: 'anak laki-laki berhati lembut bernama Kweiya',
    hotspots: [
      {
        id: 'cp-1-hs1',
        label: 'Angin Pegunungan 🍃',
        xPercent: 68,
        yPercent: 30,
        sfxKey: 'sfx_chime',
        badgeColor: 'teal',
      },
    ],
  },
  {
    id: 'cendrawasih-papua-2',
    storyId: 'cendrawasih-papua',
    pageNumber: 2,
    artworkKey: 'nature',
    text: 'Kweiya sangat rajin membantu ibunya berkebun dan memintal serat kulit kayu. Namun adik-adik tirinya sering merasa iri melihat Kweiya disayangi ibunya.',
    highlightPhrase: 'sangat rajin membantu ibunya',
    hotspots: [
      {
        id: 'cp-2-hs1',
        label: 'Gulungan Benang Emas 🧶',
        xPercent: 44,
        yPercent: 58,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'cendrawasih-papua-3',
    storyId: 'cendrawasih-papua',
    pageNumber: 3,
    artworkKey: 'nature',
    text: 'Suatu hari Kweiya tersesat di hutan lebat akibat ulah saudara-saudaranya. Alih-alih marah, Kweiya tetap berdoa agar keluarganya selalu selamat dan rukun.',
    highlightPhrase: 'berdoa agar keluarganya selalu selamat',
    hotspots: [],
  },
  {
    id: 'cendrawasih-papua-4',
    storyId: 'cendrawasih-papua',
    pageNumber: 4,
    artworkKey: 'nature',
    text: 'Dengan sisa benang pintalan yang ia bawa, Kweiya menyelipkan serat-serat itu ke bawah lengannya. Keajaiban pun terjadi: tumbuhlah sayap-sayap indah berwarna kuning keemasan dan merah menyala!',
    highlightPhrase: 'sayap-sayap indah berwarna kuning keemasan',
    hotspots: [
      {
        id: 'cp-4-hs1',
        label: 'Kilau Bulu Cendrawasih ✨',
        xPercent: 52,
        yPercent: 48,
        sfxKey: 'sfx_chime',
        badgeColor: 'gold',
      },
    ],
  },
  {
    id: 'cendrawasih-papua-5',
    storyId: 'cendrawasih-papua',
    pageNumber: 5,
    artworkKey: 'nature',
    text: 'Kweiya menjelma menjadi Burung Cendrawasih yang anggun dan terbang bebas menjaga hutan Papua. Masyarakat menyebutnya Burung Surga sebagai lambang ketulusan hati.',
    highlightPhrase: 'Burung Surga sebagai lambang ketulusan hati',
    hotspots: [
      {
        id: 'cp-5-hs1',
        label: 'Nyanyian Cendrawasih 🎶',
        xPercent: 54,
        yPercent: 38,
        sfxKey: 'sfx_chime',
        badgeColor: 'orange',
      },
    ],
  },
];

export const SEED_BEDTIME_TRACKS: BedtimeTrack[] = [
  {
    id: 'track-gamelan',
    title: 'Alunan Gamelan Lir-Ilir',
    category: 'Suara Alam • Gamelan',
    description:
      'Irama lembut penenang gelombang otak anak untuk tidur lelap dan mimpi indah.',
    durationSeconds: 1200,
    artworkKey: 'gamelan',
    audioKey: 'lullaby_gamelan',
  },
  {
    id: 'track-nature',
    title: 'Suara Gemercik Air Pegunungan',
    category: 'Suara Alam • Nusantara',
    description:
      'Desir angin malam dan gemercik sungai desa yang membantu anak lebih cepat rileks.',
    durationSeconds: 900,
    artworkKey: 'nature',
    audioKey: 'lullaby_nature',
  },
  {
    id: 'track-kancil',
    title: 'Pengantar Tidur Sang Kancil',
    category: 'Dongeng Audio • Tenang',
    description:
      'Alunan melodi pengantar tidur bertema hutan rimba Nusantara yang hangat.',
    durationSeconds: 720,
    artworkKey: 'sang-kancil',
    audioKey: 'lullaby_gamelan',
  },
  {
    id: 'track-papua',
    title: 'Senandung Malam Tanah Papua',
    category: 'Suara Alam • Hutan Tropis',
    description:
      'Perpaduan angin pegunungan Papua dan melodi lembut pengantar tidur anak.',
    durationSeconds: 1080,
    artworkKey: 'nature',
    audioKey: 'lullaby_nature',
  },
];

const SEGMENT_MAP = generatedSegments as Record<
  string,
  { narrationAudioKey: string; segments: TextSegment[] }
>;

export const SEED_STORY_PAGES: StoryPage[] = RAW_STORY_PAGES.map((page) => ({
  ...page,
  segments: SEGMENT_MAP[page.id]?.segments ?? [],
}));