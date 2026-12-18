import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://kabifmrdpfhxqpxcbjlo.supabase.co';
const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_N8pntzCY_laZScu9u0zkVQ_bTScD_Qv';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin.dongengnusantara@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminDongeng2026!';

const ROOT = path.resolve(import.meta.dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio');
const NARRATION_DIR = path.join(AUDIO_DIR, 'narration');
const IMAGES_DIR = path.join(ROOT, 'assets', 'images');
const BUCKET = 'story-media';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const AUDIO_LABELS = {
  bgm_timun_mas: ['bgm', 'BGM Gamelan Jawa (Timun Mas & Nene Mallomo)'],
  bgm_sang_kancil: ['bgm', 'BGM Rimba Sunda (Sang Kancil & Cendrawasih)'],
  bgm_danau_toba: ['bgm', 'BGM Danau Toba (Sumatera Utara)'],
  bgm_bawang_merah: ['bgm', 'BGM Sungai Melayu (Bawang Merah & Pesut Mahakam)'],
  lullaby_gamelan: ['lullaby', 'Lullaby Alunan Gamelan Lir-Ilir'],
  lullaby_nature: ['lullaby', 'Lullaby Gemercik Air Pegunungan'],
  sfx_chime: ['sfx', 'SFX Kilau Ajaib (Chime)'],
  sfx_wave: ['sfx', 'SFX Ombak Lautan'],
  sfx_timun_emas: ['sfx', 'SFX Kilau Mentimun Emas'],
  sfx_tabur_garam: ['sfx', 'SFX Taburan Garam'],
  sfx_lumpur_panas: ['sfx', 'SFX Lumpur Panas Menggelegak'],
  sfx_sungai: ['sfx', 'SFX Gemercik Sungai'],
  sfx_sapaan_kancil: ['sfx', 'SFX Sapaan Ceria Kancil'],
  sfx_cipratan_air: ['sfx', 'SFX Cipratan Air'],
  sfx_ikan_mas: ['sfx', 'SFX Ikan Mas Berkilau'],
  sfx_danau: ['sfx', 'SFX Riak Danau'],
  sfx_aliran_sungai: ['sfx', 'SFX Aliran Sungai Tenang'],
  sfx_labu_ajaib: ['sfx', 'SFX Labu Ajaib Berkilau'],
  sfx_burung_pagi: ['sfx', 'SFX Kicau Burung Pagi'],
  sfx_langkah_hutan: ['sfx', 'SFX Langkah & Desir Daun Hutan'],
  sfx_sulur_tumbuh: ['sfx', 'SFX Sulur Hijau Tumbuh'],
  sfx_bambu_tumbuh: ['sfx', 'SFX Hutan Bambu Menjulang'],
  sfx_hujan_lembut: ['sfx', 'SFX Gerimis Hujan Lembut'],
  sfx_uap_hangat: ['sfx', 'SFX Uap Bubur Hangat'],
  sfx_gong_bijak: ['sfx', 'SFX Gema Kenong & Gong Bijak'],
  sfx_sayap_burung: ['sfx', 'SFX Kepakan Sayap Emas Cendrawasih'],
};

const STORY_COVERS = {
  'timun-mas': { cover: 'story_timun_mas.png', bgm: 'bgm_timun_mas' },
  'sang-kancil': { cover: 'story_sang_kancil.jpg', bgm: 'bgm_sang_kancil' },
  'danau-toba': { cover: 'story_danau_toba.jpg', bgm: 'bgm_danau_toba' },
  'bawang-merah': { cover: 'story_bawang_merah.png', bgm: 'bgm_bawang_merah' },
  'pesut-mahakam': { cover: 'story_pesut_mahakam.jpg', bgm: 'bgm_bawang_merah' },
  'nene-mallomo': { cover: 'story_nene_mallomo.jpg', bgm: 'bgm_timun_mas' },
  'cendrawasih-papua': { cover: 'story_cendrawasih_papua.jpg', bgm: 'bgm_sang_kancil' },
};

const PAGE_SCENES = {
  'timun-mas': {
    1: 'reader_timun_mas_kebun.jpg',
    2: 'reader_timun_mas_hal2.jpg',
    3: 'story_timun_mas.png',
    4: 'reader_timun_mas_pertapa.jpg',
    5: 'reader_timun_mas_lari.png',
    6: 'reader_timun_mas_sulur.jpg',
    7: 'reader_timun_mas_bambu.jpg',
    8: 'reader_timun_mas_garam.png',
    9: 'reader_timun_mas_hal4.jpg',
    10: 'reader_timun_mas_hal5.jpg',
  },
  'sang-kancil': {
    1: 'reader_kancil_buaya.jpg',
    2: 'reader_kancil_buaya.jpg',
    3: 'reader_kancil_hal2_3.jpg',
    4: 'reader_kancil_hal2_3.jpg',
    5: 'story_sang_kancil.jpg',
    6: 'story_sang_kancil.jpg',
    7: 'reader_kancil_jambu.jpg',
  },
  'danau-toba': {
    1: 'story_danau_toba.jpg',
    2: 'story_danau_toba.jpg',
    3: 'reader_toba_putri.jpg',
    4: 'reader_toba_samosir.jpg',
    5: 'reader_toba_samosir.jpg',
    6: 'reader_toba_hal2_3.jpg',
    7: 'reader_toba_hal2_3.jpg',
    8: 'reader_toba_hal4.jpg',
  },
  'bawang-merah': {
    1: 'reader_bawang_desa.jpg',
    2: 'story_bawang_merah.png',
    3: 'reader_bawang_nenek.jpg',
    4: 'reader_bawang_nenek.jpg',
    5: 'reader_bawang_labu.jpg',
    6: 'reader_bawang_nenek.jpg',
    7: 'reader_bawang_desa.jpg',
  },
  'pesut-mahakam': {
    1: 'story_pesut_mahakam.jpg',
    2: 'reader_pesut_bubur.jpg',
    3: 'reader_pesut_bubur.jpg',
    4: 'story_pesut_mahakam.jpg',
    5: 'reader_pesut_lompat.jpg',
    6: 'reader_pesut_lompat.jpg',
  },
  'nene-mallomo': {
    1: 'story_nene_mallomo.jpg',
    2: 'story_nene_mallomo.jpg',
    3: 'story_nene_mallomo.jpg',
    4: 'reader_nene_mallomo_adil.jpg',
    5: 'reader_nene_mallomo_adil.jpg',
    6: 'reader_nene_mallomo_adil.jpg',
  },
  'cendrawasih-papua': {
    1: 'reader_cendrawasih_kweiya.jpg',
    2: 'reader_cendrawasih_kweiya.jpg',
    3: 'reader_cendrawasih_hutan.jpg',
    4: 'reader_cendrawasih_hutan.jpg',
    5: 'reader_cendrawasih_hutan.jpg',
    6: 'story_cendrawasih_papua.jpg',
    7: 'story_cendrawasih_papua.jpg',
    8: 'story_cendrawasih_papua.jpg',
  },
};

const PAGE_MORPHS = {
  'sang-kancil-4': 'story_sang_kancil.jpg',
  'danau-toba-7': 'reader_toba_hal4.jpg',
  'bawang-merah-6': 'reader_bawang_labu.jpg',
  'pesut-mahakam-4': 'reader_pesut_lompat.jpg',
  'nene-mallomo-6': 'story_nene_mallomo.jpg',
  'cendrawasih-papua-5': 'story_cendrawasih_papua.jpg',
};

const BEDTIME_MAP = {
  'track-gamelan': { cover: 'bedtime_gamelan.png', audio: 'lullaby_gamelan' },
  'track-nature': { cover: 'bedtime_nature.jpg', audio: 'lullaby_nature' },
  'track-kancil': { cover: 'story_sang_kancil.jpg', audio: 'lullaby_gamelan' },
  'track-papua': { cover: 'story_cendrawasih_papua.jpg', audio: 'lullaby_nature' },
};

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

async function uploadFile(localPath, storagePath) {
  const bytes = fs.readFileSync(localPath);
  const contentType = mimeFor(localPath);
  const { error } = await supabase.storage.from(BUCKET).upload(storagePath, bytes, {
    contentType,
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) {
    throw new Error(`Upload failed for ${storagePath}: ${error.message}`);
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return { url: data.publicUrl, size: bytes.length, contentType };
}

async function runPool(items, concurrency, worker) {
  const results = [];
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await worker(items[i]);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, next));
  return results;
}

async function main() {
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (authErr || !authData.session) {
    throw new Error(`Admin sign-in failed: ${authErr?.message}`);
  }
  console.log('SIGNED_IN_ADMIN=', authData.user.email);

  // 1. Upload all top-level audio files (BGM, Lullaby, SFX)
  const wavFiles = fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith('.wav'));
  const audioUrlMap = new Map();
  const audioAssetRows = [];

  await runPool(wavFiles, 4, async (file) => {
    const key = path.basename(file, '.wav');
    const [category, label] = AUDIO_LABELS[key] || ['sfx', key];
    const storagePath = `audio/${category}/${file}`;
    const uploaded = await uploadFile(path.join(AUDIO_DIR, file), storagePath);
    audioUrlMap.set(key, uploaded.url);
    audioAssetRows.push({
      key,
      category,
      label,
      storage_path: storagePath,
      public_url: uploaded.url,
      mime_type: uploaded.contentType,
      size_bytes: uploaded.size,
    });
  });
  console.log('UPLOADED_WAV_COUNT=', wavFiles.length);

  // 2. Upload all 52 narration MP3s
  const mp3Files = fs.readdirSync(NARRATION_DIR).filter((f) => f.endsWith('.mp3'));
  const narrationUrlMap = new Map();

  await runPool(mp3Files, 6, async (file) => {
    const key = path.basename(file, '.mp3');
    const storagePath = `audio/narration/${file}`;
    const uploaded = await uploadFile(path.join(NARRATION_DIR, file), storagePath);
    narrationUrlMap.set(key, uploaded.url);
    audioAssetRows.push({
      key: `narration_${key}`,
      category: 'narration',
      label: `Narasi ${key}`,
      storage_path: storagePath,
      public_url: uploaded.url,
      mime_type: uploaded.contentType,
      size_bytes: uploaded.size,
    });
  });
  console.log('UPLOADED_MP3_COUNT=', mp3Files.length);

  // Upsert all audio_assets rows in Postgres
  const { error: assetErr } = await supabase
    .from('audio_assets')
    .upsert(audioAssetRows, { onConflict: 'key' });
  if (assetErr) throw new Error(`audio_assets upsert failed: ${assetErr.message}`);
  console.log('DB_AUDIO_ASSETS_UPSERTED=', audioAssetRows.length);

  // 3. Upload all story, reader, bedtime & avatar images
  const imageFiles = fs
    .readdirSync(IMAGES_DIR)
    .filter(
      (f) =>
        (f.startsWith('story_') ||
          f.startsWith('reader_') ||
          f.startsWith('bedtime_') ||
          f.startsWith('avatar_')) &&
        (f.endsWith('.jpg') || f.endsWith('.png'))
    );
  const imageUrlMap = new Map();

  await runPool(imageFiles, 6, async (file) => {
    const storagePath = `images/${file}`;
    const uploaded = await uploadFile(path.join(IMAGES_DIR, file), storagePath);
    imageUrlMap.set(file, uploaded.url);
  });
  console.log('UPLOADED_IMAGES_COUNT=', imageFiles.length);

  // 4. Update public.stories with cover_image_url, bgm_key, bgm_audio_url
  for (const [storyId, cfg] of Object.entries(STORY_COVERS)) {
    const { error } = await supabase
      .from('stories')
      .update({
        cover_image_url: imageUrlMap.get(cfg.cover) || null,
        bgm_key: cfg.bgm,
        bgm_audio_url: audioUrlMap.get(cfg.bgm) || null,
      })
      .eq('id', storyId);
    if (error) throw new Error(`Update story ${storyId} failed: ${error.message}`);
  }
  console.log('UPDATED_STORIES_MEDIA=', Object.keys(STORY_COVERS).length);

  // 5. Update public.story_pages with image_url, cue_image_url, narration_audio_url
  let pageUpdates = 0;
  for (const [storyId, pages] of Object.entries(PAGE_SCENES)) {
    for (const [pageNumStr, imgFile] of Object.entries(pages)) {
      const pageId = `${storyId}-${pageNumStr}`;
      const morphFile = PAGE_MORPHS[pageId];
      const { error } = await supabase
        .from('story_pages')
        .update({
          image_url: imageUrlMap.get(imgFile) || null,
          cue_image_url: morphFile ? imageUrlMap.get(morphFile) || null : null,
          narration_audio_url: narrationUrlMap.get(pageId) || null,
        })
        .eq('id', pageId);
      if (error) throw new Error(`Update page ${pageId} failed: ${error.message}`);
      pageUpdates++;
    }
  }
  console.log('UPDATED_STORY_PAGES_MEDIA=', pageUpdates);

  // 6. Update public.bedtime_tracks with cover_image_url, audio_url
  for (const [trackId, cfg] of Object.entries(BEDTIME_MAP)) {
    const { error } = await supabase
      .from('bedtime_tracks')
      .update({
        cover_image_url: imageUrlMap.get(cfg.cover) || null,
        audio_url: audioUrlMap.get(cfg.audio) || null,
      })
      .eq('id', trackId);
    if (error) throw new Error(`Update track ${trackId} failed: ${error.message}`);
  }
  console.log('UPDATED_BEDTIME_TRACKS_MEDIA=', Object.keys(BEDTIME_MAP).length);

  await supabase.auth.signOut();
  console.log('ALL_SUPABASE_MEDIA_SYNC_COMPLETE=true');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
