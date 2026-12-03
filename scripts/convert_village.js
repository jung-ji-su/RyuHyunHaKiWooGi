// 마을 사진 오브젝트(2026-12-03): 집·쳇바퀴 누끼 PNG → 투명 WebP, 톱밥 사진 → 512×512 이음새 없는 타일 WebP.
// convert_batch3.js와 같은 흐름(최대 표시 px의 약 3배로 줄이고 WebP q85, 투명도 100). 원본은 레포 밖에 두고 경로만 인자로 받는다.
// 실행: node scripts/convert_village.js <house.png> <wheel.png> <sawdust.jpg>
//   집  : 최대 표시 약 132×124(태블릿) → 긴 변 400px
//   바퀴: 최대 표시 약 102×132 → 긴 변 400px
//   톱밥: 가운데 정사각형 → 512, 비네팅(가장자리 어두움) 평탄화 → 반 칸 밀어 교차 블렌딩(이음새 제거) → 대비·채도 낮춰 햄찌가 묻히지 않게
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '..', 'src', 'assets', 'village');
const [house, wheel, sawdust] = process.argv.slice(2);
if (!house || !wheel || !sawdust) { console.error('usage: node scripts/convert_village.js <house.png> <wheel.png> <sawdust.jpg>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

async function cutout(src, name) {
  const dst = path.join(OUT, name);
  await sharp(src).rotate().trim({ threshold: 1 }).resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85, alphaQuality: 100 }).toFile(dst);
  const m = await sharp(dst).metadata();
  console.log(`${name}: ${m.width}x${m.height} ${(fs.statSync(dst).size / 1024).toFixed(1)}KB`);
}

async function tile(src, name) {
  const N = 512;
  const meta = await sharp(src).metadata(), side = Math.min(meta.width, meta.height);
  const base = await sharp(src).rotate().extract({ left: Math.floor((meta.width - side) / 2), top: Math.floor((meta.height - side) / 2), width: side, height: side })
    .resize(N, N).removeAlpha().raw().toBuffer();
  // 1) 비네팅 평탄화: 크게 흐린 밝기로 나눠 전체 밝기를 고르게
  const blur = await sharp(base, { raw: { width: N, height: N, channels: 3 } }).blur(70).raw().toBuffer();
  const mean = [0, 1, 2].map((c) => { let s = 0; for (let i = c; i < base.length; i += 3) s += base[i]; return s / (N * N); });
  const flat = Buffer.alloc(base.length);
  for (let i = 0; i < base.length; i++) flat[i] = Math.max(0, Math.min(255, base[i] * (mean[i % 3] / Math.max(1, blur[i]))));
  // 2) 반 칸 민 그림(rolled)은 바깥 경계가 이어진다. 가장자리는 rolled, 가운데는 원본을 쓰도록 부드럽게 섞는다.
  const H = N / 2, out = Buffer.alloc(base.length);
  const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = 1 - Math.abs(x + 0.5 - H) / H, fy = 1 - Math.abs(y + 0.5 - H) / H;   // 가운데 1, 가장자리 0
    const m = sm((Math.min(fx, fy) - 0.06) / 0.34);
    const rx = (x + H) % N, ry = (y + H) % N;
    for (let c = 0; c < 3; c++) out[(y * N + x) * 3 + c] = Math.round(flat[(y * N + x) * 3 + c] * m + flat[(ry * N + rx) * 3 + c] * (1 - m));
  }
  // 3) 톤: 대비를 줄이고(평균 쪽으로 당김) 살짝 밝게·채도 낮게 — 햄찌(실사 누끼)가 바닥에 묻히지 않게
  const dst = path.join(OUT, name);
  const mu = [0, 1, 2].map((c) => { let s = 0; for (let i = c; i < out.length; i += 3) s += out[i]; return s / (N * N); });
  const K = 0.62, LIFT = 16;   // 대비는 색마다 자기 평균 쪽으로 당겨서(회색으로 바래지 않게) 줄이고, 조금 밝게
  await sharp(out, { raw: { width: N, height: N, channels: 3 } })
    .linear([K, K, K], mu.map((m) => m * (1 - K) + LIFT)).modulate({ saturation: 0.95 })
    .webp({ quality: 80 }).toFile(dst);
  console.log(`${name}: ${N}x${N} ${(fs.statSync(dst).size / 1024).toFixed(1)}KB`);
}

(async () => {
  await cutout(house, 'house.webp');
  await cutout(wheel, 'wheel.webp');
  await tile(sawdust, 'sawdust.webp');
})().catch((e) => { console.error(e); process.exit(1); });
