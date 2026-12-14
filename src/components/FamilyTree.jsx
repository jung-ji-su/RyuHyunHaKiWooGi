import { Dialog, Box, Typography, Button } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { walkSprite, dressedSprite, stageSprite, PIXEL_IMG } from '../lib/pixelSprites';
import { petsOf, outfitOf, babyOutfitOf, isBaby, genderOf, growOf, GROW_AT, GROW_FULL, petStageOf } from '../lib/hamsterEconomy';
import { furOf, furName, parentFurOf, PATTERN_LABEL, GROW_NAMES } from '../lib/hamsterFur';

// 우리 햄찌 가계도(2026-12-08) — 가족 액자를 누르거나 도구줄 [👪 가족]으로 연다. 읽기만 한다(저장 없음).
// 윗줄 = 두 메인 햄찌(엄마·아빠), 아래 = 섹수하기로 태어난 아기들(두 사람 집 모두), 맨 아래 = 입양한 햄찌.
// 아기 카드: 털색(엄마색 + 아빠색 → 아기색, 무늬), 성장 단계와 다음 단계까지 점수, 사는 집, 태어난 날.
const FONT = '"Galmuri11","Gulim","굴림","Dotum","돋움","Noto Sans KR",sans-serif';
const bob = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}`;
const beat = keyframes`0%,100%{transform:scale(1)}40%{transform:scale(1.25)}`;
const stageForPts = (pts) => { let st = 1; for (let k = 2; k < GROW_AT.length; k++) if (pts >= GROW_AT[k]) st = k; return st; };

function Sprite({ src, size, delay = 0 }) {
  if (!src) return <Box sx={{ width: size, height: size }} />;
  return <Box component="img" src={src} alt="" sx={{ ...PIXEL_IMG, width: size, height: size, animation: `${bob} 2.4s ${delay}s ease-in-out infinite`, '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }} />;
}
const Dot = ({ c, label }) => (
  <Box component="span" title={label} sx={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', bgcolor: c, border: '1.5px solid #3a2618', verticalAlign: '-2px' }} />
);

function ParentCard({ name, data, stages }) {
  const idx = Math.max(0, Math.min(data?.stage ?? 0, stages.length - 1));
  const st = stages[Math.max(1, idx)].name;
  const src = idx <= 0 ? stageSprite('아기햄찌') : dressedSprite(st, outfitOf(data), false, null) || stageSprite(st);
  const fur = parentFurOf(data);
  return (
    <Box sx={{ flex: 1, textAlign: 'center', bgcolor: '#fff', border: '2px solid #f3c6d4', borderRadius: '14px', py: 1, px: 0.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}><Sprite src={src} size={64} /></Box>
      <Typography sx={{ fontFamily: FONT, fontSize: '0.82rem', fontWeight: 700, color: '#4a3228' }}>{name}네 햄찌</Typography>
      <Typography sx={{ fontFamily: FONT, fontSize: '0.68rem', color: '#8a6b5c' }}>{stages[idx].name} · <Dot c={fur} /> {furName(fur)}</Typography>
    </Box>
  );
}

function KidCard({ p, home, mainStage, stages, outfit, i }) {
  const fur = furOf(p), g = genderOf(p), grow = growOf(p);
  const gs = isBaby(p) ? stageForPts(grow.pts) : 5;
  const shownStage = Math.max(1, petStageOf(p, mainStage) || 1);
  const name = stages[Math.min(shownStage, stages.length - 1)].name;
  const src = (outfit && dressedSprite(name, outfit, false, null, null, fur)) || walkSprite(name, false, 0, null, fur);
  const next = GROW_AT.slice(2).find((v) => v > grow.pts);
  const prev = [...GROW_AT].reverse().find((v) => v <= grow.pts) ?? 0;
  const pct = !isBaby(p) || next == null ? 1 : (grow.pts - prev) / (next - prev);
  const capped = isBaby(p) && petStageOf(p, mainStage) < stageForPts(grow.pts);
  return (
    <Box sx={{ bgcolor: '#fff', border: '2px solid #cfe3f5', borderRadius: '14px', p: 0.9, textAlign: 'center', position: 'relative' }}>
      {g && <Box sx={{ position: 'absolute', top: 6, right: 6, fontSize: '0.62rem', fontFamily: FONT, color: '#fff', bgcolor: g.color, borderRadius: '8px', px: 0.6, lineHeight: '16px' }}>{g.label}</Box>}
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', height: 58 }}><Sprite src={src} size={Math.round(40 + 16 * Math.min(1, grow.pts / GROW_FULL))} delay={i * 0.3} /></Box>
      <Typography sx={{ fontFamily: FONT, fontSize: '0.84rem', fontWeight: 700, color: '#4a3228', mt: 0.3 }}>{p.naming ? '이름 짓는 중' : p.name}</Typography>
      {isBaby(p) && <>
        <Typography sx={{ fontFamily: FONT, fontSize: '0.68rem', color: '#5d7fa3' }}>{GROW_NAMES[gs]}{next != null ? ` · 다음까지 ${next - grow.pts}점` : ' · 다 컸어요!'}</Typography>
        <Box sx={{ height: 6, bgcolor: '#e6eef6', borderRadius: 3, mt: 0.4, overflow: 'hidden' }}><Box sx={{ height: '100%', width: `${Math.round(pct * 100)}%`, bgcolor: '#7fb6e6', borderRadius: 3 }} /></Box>
        {capped && <Typography sx={{ fontFamily: FONT, fontSize: '0.6rem', color: '#b07a2a', mt: 0.3 }}>엄마·아빠보다 클 순 없어요</Typography>}
      </>}
      {fur && <Typography sx={{ fontFamily: FONT, fontSize: '0.66rem', color: '#8a6b5c', mt: 0.4 }}>
        {fur.from ? <><Dot c={fur.from[0]} /> + <Dot c={fur.from[1]} /> → </> : null}<Dot c={fur.c} /> {furName(fur.c)}{fur.p ? ` · ${PATTERN_LABEL[fur.p]}` : ''}
      </Typography>}
      <Typography sx={{ fontFamily: FONT, fontSize: '0.6rem', color: '#a08f86', mt: 0.3 }}>{home}네 집{p.adoptedAt ? ` · ${p.adoptedAt.slice(5).replace('-', '/')} ${p.born ? '태어남' : '입양'}` : ''}</Typography>
    </Box>
  );
}

const SHEET = { borderRadius: '20px', bgcolor: '#fff8f1', backgroundImage: 'radial-gradient(#f6e3d6 1px, transparent 1px)', backgroundSize: '14px 14px' };

export default function FamilyTree({ open, onClose, a, b, stages, embed = false }) {
  // a, b = { name, data } (a = 지금 보는 홈피 주인)
  const list = [a, b].filter((x) => x?.data);
  const born = list.flatMap((x) => petsOf(x.data).filter((p) => p.born).map((p) => ({ p, home: x.name, x }))).sort((m, n) => String(m.p.adoptedAt).localeCompare(String(n.p.adoptedAt)));
  const adopted = list.flatMap((x) => petsOf(x.data).filter((p) => !p.born).map((p) => ({ p, home: x.name, x })));
  const card = (k, i) => <KidCard key={k.p.id} p={k.p} home={k.home} mainStage={k.x.data.stage ?? 0} stages={stages} outfit={babyOutfitOf(k.x.data)} i={i} />;
  const body = (
      <>
        <Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '1.05rem', color: '#4a3228', textAlign: 'center', mb: 1.5 }}>🌳 우리 햄찌 가계도</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <ParentCard name={a?.name} data={a?.data} stages={stages} />
          <Box sx={{ fontSize: '1.3rem', animation: `${beat} 1.4s ease-in-out infinite`, '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}>❤️</Box>
          {b?.data ? <ParentCard name={b.name} data={b.data} stages={stages} /> : <Box sx={{ flex: 1 }} />}
        </Box>
        {/* 연결선: 가운데에서 아래로, 아기들 위로 가로선 */}
        <Box sx={{ width: 3, height: 18, bgcolor: '#e8a7b9', mx: 'auto' }} />
        {born.length ? <>
          <Box sx={{ height: 3, bgcolor: '#e8a7b9', mx: born.length > 1 ? '16%' : '49%', borderRadius: 2 }} />
          <Typography sx={{ fontFamily: FONT, fontSize: '0.74rem', color: '#b0667c', textAlign: 'center', my: 0.8 }}>👶 우리 아기 {born.length}마리</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1 }}>{born.map(card)}</Box>
        </> : (
          <Box sx={{ textAlign: 'center', bgcolor: '#fff', border: '2px dashed #f3c6d4', borderRadius: '14px', p: 1.6 }}>
            <Typography sx={{ fontFamily: FONT, fontSize: '0.8rem', color: '#8a6b5c' }}>아직 아기가 없어요.<br />침대에서 섹수하기를 해 보세요 💞<br /><Box component="span" sx={{ fontSize: '0.68rem' }}>아기는 엄마·아빠 털색을 섞어서 태어나요</Box></Typography>
          </Box>
        )}
        {adopted.length > 0 && <>
          <Typography sx={{ fontFamily: FONT, fontSize: '0.74rem', color: '#5d7fa3', textAlign: 'center', mt: 1.6, mb: 0.8 }}>🏠 입양 가족</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 1 }}>{adopted.map(card)}</Box>
        </>}
        <Typography sx={{ fontFamily: FONT, fontSize: '0.62rem', color: '#a08f86', textAlign: 'center', mt: 1.4 }}>아기는 들어온 날마다 +1, 분유를 먹으면 +1점씩 자라요 · 갓난이 → 꼬마(3) → 어린이(7) → 청소년(14) → 어른(28)</Typography>
      </>
  );
  if (embed) return (   // 기타 창(EtcDialog)의 탭 안에 들어갈 때 — 액자 종이 느낌은 그대로
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
      <Box sx={{ p: 2, ...SHEET }}>{body}</Box>
    </Box>
  );
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { ...SHEET, maxHeight: '88vh' } }}>
      <Box sx={{ p: 2, overflowY: 'auto' }}>
        {body}
        <Button fullWidth onClick={onClose} sx={{ mt: 1.2, fontFamily: FONT, borderRadius: '12px', minHeight: 44, color: '#4a3228', bgcolor: '#fde3ea', '&:hover': { bgcolor: '#f9d2de' } }}>닫기</Button>
      </Box>
    </Dialog>
  );
}
