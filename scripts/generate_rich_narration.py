import asyncio
import json
import os
import re
import edge_tts
from mutagen.mp3 import MP3

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MP3_DIR = os.path.join(BASE_DIR, "assets", "audio", "narration")
SEGMENTS_PATH = os.path.join(BASE_DIR, "generated_segments.json")
os.makedirs(MP3_DIR, exist_ok=True)

VOICE_KAK_BIMA = "id-ID-ArdiNeural"
VOICE_BUNDA_SARI = "id-ID-GadisNeural"

# 52 halaman dongeng Nusantara yang diperkaya dengan dialog hangat, detail sensorik,
# serta cue animasi spesifik pada kata kunci yang diucapkan narator.
PAGES = [
    # ==========================================================
    # 1. TIMUN MAS DAN BUTO IJO (10 Halaman — Kak Bima)
    # ==========================================================
    {
        "id": "timun-mas-1",
        "voice": VOICE_KAK_BIMA,
        "text": "Di sebuah desa yang sejuk di kaki perbukitan Jawa Tengah, hiduplah seorang ibu baik hati bernama Mbok Srini. Setiap pagi sambil menyiram kebunnya, ia selalu berdoa lembut agar dikaruniai seorang anak untuk menemani hari-harinya.",
        "cues": [
            {"keyword": "berdoa", "cueType": "stars", "sfxKey": "sfx_sapaan_kancil", "caption": "Pagi Sejuk & Doa Tulus ✨"}
        ],
    },
    {
        "id": "timun-mas-2",
        "voice": VOICE_KAK_BIMA,
        "text": "Suatu malam di bawah cahaya bulan purnama, raksasa hijau bernama Buto Ijo datang dengan langkah bergemuruh. Ia menyerahkan sebutir biji mentimun berkilau dengan satu syarat: saat anak itu berusia enam belas tahun, ia harus diserahkan kepadanya.",
        "cues": [
            {"keyword": "berkilau", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Kilau Biji Mentimun Ajaib ✨"}
        ],
    },
    {
        "id": "timun-mas-3",
        "voice": VOICE_KAK_BIMA,
        "text": "Mbok Srini menanam biji ajaib itu dengan penuh kasih sayang. Dua minggu kemudian tumbuh sebutir mentimun besar berwarna emas berkilau—dan saat dibelah perlahan, lahirlah bayi perempuan cantik yang tersenyum ceria bernama Timun Mas!",
        "cues": [
            {"keyword": "emas", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Mentimun Emas Bercahaya ✨"},
            {"keyword": "tersenyum", "cueType": "stars", "sfxKey": "sfx_sapaan_kancil", "caption": "Lahirnya Timun Mas ⭐"},
        ],
    },
    {
        "id": "timun-mas-4",
        "voice": VOICE_KAK_BIMA,
        "text": "Enam belas tahun berlalu, Timun Mas tumbuh menjadi gadis yang cerdas, lembut, dan pemberani. Sebelum hari perjanjian tiba, Mbok Srini mendaki bukit menemui pertapa bijak yang menitipkan empat bungkusan sakti: biji mentimun, jarum, garam, dan terasi.",
        "cues": [
            {"keyword": "bungkusan", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Empat Bungkusan Sakti Pertapa ✨"}
        ],
    },
    {
        "id": "timun-mas-5",
        "voice": VOICE_KAK_BIMA,
        "text": "Ketika Buto Ijo datang menagih janji dengan suara menggelegar, Mbok Srini memeluk putrinya dan berbisik: \"Berlarilah cepat, Nak!\" Timun Mas segera berlari lincah menerobos pepohonan hutan sambil menggenggam erat keempat bungkusannya.",
        "cues": [
            {"keyword": "berlari", "cueType": "cheer", "sfxKey": "sfx_sapaan_kancil", "caption": "Langkah Cepat Menembus Hutan 🌿"}
        ],
    },
    {
        "id": "timun-mas-6",
        "voice": VOICE_KAK_BIMA,
        "text": "Buto Ijo marah besar dan mengejar semakin dekat di belakangnya! Timun Mas segera menaburkan bungkusan pertama berisi biji mentimun—seketika tumbuh ladang sulur hijau lebat yang melilit langkah sang raksasa!",
        "cues": [
            {"keyword": "sulur", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Sulur Hijau Tumbuh Lebat 🌿"}
        ],
    },
    {
        "id": "timun-mas-7",
        "voice": VOICE_KAK_BIMA,
        "text": "Raksasa itu berhasil melepaskan diri dan kembali mengejar. Tanpa ragu, Timun Mas melemparkan bungkusan kedua berisi jarum yang seketika berubah menjadi hutan bambu hijau tinggi menjulang menghalangi jalan!",
        "cues": [
            {"keyword": "bambu", "cueType": "bamboo", "sfxKey": "sfx_timun_emas", "caption": "Hutan Bambu Menjulang Tinggi 🎋"}
        ],
    },
    {
        "id": "timun-mas-8",
        "voice": VOICE_KAK_BIMA,
        "text": "Buto Ijo masih terus menerobos dengan napas terengah! Timun Mas membuka bungkusan ketiga lalu menaburkan garam berkilau ke belakang—seketika tercipta lautan biru luas dengan ombak kencang yang bergulung tinggi!",
        "cues": [
            {"keyword": "garam", "cueType": "salt", "sfxKey": "sfx_tabur_garam", "caption": "Taburan Kristal Garam Ajaib ✨"},
            {"keyword": "ombak", "cueType": "waves", "sfxKey": "sfx_ombak", "caption": "Gelombang Ombak Lautan 🌊"},
        ],
    },
    {
        "id": "timun-mas-9",
        "voice": VOICE_KAK_BIMA,
        "text": "Ternyata Buto Ijo tetap berenang menerjang arus ombak. Dengan sisa keberaniannya, Timun Mas melemparkan bungkusan terakhir berisi terasi—seketika air berubah menjadi lautan lumpur panas menggelegak yang menghentikan langkah Buto Ijo!",
        "cues": [
            {"keyword": "lumpur", "cueType": "mud", "sfxKey": "sfx_lumpur_panas", "caption": "Gelembung Lumpur Menggelegak 🔥"}
        ],
    },
    {
        "id": "timun-mas-10",
        "voice": VOICE_KAK_BIMA,
        "text": "Akhirnya Timun Mas selamat dan berlari pulang memeluk Mbok Srini dengan mata berbinar penuh syukur. Sejak hari itu mereka hidup tenang, damai, dan berbahagia bersama seluruh warga desa di bawah langit berbintang.",
        "cues": [
            {"keyword": "syukur", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Bintang Kebahagiaan Desa ⭐"}
        ],
    },

    # ==========================================================
    # 2. SANG KANCIL & KAWANAN BUAYA (7 Halaman — Kak Bima)
    # ==========================================================
    {
        "id": "sang-kancil-1",
        "voice": VOICE_KAK_BIMA,
        "text": "Di tepi hutan rimba Sunda yang sejuk dan rimbun, Si Kancil berjalan santai menikmati semilir angin pagi. Di seberang sungai berair jernih tampak pohon jambu air berbuah merah ranum yang sangat menyegarkan.",
        "cues": [
            {"keyword": "sungai", "cueType": "water", "sfxKey": "sfx_sungai", "caption": "Gemercik Sungai Jernih 🌊"}
        ],
    },
    {
        "id": "sang-kancil-2",
        "voice": VOICE_KAK_BIMA,
        "text": "Namun sungai itu berarus deras dan dijaga kawanan buaya besar yang sedang lapar. Sesekali permukaan air bergolak saat ekor para buaya bergerak perlahan menunggu mangsa di tepian.",
        "cues": [
            {"keyword": "bergolak", "cueType": "water", "sfxKey": "sfx_cipratan_air", "caption": "Riak Air Kawanan Buaya 🌊"}
        ],
    },
    {
        "id": "sang-kancil-3",
        "voice": VOICE_KAK_BIMA,
        "text": "Si Kancil sama sekali tidak panik; ia duduk tenang di atas batu halus sambil tersenyum. \"Aha! Dengan akal yang tenang, pasti ada jalan!\" bisiknya saat sebuah ide cerdik tiba-tiba berkilau di kepalanya.",
        "cues": [
            {"keyword": "cerdik", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Ide Cerdik Si Kancil 💡"}
        ],
    },
    {
        "id": "sang-kancil-4",
        "voice": VOICE_KAK_BIMA,
        "text": "Dengan suara lantang dan sopan, Si Kancil berseru ke arah sungai: \"Hai sahabat Buaya! Raja Hutan menugaskanku menghitung jumlah kalian semua agar pembagian hidangan pesta hutan nanti merata!\"",
        "cues": [
            {"keyword": "berseru", "cueType": "cheer", "sfxKey": "sfx_sapaan_kancil", "caption": "Sapaan Ceria Si Kancil 🎶"}
        ],
    },
    {
        "id": "sang-kancil-5",
        "voice": VOICE_KAK_BIMA,
        "text": "Mendengar kabar pesta hutan, para buaya segera berenang mendekat dan berbaris rapi dari tepi ke tepi sungai. Dalam sekejap, punggung mereka membentuk jembatan panjang yang teratur di atas aliran air.",
        "cues": [
            {"keyword": "jembatan", "cueType": "water", "sfxKey": "sfx_sungai", "caption": "Jembatan Punggung Buaya 🌊"}
        ],
    },
    {
        "id": "sang-kancil-6",
        "voice": VOICE_KAK_BIMA,
        "text": "\"Satu... dua... tiga... empat!\" Si Kancil melompat lincah dari satu punggung buaya ke punggung berikutnya sambil menghitung riang, hingga cipratan air sungai berkilau memantulkan sinar matahari!",
        "cues": [
            {"keyword": "melompat", "cueType": "cheer", "sfxKey": "sfx_sapaan_kancil", "caption": "Lompatan Lincah Si Kancil 🐾"},
            {"keyword": "cipratan", "cueType": "water", "sfxKey": "sfx_cipratan_air", "caption": "Cipratan Air Segar 🌊"},
        ],
    },
    {
        "id": "sang-kancil-7",
        "voice": VOICE_KAK_BIMA,
        "text": "Setibanya di seberang dengan selamat, Si Kancil menikmati jambu manis sambil berseru ramah: \"Terima kasih sudah membantu, Sahabat! Ingatlah untuk selalu berpikir cermat dan tidak mudah terbujuk janji manis ya!\"",
        "cues": [
            {"keyword": "manis", "cueType": "stars", "sfxKey": "sfx_labu_ajaib", "caption": "Jambu Manis & Pelajaran Bijak ✨"}
        ],
    },

    # ==========================================================
    # 3. LEGENDA DANAU TOBA (8 Halaman — Bunda Sari)
    # ==========================================================
    {
        "id": "danau-toba-1",
        "voice": VOICE_BUNDA_SARI,
        "text": "Di lembah hijau yang subur di Sumatera Utara, hiduplah seorang petani muda pekerja keras bernama Toba. Sepulang mengolah ladang, ia senang memancing dengan tenang di sungai berair jernih dekat rumahnya.",
        "cues": [
            {"keyword": "sungai", "cueType": "water", "sfxKey": "sfx_aliran_sungai", "caption": "Aliran Sungai Lembah Hijau 🌊"}
        ],
    },
    {
        "id": "danau-toba-2",
        "voice": VOICE_BUNDA_SARI,
        "text": "Suatu sore kail pancingnya tiba-tiba bergoyang hebat! Dengan penuh semangat Toba menariknya dan menemukan seekor ikan mas besar bersisik keemasan yang berkilau indah di bawah cahaya senja.",
        "cues": [
            {"keyword": "keemasan", "cueType": "magic", "sfxKey": "sfx_ikan_mas", "caption": "Kilau Sisik Ikan Mas Ajaib ✨"}
        ],
    },
    {
        "id": "danau-toba-3",
        "voice": VOICE_BUNDA_SARI,
        "text": "Sesampainya di rumah, betapa terkejutnya Toba ketika ikan mas itu berubah dalam cahaya lembut menjadi seorang putri jelita. \"Aku bersedia menjadi istrimu, tetapi janjilah rahasia asal-usulku tak pernah kau ucapkan kepada siapa pun,\" pesannya.",
        "cues": [
            {"keyword": "cahaya", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Cahaya Keajaiban Sang Putri ✨"}
        ],
    },
    {
        "id": "danau-toba-4",
        "voice": VOICE_BUNDA_SARI,
        "text": "Toba menepati janjinya dan mereka hidup sangat bahagia bersama putra lincah bernama Samosir. Suatu siang yang cerah, sang ibu menyiapkan bungkusan bekal hangat untuk diantar Samosir ke ladang ayahnya.",
        "cues": [
            {"keyword": "bekal", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Bekal Hangat untuk Ayah ✨"}
        ],
    },
    {
        "id": "danau-toba-5",
        "voice": VOICE_BUNDA_SARI,
        "text": "Di tengah jalan setapak yang menanjak, perut Samosir terasa sangat lapar karena lama bermain. Tanpa terasa ia mencicipi sedikit demi sedikit hingga hampir seluruh bekal makanan ayahnya habis disantap.",
        "cues": [
            {"keyword": "lapar", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Angin Siang di Jalan Ladang 🍃"}
        ],
    },
    {
        "id": "danau-toba-6",
        "voice": VOICE_BUNDA_SARI,
        "text": "Ketika Samosir tiba di ladang dengan bungkusan hampir kosong, Toba yang sangat kelelahan kehilangan kesabaran. Dalam kemarahannya, tanpa sengaja ia melanggar janji suci yang pernah ia ucapkan.",
        "cues": [
            {"keyword": "melanggar", "cueType": "rain", "sfxKey": "sfx_danau", "caption": "Langit Mulai Berawan Mendung 🌧️"}
        ],
    },
    {
        "id": "danau-toba-7",
        "voice": VOICE_BUNDA_SARI,
        "text": "Samosir berlari pulang sambil menangis menceritakan ucapan ayahnya. Hati sang ibu sangat sedih karena janji telah diingkari, lalu ia memeluk putranya erat: \"Cepatlah naik ke puncak bukit tertinggi, Nak!\"",
        "cues": [
            {"keyword": "puncak", "cueType": "rain", "sfxKey": "sfx_danau", "caption": "Rintik Hujan Turun di Lembah 🌧️"}
        ],
    },
    {
        "id": "danau-toba-8",
        "voice": VOICE_BUNDA_SARI,
        "text": "Hujan deras turun menggenangi seluruh lembah hingga terbentuk danau luas berkilau yang kini dikenal sebagai Danau Toba dengan Pulau Samosir di tengahnya—pengingat indah agar kita selalu menjaga janji dan menahan amarah.",
        "cues": [
            {"keyword": "danau", "cueType": "waves", "sfxKey": "sfx_danau", "caption": "Keindahan Riak Danau Toba 🌊"}
        ],
    },

    # ==========================================================
    # 4. BAWANG MERAH & BAWANG PUTIH (7 Halaman — Bunda Sari)
    # ==========================================================
    {
        "id": "bawang-merah-1",
        "voice": VOICE_BUNDA_SARI,
        "text": "Di sebuah desa yang asri di tanah Riau, hiduplah gadis rajin dan lembut tutur katanya bernama Bawang Putih. Ia tinggal bersama ibu tiri serta saudara tirinya, Bawang Merah, yang gemar bermanja-manja.",
        "cues": [
            {"keyword": "lembut", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Suasana Damai Desa Riau ✨"}
        ],
    },
    {
        "id": "bawang-merah-2",
        "voice": VOICE_BUNDA_SARI,
        "text": "Setiap pagi Bawang Putih membantu mencuci pakaian di tepi sungai dengan sabar. Namun suatu hari, kain kesayangan ibu tirinya terlepas dari genggaman lalu hanyut terbawa arus sungai yang mengalir deras!",
        "cues": [
            {"keyword": "arus", "cueType": "water", "sfxKey": "sfx_aliran_sungai", "caption": "Aliran Sungai Membawa Kain 🌊"}
        ],
    },
    {
        "id": "bawang-merah-3",
        "voice": VOICE_BUNDA_SARI,
        "text": "Bawang Putih tidak menyerah; ia menyusuri tepi sungai dengan sabar sambil bertanya sopan kepada warga. Akhirnya ia tiba di sebuah pondok kayu hangat milik seorang nenek baik hati yang ternyata menyimpan kain tersebut.",
        "cues": [
            {"keyword": "pondok", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Pondok Hangat Sang Nenek 🌿"}
        ],
    },
    {
        "id": "bawang-merah-4",
        "voice": VOICE_BUNDA_SARI,
        "text": "\"Bantulah Nenek merapikan rumah selama seminggu, nanti kainmu kukembalikan,\" ucap sang nenek lembut. Bawang Putih membantu memasak, menyapu, dan menimba air dengan senyum tulus tanpa pernah mengeluh sedikit pun.",
        "cues": [
            {"keyword": "tulus", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Ketulusan Hati Bawang Putih ✨"}
        ],
    },
    {
        "id": "bawang-merah-5",
        "voice": VOICE_BUNDA_SARI,
        "text": "Sebelum pulang, nenek menawarkan dua buah labu sebagai tanda terima kasih. Bawang Putih memilih labu kecil dengan rendah hati—dan saat dibelah di rumah, isinya berkilau penuh perhiasan indah!",
        "cues": [
            {"keyword": "labu", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Kilau Labu Ajaib Bawang Putih ✨"}
        ],
    },
    {
        "id": "bawang-merah-6",
        "voice": VOICE_BUNDA_SARI,
        "text": "Melihat hadiah berkilau itu, Bawang Merah dan ibunya segera datang ke pondok sang nenek. Mereka berpura-pura ramah tanpa mau membantu pekerjaan rumah, lalu langsung memilih labu yang paling besar.",
        "cues": [
            {"keyword": "terbesar", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Memilih Labu Terbesar 🍂"}
        ],
    },
    {
        "id": "bawang-merah-7",
        "voice": VOICE_BUNDA_SARI,
        "text": "Sesampainya di rumah, ternyata labu besar itu hanya berisi hewan-hewan hutan kecil yang membuat mereka terkejut dan jera. Sejak hari itu mereka meminta maaf dan menyadari bahwa ketulusan serta kerendahan hati selalu mendatangkan berkah.",
        "cues": [
            {"keyword": "berkah", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Bintang Kebaikan & Ketulusan ⭐"}
        ],
    },

    # ==========================================================
    # 5. LEGENDA PESUT MAHAKAM (6 Halaman — Bunda Sari)
    # ==========================================================
    {
        "id": "pesut-mahakam-1",
        "voice": VOICE_BUNDA_SARI,
        "text": "Di tepi Sungai Mahakam yang luas dan tenang di Kalimantan Timur, hiduplah sepasang kakak beradik yang ceria bersama ayah dan ibu mereka yang sangat penyayang.",
        "cues": [
            {"keyword": "Mahakam", "cueType": "water", "sfxKey": "sfx_aliran_sungai", "caption": "Tenangnya Sungai Mahakam 🌊"}
        ],
    },
    {
        "id": "pesut-mahakam-2",
        "voice": VOICE_BUNDA_SARI,
        "text": "Suatu pagi sebelum berangkat ke ladang, sang ayah menanak sepanci bubur hangat lalu berpesan lembut: \"Tunggulah sampai bubur ini dingin dulu ya, Nak, jangan tergesa-gesa memakannya.\"",
        "cues": [
            {"keyword": "hangat", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Nasihat Lembut Sang Ayah ✨"}
        ],
    },
    {
        "id": "pesut-mahakam-3",
        "voice": VOICE_BUNDA_SARI,
        "text": "Namun karena tidak sabar menahan rasa lapar, kedua anak itu langsung menyantap bubur yang masih mengepul sangat panas! Mulut dan tubuh mereka seketika terasa kepanasan hingga mereka berlari mencari air dingin.",
        "cues": [
            {"keyword": "panas", "cueType": "mud", "sfxKey": "sfx_lumpur_panas", "caption": "Uap Bubur Masih Sangat Panas 🔥"}
        ],
    },
    {
        "id": "pesut-mahakam-4",
        "voice": VOICE_BUNDA_SARI,
        "text": "Mereka berlari cepat menuju dermaga kayu di tepian desa lalu langsung melompat masuk ke dalam aliran Sungai Mahakam yang dingin dan menyegarkan!",
        "cues": [
            {"keyword": "melompat", "cueType": "water", "sfxKey": "sfx_cipratan_air", "caption": "Cipratan Lompatan ke Sungai 🌊"}
        ],
    },
    {
        "id": "pesut-mahakam-5",
        "voice": VOICE_BUNDA_SARI,
        "text": "Keajaiban pun terjadi di dalam air yang berkilau! Tubuh keduanya perlahan berubah menjadi satwa air bersirip lembut dengan wajah ramah yang sesekali menyemburkan percikan air dari kepalanya.",
        "cues": [
            {"keyword": "percikan", "cueType": "waves", "sfxKey": "sfx_ikan_mas", "caption": "Keajaiban Pesut Bersirip Lembut 🐬"}
        ],
    },
    {
        "id": "pesut-mahakam-6",
        "voice": VOICE_BUNDA_SARI,
        "text": "Sejak saat itu masyarakat mengenal satwa ramah tersebut sebagai Pesut Mahakam—pengingat penuh kasih agar kita selalu bersabar dan mematuhi nasihat baik dari orang tua.",
        "cues": [
            {"keyword": "bersabar", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Kilau Bintang Sungai Mahakam ⭐"}
        ],
    },

    # ==========================================================
    # 6. KEBIJAKSANAAN NENE MALLOMO (6 Halaman — Kak Bima)
    # ==========================================================
    {
        "id": "nene-mallomo-1",
        "voice": VOICE_KAK_BIMA,
        "text": "Di Kerajaan Sidenreng, Tanah Bugis Sulawesi Selatan, hiduplah seorang penasihat raja bernama Nene Mallomo yang terkenal sangat jujur, cerdas, dan mencintai keadilan bagi seluruh rakyat.",
        "cues": [
            {"keyword": "keadilan", "cueType": "magic", "sfxKey": "sfx_timun_emas", "caption": "Cahaya Keadilan Tanah Bugis ✨"}
        ],
    },
    {
        "id": "nene-mallomo-2",
        "voice": VOICE_KAK_BIMA,
        "text": "Setiap kali warga datang meminta nasihat, Nene Mallomo selalu mendengarkan dengan tenang. \"Aturan dan kejujuran berlaku sama bagi siapa saja tanpa pengecualian,\" ucapnya dengan suara berwibawa.",
        "cues": [
            {"keyword": "kejujuran", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Prinsip Teguh Nene Mallomo ✨"}
        ],
    },
    {
        "id": "nene-mallomo-3",
        "voice": VOICE_KAK_BIMA,
        "text": "Suatu pagi terjadi perselisihan di desa karena alat bajak sawah milik seorang petani hilang diambil tanpa izin. Warga segera berkumpul di balai desa memohon Nene Mallomo mencari kebenaran dengan adil.",
        "cues": [
            {"keyword": "sawah", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Semilir Angin Sawah Sidenreng 🌾"}
        ],
    },
    {
        "id": "nene-mallomo-4",
        "voice": VOICE_KAK_BIMA,
        "text": "Setelah diselidiki dengan teliti dan jujur, betapa terkejutnya semua orang saat mengetahui pelaku yang khilaf itu ternyata adalah putra Nene Mallomo sendiri! Seluruh balai pertemuan mendadak hening.",
        "cues": [
            {"keyword": "hening", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Keheningan Balai Pertemuan ✨"}
        ],
    },
    {
        "id": "nene-mallomo-5",
        "voice": VOICE_KAK_BIMA,
        "text": "Meski hatinya terasa berat sebagai seorang ayah, Nene Mallomo tetap menjatuhkan sanksi yang adil sesuai aturan demi menjaga kejujuran, kepercayaan, dan kedamaian seluruh masyarakat.",
        "cues": [
            {"keyword": "adil", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Timbangan Keadilan Jujur ⚖️"}
        ],
    },
    {
        "id": "nene-mallomo-6",
        "voice": VOICE_KAK_BIMA,
        "text": "Putranya menyadari kekhilafannya dan meminta maaf dengan tulus. Sikap tegas dan jujur Nene Mallomo membuat negeri Sidenreng hidup rukun, aman, serta dikenang sepanjang masa sebagai teladan kejujuran dari Tanah Bugis.",
        "cues": [
            {"keyword": "teladan", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Bintang Teladan Tanah Bugis ⭐"}
        ],
    },

    # ==========================================================
    # 7. LEGENDA BURUNG CENDRAWASIH (8 Halaman — Bunda Sari)
    # ==========================================================
    {
        "id": "cendrawasih-papua-1",
        "voice": VOICE_BUNDA_SARI,
        "text": "Di pegunungan hijau Tanah Papua yang sejuk dan berselimut embun pagi, hiduplah seorang anak laki-laki berhati lembut bernama Kweiya bersama ibu dan adik-adik tirinya.",
        "cues": [
            {"keyword": "pegunungan", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Angin Sejuk Pegunungan Papua 🍃"}
        ],
    },
    {
        "id": "cendrawasih-papua-2",
        "voice": VOICE_BUNDA_SARI,
        "text": "Kweiya sangat rajin membantu ibunya berkebun di lereng bukit dan memintal serat kulit kayu menjadi benang halus yang kuat serta berkilau indah.",
        "cues": [
            {"keyword": "benang", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Gulungan Benang Pintalan Kweiya ✨"}
        ],
    },
    {
        "id": "cendrawasih-papua-3",
        "voice": VOICE_BUNDA_SARI,
        "text": "Namun melihat Kweiya yang selalu ramah dan disayangi ibunya, adik-adik tirinya sering merasa iri. Suatu siang mereka mengajak Kweiya masuk jauh ke dalam hutan lebat untuk mencari buah.",
        "cues": [
            {"keyword": "hutan", "cueType": "vines", "sfxKey": "sfx_sapaan_kancil", "caption": "Desiran Daun Hutan Tropis 🌿"}
        ],
    },
    {
        "id": "cendrawasih-papua-4",
        "voice": VOICE_BUNDA_SARI,
        "text": "Saat matahari mulai condong ke barat, Kweiya ditinggalkan sendirian hingga tersesat. Alih-alih marah, Kweiya duduk tenang di bawah cahaya kunang-kunang sambil berdoa agar keluarganya selalu selamat dan rukun.",
        "cues": [
            {"keyword": "berdoa", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Kunang-Kunang & Doa Lembut ✨"}
        ],
    },
    {
        "id": "cendrawasih-papua-5",
        "voice": VOICE_BUNDA_SARI,
        "text": "Kweiya teringat gulungan benang pintalan yang ia simpan rapi di tas nokennya. Dengan sabar ia merangkai lalu menyelipkan serat-serat halus itu ke bawah kedua lengannya.",
        "cues": [
            {"keyword": "serat", "cueType": "magic", "sfxKey": "sfx_labu_ajaib", "caption": "Serat Benang Bercahaya ✨"}
        ],
    },
    {
        "id": "cendrawasih-papua-6",
        "voice": VOICE_BUNDA_SARI,
        "text": "Seketika keajaiban indah terjadi! Cahaya keemasan menyelimuti tubuh Kweiya, lalu tumbuhlah sayap-sayap anggun berbulu kuning keemasan dan merah menyala yang berkilau menawan!",
        "cues": [
            {"keyword": "sayap", "cueType": "feathers", "sfxKey": "sfx_timun_emas", "caption": "Kilau Sayap Emas Cendrawasih ✨"}
        ],
    },
    {
        "id": "cendrawasih-papua-7",
        "voice": VOICE_BUNDA_SARI,
        "text": "Dengan kepakan sayap lembut dan nyanyian merdu, Kweiya menjelma menjadi Burung Cendrawasih yang anggun lalu terbang melayang bebas menyapa ibunya dari langit biru Papua!",
        "cues": [
            {"keyword": "nyanyian", "cueType": "feathers", "sfxKey": "sfx_sapaan_kancil", "caption": "Nyanyian Merdu Cendrawasih 🎶"}
        ],
    },
    {
        "id": "cendrawasih-papua-8",
        "voice": VOICE_BUNDA_SARI,
        "text": "Masyarakat Tanah Papua menyebutnya Burung Surga yang menjaga hutan dengan penuh damai—lambang ketulusan hati, kasih sayang, dan keindahan yang lahir dari jiwa pemaaf.",
        "cues": [
            {"keyword": "Surga", "cueType": "stars", "sfxKey": "sfx_timun_emas", "caption": "Burung Surga Tanah Papua ⭐"}
        ],
    },
]


def clean_word(s: str) -> str:
    return re.sub(r"[^a-z0-9à-ÿ]", "", s.lower())


def align_word_boundaries(text: str, wb_events: list[dict], total_ms: int, cues: list[dict]) -> list[dict]:
    raw_tokens = re.findall(r"\S+\s*", text)
    if not raw_tokens:
        return []

    # Flatten WordBoundary events into (clean_text, startMs, endMs)
    wb_clean = [
        (clean_word(e["word"]), e["startMs"], e["endMs"])
        for e in wb_events
        if clean_word(e["word"])
    ]

    token_timings: list[tuple[int, int] | None] = [None] * len(raw_tokens)
    wb_idx = 0

    for i, tok in enumerate(raw_tokens):
        parts = [clean_word(p) for p in re.findall(r"[A-Za-z0-9À-ÿ]+", tok)]
        parts = [p for p in parts if p]
        if not parts:
            continue

        matched_start = None
        matched_end = None
        cursor = wb_idx
        matched_all = True

        for part in parts:
            found_at = None
            # Look ahead slightly to stay resilient to minor TTS tokenization differences
            for look in range(cursor, min(len(wb_clean), cursor + 4)):
                wb_w = wb_clean[look][0]
                if wb_w == part or part.startswith(wb_w) or wb_w.startswith(part):
                    found_at = look
                    break
            if found_at is None:
                matched_all = False
                break
            if matched_start is None:
                matched_start = wb_clean[found_at][1]
            matched_end = wb_clean[found_at][2]
            cursor = found_at + 1

        if matched_all and matched_start is not None and matched_end is not None:
            token_timings[i] = (matched_start, matched_end)
            wb_idx = cursor

    # Interpolate any unmatched tokens cleanly between neighboring anchors
    for i in range(len(raw_tokens)):
        if token_timings[i] is not None:
            continue
        prev_end = 100
        for p in range(i - 1, -1, -1):
            if token_timings[p] is not None:
                prev_end = token_timings[p][1]
                break
        next_start = max(prev_end + 120, total_ms - 150)
        next_idx = len(raw_tokens)
        for n in range(i + 1, len(raw_tokens)):
            if token_timings[n] is not None:
                next_start = token_timings[n][0]
                next_idx = n
                break
        gap_count = max(1, next_idx - i)
        step = max(60, (next_start - prev_end) // gap_count)
        token_timings[i] = (prev_end, min(total_ms, prev_end + step))

    # Build final segment list and attach keyword cues precisely
    segments = []
    used_cues = set()
    for i, tok in enumerate(raw_tokens):
        start_ms, end_ms = token_timings[i]
        # Extend end_ms slightly to next token start so highlight never flickers off mid-sentence
        if i + 1 < len(raw_tokens) and token_timings[i + 1] is not None:
            next_s = token_timings[i + 1][0]
            if next_s > end_ms:
                end_ms = next_s
        else:
            end_ms = max(end_ms, total_ms)

        seg: dict = {
            "text": tok,
            "startMs": int(start_ms),
            "endMs": int(end_ms),
        }

        tok_lower = tok.lower()
        for ci, cue in enumerate(cues):
            if ci in used_cues:
                continue
            if cue["keyword"].lower() in tok_lower:
                seg["autoSfxKey"] = cue["sfxKey"]
                seg["autoCue"] = {
                    "cueType": cue["cueType"],
                    "sfxKey": cue["sfxKey"],
                    "caption": cue["caption"],
                }
                used_cues.add(ci)
                break

        segments.append(seg)

    # Guarantee every configured cue triggers even if a keyword variant didn't match
    if len(used_cues) < len(cues) and segments:
        mid = len(segments) // 2
        for ci, cue in enumerate(cues):
            if ci in used_cues:
                continue
            target_idx = min(len(segments) - 1, mid + ci * 3)
            segments[target_idx]["autoSfxKey"] = cue["sfxKey"]
            segments[target_idx]["autoCue"] = {
                "cueType": cue["cueType"],
                "sfxKey": cue["sfxKey"],
                "caption": cue["caption"],
            }

    return segments


async def generate_one(sem: asyncio.Semaphore, page: dict) -> tuple[str, dict]:
    async with sem:
        page_id = page["id"]
        mp3_path = os.path.join(MP3_DIR, f"{page_id}.mp3")
        wb_events = []

        for attempt in range(3):
            try:
                wb_events = []
                comm = edge_tts.Communicate(
                    page["text"],
                    page["voice"],
                    rate="-8%",
                    boundary="WordBoundary",
                )
                with open(mp3_path, "wb") as f:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            start_ms = int(chunk["offset"] / 10000)
                            dur_ms = int(chunk["duration"] / 10000)
                            wb_events.append(
                                {
                                    "word": chunk["text"],
                                    "startMs": start_ms,
                                    "endMs": start_ms + dur_ms,
                                }
                            )
                break
            except Exception as exc:
                if attempt == 2:
                    raise RuntimeError(f"Failed generating {page_id}: {exc}") from exc
                await asyncio.sleep(1.5 * (attempt + 1))

        audio = MP3(mp3_path)
        total_ms = int(audio.info.length * 1000)
        segments = align_word_boundaries(
            page["text"], wb_events, total_ms, page.get("cues", [])
        )
        print(f"[OK] {page_id}: {total_ms}ms, {len(segments)} words, {len(wb_events)} neural boundaries")
        return page_id, {
            "narrationAudioKey": page_id.replace("-", "_"),
            "durationMs": total_ms,
            "segments": segments,
        }


async def main():
    sem = asyncio.Semaphore(4)
    tasks = [generate_one(sem, p) for p in PAGES]
    results = await asyncio.gather(*tasks)

    # Preserve exact page order in JSON
    by_id = dict(results)
    ordered = {p["id"]: by_id[p["id"]] for p in PAGES}
    with open(SEGMENTS_PATH, "w", encoding="utf-8") as f:
        json.dump(ordered, f, indent=2, ensure_ascii=False)

    cue_count = sum(
        1
        for entry in ordered.values()
        for seg in entry["segments"]
        if "autoCue" in seg
    )
    print(f"DONE_ALL: {len(ordered)} pages, {cue_count} synced autoCues written to generated_segments.json")


if __name__ == "__main__":
    asyncio.run(main())
