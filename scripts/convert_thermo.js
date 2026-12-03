// 온도계 단계별 부리부리(나무통 돼지) 10종(2026-12-03) → 투명 WebP. convert_village.js와 같은 흐름(표시 크기 약 3배, WebP q85, 투명도 100).
// 원본은 레포 밖에 두고 경로만 인자로 받는다(1단계 → 10단계 순서).
// 실행: node scripts/convert_thermo.js <1> <2> ... <10>
//   - PNG(투명)와 JPEG(흰 배경)가 섞여 있어 전부 투명으로 통일: 가장자리와 이어진 흰 배경만 지운다(윤곽선 안쪽 흰색 — 김·수건·땀 — 은 그대로).
//     지운 곳 바로 옆의 밝은 안티에일리어싱 픽셀은 흰색을 걷어 내고 반투명으로 만들어 테두리에 흰 띠가 남지 않게 한다.
//   - 10장 모두 같은 영역으로 잘라(각자 trim하면 팔·김이 있는 단계만 작아 보임) 캐릭터 크기가 단계마다 같게 보이게 한다.
//   - 표시: 온도계 카드 칸마다 최대 약 110px → 긴 변 330px
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '..', 'src', 'assets', 'thermo');
const srcs = process.argv.slice(2);
if (srcs.length !== 10) { console.error('usage: node scripts/convert_thermo.js <1단계> ... <10단계>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const SIZE = 330;
const WHITE = 232;   // 이보다 밝은(모든 채널) 불투명 픽셀이 가장자리와 이어져 있으면 배경

async function toRGBA(src) {
  const { data, info } = await sharp(fs.readFileSync(src)).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const isBg = (i) => data[i * 4 + 3] < 10 || (data[i * 4] >= WHITE && data[i * 4 + 1] >= WHITE && data[i * 4 + 2] >= WHITE);
  // 가장자리에서 시작하는 flood fill
  const bg = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
  }
  for (let i = 0; i < W * H; i++) if (bg[i]) data[i * 4 + 3] = 0;
  // 배경과 2px 안에 있는 밝은 픽셀: 흰색 섞임을 걷어 내기(un-blend)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (bg[i] || data[i * 4 + 3] < 255) continue;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && bg[yy * W + xx]) { near = true; break; }
    }
    if (!near) continue;
    const m = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    if (m <= 170) continue;
    const a = Math.max(0.05, (255 - m) / (255 - 170));
    for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, Math.min(255, Math.round((data[i * 4 + c] - 255 * (1 - a)) / a)));
    data[i * 4 + 3] = Math.round(255 * a);
  }
  return { data, W, H };
}

(async () => {
  const imgs = [];
  for (const s of srcs) imgs.push(await toRGBA(s));
  // 10장 공통 영역(불투명 픽셀의 합집합 bbox) → 정사각형
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (const { data, W, H } of imgs) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (data[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const { W, H } = imgs[0];
  const side = Math.min(W, H, Math.max(x1 - x0, y1 - y0) + 8);
  const left = Math.max(0, Math.min(W - side, Math.round((x0 + x1 - side) / 2)));
  const top = Math.max(0, Math.min(H - side, Math.round((y0 + y1 - side) / 2)));
  console.log(`공통 영역 ${side}px @ ${left},${top}`);
  let total = 0;
  for (let k = 0; k < imgs.length; k++) {
    const { data } = imgs[k];
    const dst = path.join(OUT, `buri${k + 1}.webp`);
    await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left, top, width: side, height: side })
      .resize(SIZE, SIZE).webp({ quality: 85, alphaQuality: 100 }).toFile(dst);
    const kb = fs.statSync(dst).size / 1024; total += kb;
    console.log(`buri${k + 1}.webp: ${SIZE}x${SIZE} ${kb.toFixed(1)}KB`);
  }
  console.log(`합계 ${total.toFixed(1)}KB`);
})().catch((e) => { console.error(e); process.exit(1); });
