# Dongeng Nusantara Mobile 📚✨

Aplikasi mobile interaktif berbasis **Expo (React Native)** untuk membaca cerita rakyat Nusantara bagi anak-anak, dilengkapi narasi suara otomatis, sorotan teks bergerak (*karaoke highlight*), efek suara interaktif (*auto-SFX* & *hotspot*), serta audio pengantar tidur.

- **Desain Figma:** [Dongeng Nusantara Design](https://www.figma.com/design/2fLQ6or1xTe2aolALANJx4/Dongeng.?node-id=1-103&t=KaRu7NaUYU63PAor-1)

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

*(Catatan: Seluruh file audio narasi dan timestamp sorotan kata sudah tersedia di repositori, sehingga tidak perlu menginstal Python untuk menjalankan aplikasi.)*

## Struktur Proyek

```text
├── assets/audio/
│   ├── bedtime/               # Musik latar pengantar tidur (.wav)
│   ├── narration/             # 37 file audio narasi tiap halaman cerita (.mp3)
│   └── sfx/                   # Efek suara interaktif (.wav)
├── src/
│   ├── app/                   # File-based routing (expo-router)
│   │   ├── (auth)/            # Layar masuk & daftar
│   │   ├── (drawer)/          # Beranda, Rak Buku, Favorit, Audio Tidur, Pengaturan Orang Tua
│   │   ├── reader/[id]        # Layar pembaca interaktif & sinkronisasi narasi
│   │   └── story/[id]         # Detail dongeng
│   ├── components/            # Komponen UI (StoryArtwork, Hotspot, ParentalGateModal, dll.)
│   ├── db/                    # Skema SQLite & data awal (seedData.ts)
│   ├── store/                 # State management (Zustand)
│   └── types/                 # Definisi tipe TypeScript
├── generated_segments.json    # Data timestamp highlight per kata & pemicu auto-SFX
├── generate_narration.py      # (Opsional) Skrip generator TTS suara narator
└── sync_exact_timestamps.py   # (Opsional) Skrip sinkronisasi timestamp kata dari MP3
```