import asyncio
import json
import os
import edge_tts

# Gunakan os.path.join agar pemisah folder sesuai dengan Windows (\)
OUTPUT_DIR = r"C:\narration_out"
os.makedirs(OUTPUT_DIR, exist_ok=True)

VOICE_KAK_BIMA = "id-ID-ArdiNeural"
VOICE_BUNDA_SARI = "id-ID-GadisNeural"

# Daftar lengkap 37 slide dari SEED_STORY_PAGES
PAGES = [
    # 1. TIMUN MAS (Kak Bima)
    {"id": "timun-mas-1", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Dahulu kala di sebuah desa yang asri di Jawa Tengah, hiduplah seorang janda baik hati bernama Mbok Srini. Setiap hari ia berdoa agar dikaruniai seorang anak untuk menemani hari-harinya."},
    {"id": "timun-mas-2", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Suatu malam raksasa hijau bernama Buto Ijo muncul dan memberi Mbok Srini biji mentimun ajaib. Namun ada satu syarat: saat anak itu berusia enam belas tahun, ia harus diserahkan kepada Buto Ijo."},
    {"id": "timun-mas-3", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Dua minggu kemudian, di antara tanaman hijau tumbuh sebutir mentimun besar berwarna emas berkilau. Saat dibelah dengan hati-hati, lahirlah bayi perempuan cantik yang diberi nama Timun Mas."},
    {"id": "timun-mas-4", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Timun Mas tumbuh menjadi gadis yang cerdas dan penyayang. Ketika waktu perjanjian tiba, Mbok Srini meminta bantuan seorang pertapa bijak di gunung yang membekali Timun Mas empat bungkusan sakti."},
    {"id": "timun-mas-5", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Buto Ijo marah besar dan mengejar Timun Mas masuk ke hutan. Timun Mas segera menaburkan bungkusan pertama berisi biji mentimun yang seketika tumbuh menjadi ladang sulur berduri lebat!"},
    {"id": "timun-mas-6", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_wave", "text": "Raksasa itu berhasil lolos dan berlari kian dekat. Timun Mas pun melemparkan bungkusan jarum yang berubah menjadi hutan bambu tinggi menjulang, lalu menaburkan garam hingga tercipta lautan luas berombak kencang!"},
    {"id": "timun-mas-7", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Buto Ijo masih terus berenang mengejar. Dengan sisa keberaniannya, Timun Mas melemparkan bungkusan terakhir berisi terasi yang seketika berubah menjadi lautan lumpur panas menggelegak dan menghentikan langkah Buto Ijo."},
    {"id": "timun-mas-8", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Akhirnya Timun Mas selamat dan berlari pulang memeluk Mbok Srini dengan penuh syukur. Sejak hari itu mereka hidup tenang, damai, dan berbahagia bersama seluruh warga desa."},

    # 2. SANG KANCIL (Kak Bima)
    {"id": "sang-kancil-1", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_wave", "text": "Di tepi hutan rimba yang sejuk, Si Kancil sedang berjalan santai mencari buah segar. Di seberang sungai berair jernih terlihat pohon jambu air berbuah merah ranum."},
    {"id": "sang-kancil-2", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Namun sungai itu dijaga kawanan buaya besar yang sedang lapar. Si Kancil tidak panik; ia duduk tenang di atas batu sambil memikirkan cara terbaik untuk menyeberang."},
    {"id": "sang-kancil-3", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Dengan suara lantang dan ramah, Si Kancil berseru bahwa ia membawa pesan dari Raja Hutan untuk menghitung jumlah seluruh buaya agar pembagian daging pesta hutan merata."},
    {"id": "sang-kancil-4", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_wave", "text": "Para buaya pun berbaris rapi membentuk jembatan panjang dari tepi ke tepi sungai. Satu per satu Si Kancil melompat lincah di atas punggung mereka sambil menghitung lantang."},
    {"id": "sang-kancil-5", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Setibanya di seberang dengan selamat, Si Kancil berterima kasih dengan sopan dan mengingatkan para buaya agar selalu berpikir cermat serta tidak mudah terbujuk janji manis."},

    # 3. DANAU TOBA (Bunda Sari)
    {"id": "danau-toba-1", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Di lembah hijau yang subur di Sumatera Utara, seorang petani muda bernama Toba memancing seekor ikan mas besar bersisik keemasan yang berkilau indah."},
    {"id": "danau-toba-2", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Betapa terkejutnya Toba ketika ikan mas itu berbicara dan berubah menjadi seorang putri jelita. Ia bersedia menjadi istri Toba dengan satu syarat: rahasia asal-usulnya tidak boleh diceritakan kepada siapa pun."},
    {"id": "danau-toba-3", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Mereka hidup bahagia dan dikaruniai seorang putra lincah bernama Samosir. Suatu siang Samosir diminta ibunya mengantar bekal makanan untuk ayahnya yang sedang bekerja di ladang."},
    {"id": "danau-toba-4", "voice": VOICE_BUNDA_SARI, "autoSfx": None, "text": "Di tengah perjalanan Samosir merasa sangat lapar dan memakan sebagian bekal itu. Ketika tiba di ladang, Toba yang kelelahan kehilangan kesabaran dan melanggar janjinya di hadapan Samosir."},
    {"id": "danau-toba-5", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_wave", "text": "Samosir berlari pulang sambil menangis mengadukan ucapan ayahnya. Sang ibu sangat bersedih karena janji suci telah diingkari, lalu meminta Samosir segera naik ke puncak bukit tertinggi."},
    {"id": "danau-toba-6", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_wave", "text": "Hujan deras turun menggenangi seluruh lembah hingga terbentuk danau luas yang kini dikenal sebagai Danau Toba dengan Pulau Samosir di tengahnya—pengingat untuk selalu menjaga janji dan kesabaran."},

    # 4. BAWANG MERAH & BAWANG PUTIH (Bunda Sari)
    {"id": "bawang-merah-1", "voice": VOICE_BUNDA_SARI, "autoSfx": None, "text": "Bawang Putih adalah gadis rajin dan lembut tutur katanya yang tinggal bersama ibu tiri serta saudara tirinya, Bawang Merah, di sebuah desa yang asri di Riau."},
    {"id": "bawang-merah-2", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_wave", "text": "Suatu hari kain kesayangan ibu tirinya hanyut terbawa arus sungai. Bawang Putih menyusuri tepi sungai dengan sabar hingga bertemu seorang nenek baik hati yang menyimpan kain tersebut."},
    {"id": "bawang-merah-3", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Selama seminggu Bawang Putih membantu pekerjaan sang nenek dengan tulus tanpa mengeluh. Sebelum pulang, nenek memberinya hadiah sebuah labu kecil berisi perhiasan berkilau."},
    {"id": "bawang-merah-4", "voice": VOICE_BUNDA_SARI, "autoSfx": None, "text": "Melihat hadiah itu, Bawang Merah dan ibunya ingin mendapatkan hal serupa dengan cara berpura-pura baik dan memilih labu terbesar tanpa mau membantu pekerjaan sang nenek."},
    {"id": "bawang-merah-5", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Ternyata labu besar itu hanya berisi hewan-hewan hutan yang membuat mereka jera. Sejak hari itu mereka menyadari bahwa ketulusan dan kerendahan hati selalu mendatangkan berkah."},

    # 5. PESUT MAHAKAM (Bunda Sari)
    {"id": "pesut-mahakam-1", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_wave", "text": "Di tepi Sungai Mahakam, Kalimantan Timur, hiduplah sepasang kakak beradik yang ceria. Suatu hari sang ayah berpesan agar mereka tidak menyentuh bubur panas yang baru dimasak sebelum dingin."},
    {"id": "pesut-mahakam-2", "voice": VOICE_BUNDA_SARI, "autoSfx": None, "text": "Karena tidak sabar menahan lapar, kedua anak itu memakan bubur yang masih sangat panas. Mulut dan tubuh mereka terasa kepanasan hingga mereka berlari mencari air dingin."},
    {"id": "pesut-mahakam-3", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_wave", "text": "Mereka langsung melompat masuk ke dalam Sungai Mahakam yang sejuk. Keajaiban pun terjadi: tubuh keduanya perlahan berubah menjadi ikan besar bersirip lembut yang menyemburkan air dari kepalanya."},
    {"id": "pesut-mahakam-4", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Sejak saat itu masyarakat mengenal satwa ramah tersebut sebagai Pesut Mahakam, pengingat agar kita selalu bersabar dan mematuhi nasihat baik dari orang tua."},

    # 6. NENE MALLOMO (Kak Bima)
    {"id": "nene-mallomo-1", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Di Kerajaan Sidenreng, Sulawesi Selatan, hidup seorang penasihat raja bernama Nene Mallomo yang terkenal sangat jujur, cerdas, dan mencintai keadilan bagi seluruh rakyat."},
    {"id": "nene-mallomo-2", "voice": VOICE_KAK_BIMA, "autoSfx": None, "text": "Suatu hari terjadi perselisihan di desa karena ada warga yang mengambil alat bajak sawah milik tetangganya tanpa izin. Nene Mallomo menegaskan bahwa aturan berlaku sama bagi siapa saja tanpa pengecualian."},
    {"id": "nene-mallomo-3", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Ternyata pelaku pelanggaran itu adalah putranya sendiri yang khilaf. Meski hatinya berat, Nene Mallomo tetap menjatuhkan sanksi yang adil demi menjaga kejujuran dan kepercayaan masyarakat."},
    {"id": "nene-mallomo-4", "voice": VOICE_KAK_BIMA, "autoSfx": "sfx_chime", "text": "Sikap tegas dan jujur Nene Mallomo membuat negeri Sidenreng hidup rukun, aman, dan sejahtera. Namanya dikenang sepanjang masa sebagai teladan kejujuran dari Tanah Bugis."},

    # 7. BURUNG CENDRAWASIH (Bunda Sari)
    {"id": "cendrawasih-papua-1", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Di pegunungan hijau Tanah Papua yang sejuk, hiduplah seorang anak laki-laki berhati lembut bernama Kweiya bersama ibu dan adik-adik tirinya."},
    {"id": "cendrawasih-papua-2", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Kweiya sangat rajin membantu ibunya berkebun dan memintal serat kulit kayu. Namun adik-adik tirinya sering merasa iri melihat Kweiya disayangi ibunya."},
    {"id": "cendrawasih-papua-3", "voice": VOICE_BUNDA_SARI, "autoSfx": None, "text": "Suatu hari Kweiya tersesat di hutan lebat akibat ulah saudara-saudaranya. Alih-alih marah, Kweiya tetap berdoa agar keluarganya selalu selamat dan rukun."},
    {"id": "cendrawasih-papua-4", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Dengan sisa benang pintalan yang ia bawa, Kweiya menyelipkan serat-serat itu ke bawah lengannya. Keajaiban pun terjadi: tumbuhlah sayap-sayap indah berwarna kuning keemasan dan merah menyala!"},
    {"id": "cendrawasih-papua-5", "voice": VOICE_BUNDA_SARI, "autoSfx": "sfx_chime", "text": "Kweiya menjelma menjadi Burung Cendrawasih yang anggun dan terbang bebas menjaga hutan Papua. Masyarakat menyebutnya Burung Surga sebagai lambang ketulusan hati."},
]

async def generate_all():
    ts_output = {}

    for page in PAGES:
        page_id = page["id"]
        mp3_path = os.path.join(OUTPUT_DIR, f"{page_id}.mp3")
        print(f"Membuat {mp3_path}...")

        communicate = edge_tts.Communicate(page["text"], page["voice"], rate="-10%")
        word_events = []

        with open(mp3_path, "wb") as audio_file:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_file.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    # Konversi dari 100-nanosecond ke milidetik
                    start_ms = int(chunk["offset"] / 10000)
                    duration_ms = int(chunk["duration"] / 10000)
                    word_events.append({
                        "word": chunk["text"],
                        "startMs": start_ms,
                        "endMs": start_ms + duration_ms
                    })

        # Kelompokkan kata menjadi 3-4 segmen frasa agar highlight kuning rapi
        segments = []
        if word_events:
            chunk_size = max(1, len(word_events) // 3)
            for i in range(0, len(word_events), chunk_size):
                group = word_events[i:i + chunk_size]
                seg_text = " ".join(w["word"] for w in group) + " "
                seg_obj = {
                    "text": seg_text,
                    "startMs": group[0]["startMs"],
                    "endMs": group[-1]["endMs"] + 250,
                }
                # Pasang autoSfxKey di segmen tengah/akhir tempat aksi terjadi
                if page["autoSfx"] and i > 0 and "autoSfxKey" not in str(segments):
                    seg_obj["autoSfxKey"] = page["autoSfx"]
                segments.append(seg_obj)

        ts_output[page_id] = {
            "narrationAudioKey": page_id.replace("-", "_"),
            "segments": segments
        }

    # Simpan hasil mapping timestamp ke file JSON agar mudah di-copy
    with open("generated_segments.json", "w", encoding="utf-8") as f:
        json.dump(ts_output, f, indent=2, ensure_ascii=False)

    print("\nSelesai! Semua 37 MP3 ada di folder 'assets/audio/narration/'")
    print("Data timestamp tersimpan di 'generated_segments.json'")

if __name__ == "__main__":
    asyncio.run(generate_all())