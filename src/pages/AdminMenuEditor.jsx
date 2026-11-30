import { useState } from 'react';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useMenuConfig } from '../hooks/useMenuConfig';
import { NAV_CATALOG, TAB_MIN, TAB_MAX, LABEL_MAX, EMOJI_MAX, toRows, rowsToDoc, resolveRows } from '../lib/navMenu';

// 관리자 패널의 "메뉴 구성" — 하단 탭/더보기/숨김 위치, 순서(▲▼), 라벨, 이모지.
// 저장하면 appConfig/menu 한 문서가 갱신되고, 구독 중인 두 사람 화면에 바로 반영된다. (지수 전용 화면)
// 규칙상 현하도 쓸 수 있지만(규칙은 의도적으로 안 바꿈) 화면은 지수에게만 열린다.
const PLACES = [['tab', '탭'], ['drawer', '더보기'], ['hidden', '숨김']];
const card = { background: '#fff', borderRadius: 14, padding: '14px 16px', marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' };
const btn = (bg = '#555', disabled = false) => ({ padding: '8px 14px', borderRadius: 8, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, background: disabled ? '#ccc' : bg, color: '#fff', whiteSpace: 'nowrap' });
const iconBtn = (disabled) => ({ width: 32, height: 32, borderRadius: 8, border: '1px solid #ddd', background: disabled ? '#f3f3f3' : '#fff', color: disabled ? '#bbb' : '#444', cursor: disabled ? 'default' : 'pointer', fontSize: 13, padding: 0 });
const nameOf = (id) => NAV_CATALOG.find((i) => i.id === id)?.name ?? id;

export default function MenuEditor() {
  const current = useMenuConfig();
  const [draft, setDraft] = useState(null);          // null이면 현재(실시간) 구성을 그대로 보여준다
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const rows = draft ?? toRows(current);
  const dirty = draft !== null;
  const tabCount = rows.filter((r) => r.place === 'tab').length;
  const valid = tabCount >= TAB_MIN && tabCount <= TAB_MAX;
  const preview = resolveRows(rows);

  const edit = (fn) => { setMsg(''); setDraft(fn(rows.map((r) => ({ ...r })))); };
  const setPlace = (id, place) => edit((rs) => { const r = { ...rs.find((x) => x.id === id), place }; const rest = rs.filter((x) => x.id !== id); return PLACES.flatMap(([p]) => [...rest.filter((x) => x.place === p), ...(p === place ? [r] : [])]); });
  const move = (id, dir) => edit((rs) => {
    const place = rs.find((x) => x.id === id).place, idxs = rs.map((r, i) => (r.place === place ? i : -1)).filter((i) => i >= 0);
    const pos = idxs.indexOf(rs.findIndex((x) => x.id === id)), to = pos + dir;
    if (to < 0 || to >= idxs.length) return rs;
    [rs[idxs[pos]], rs[idxs[to]]] = [rs[idxs[to]], rs[idxs[pos]]];
    return rs;
  });
  const setField = (id, k, v) => edit((rs) => rs.map((r) => (r.id === id ? { ...r, [k]: v } : r)));

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try { await setDoc(doc(db, 'appConfig', 'menu'), { ...rowsToDoc(rows), updatedBy: '지수', updatedAt: serverTimestamp() }); setDraft(null); setMsg('저장했어요. 두 사람 화면에 바로 반영돼요 ✅'); }
    catch { setMsg('저장하지 못했어요. 잠시 후 다시 시도해 주세요.'); }
    setBusy(false);
  };
  const reset = async () => {
    if (busy || !window.confirm('메뉴 구성을 기본값으로 되돌릴까요?')) return;
    setBusy(true);
    try { await deleteDoc(doc(db, 'appConfig', 'menu')); setDraft(null); setMsg('기본값으로 되돌렸어요.'); }
    catch { setMsg('되돌리지 못했어요. 다시 시도해 주세요.'); }
    setBusy(false);
  };

  return (
    <div style={card}>
      <div style={{ margin: '0 0 6px', fontSize: 14, fontWeight: 700, color: '#222' }}>🧭 메뉴 구성</div>
      <div style={{ fontSize: 11, color: '#888', marginBottom: 10, lineHeight: 1.5 }}>하단 탭은 홈·더보기 사이에 {TAB_MIN}~{TAB_MAX}개. 숨긴 메뉴도 알림 링크로는 열려요. 관리자 패널은 항상 더보기에 있어요.</div>

      {/* 미리보기 */}
      <div style={{ display: 'flex', background: '#f6f3fa', borderRadius: 12, padding: '6px 2px', marginBottom: 12 }}>
        {[{ id: 'home', emoji: '🏠', n: '홈' }, ...preview.tabs.map((i) => ({ id: i.id, emoji: i.emoji, n: i.tabLabel })), { id: 'more', emoji: '☰', n: '더보기' }].map((t) => (
          <div key={t.id} style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
            <div style={{ fontSize: 18, lineHeight: 1.2 }}>{t.emoji}</div>
            <div style={{ fontSize: 10, color: '#555', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.n}</div>
          </div>
        ))}
      </div>

      {rows.map((r) => {
        const base = NAV_CATALOG.find((i) => i.id === r.id);
        const group = rows.filter((x) => x.place === r.place), pos = group.findIndex((x) => x.id === r.id);
        return (
          <div key={r.id} style={{ borderTop: '1px solid #eee', padding: '8px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span style={{ fontSize: 20, width: 28, textAlign: 'center' }}>{r.emoji || base.emoji}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{nameOf(r.id)}</span>
              <button style={iconBtn(pos === 0)} disabled={pos === 0} onClick={() => move(r.id, -1)} aria-label="위로">▲</button>
              <button style={iconBtn(pos === group.length - 1)} disabled={pos === group.length - 1} onClick={() => move(r.id, 1)} aria-label="아래로">▼</button>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{ display: 'flex', borderRadius: 8, overflow: 'hidden', border: '1px solid #ddd' }}>
                {PLACES.map(([p, label]) => {
                  const active = r.place === p;
                  const blocked = !active && ((p === 'tab' && tabCount >= TAB_MAX) || (r.place === 'tab' && tabCount <= TAB_MIN));
                  return <button key={p} disabled={blocked} onClick={() => !active && setPlace(r.id, p)} style={{ padding: '6px 10px', fontSize: 12, border: 'none', cursor: blocked ? 'not-allowed' : 'pointer', background: active ? '#7B4FA6' : '#fff', color: active ? '#fff' : blocked ? '#bbb' : '#444', fontWeight: active ? 700 : 400 }}>{label}</button>;
                })}
              </div>
              <input value={r.emoji} onChange={(e) => setField(r.id, 'emoji', Array.from(e.target.value).slice(0, EMOJI_MAX).join(''))} placeholder={base.emoji} aria-label="이모지" style={{ width: 44, padding: '6px 4px', textAlign: 'center', border: '1px solid #ddd', borderRadius: 8, fontSize: 15 }} />
              <input value={r.label} maxLength={LABEL_MAX} onChange={(e) => setField(r.id, 'label', e.target.value)} placeholder={base.tabLabel} aria-label="라벨" style={{ flex: 1, minWidth: 0, padding: '6px 8px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13 }} />
            </div>
          </div>
        );
      })}

      {!valid && <div style={{ fontSize: 12, color: '#C0392B', marginTop: 8 }}>탭은 {TAB_MIN}~{TAB_MAX}개여야 해요 (지금 {tabCount}개).</div>}
      {msg && <div style={{ fontSize: 12, color: msg.includes('못') ? '#C0392B' : '#1D9E75', marginTop: 8 }}>{msg}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button style={btn('#7B4FA6', !valid || !dirty || busy)} disabled={!valid || !dirty || busy} onClick={save}>{busy ? '저장 중…' : '저장'}</button>
        <button style={btn('#888', !dirty || busy)} disabled={!dirty || busy} onClick={() => { setDraft(null); setMsg(''); }}>되돌리기</button>
        <button style={{ ...btn('#C0392B', busy), marginLeft: 'auto' }} disabled={busy} onClick={reset}>기본값</button>
      </div>
    </div>
  );
}
