import { useState } from 'react';
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { PRICE_GROUPS, PRICE_ROWS, PRICE_MIN, PRICE_MAX, okPrice, cleanPrices } from '../lib/priceOverride';

// 관리자 패널의 "상점 가격"(지수 전용). 저장하면 appConfig/prices 한 문서가 갱신되고 두 사람 화면에 바로 반영된다(App의 usePrices).
const card = { background: '#fff', borderRadius: 14, padding: '14px 16px', marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' };
const btn = (bg = '#555', disabled = false) => ({ padding: '8px 14px', borderRadius: 8, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, background: disabled ? '#ccc' : bg, color: '#fff', whiteSpace: 'nowrap' });
const cur = (r) => r.obj[r.field];

export default function AdminPrices() {
  const [group, setGroup] = useState('shop');
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState({});            // key → 입력 중인 문자열
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const keys = Object.keys(draft);
  const bad = keys.filter((k) => !okPrice(Number(draft[k])) || !/^\d+$/.test(draft[k]));
  const dirty = keys.length > 0;
  const rows = PRICE_ROWS.filter((r) => (q.trim() ? r.name.includes(q.trim()) : r.group === group));

  const edit = (key, v) => { setMsg(''); setDraft((d) => ({ ...d, [key]: v.replace(/[^\d]/g, '').slice(0, 4) })); };
  const save = async () => {
    if (!dirty || bad.length || busy) return;
    const items = Object.fromEntries(PRICE_ROWS.map((r) => [r.key, r.key in draft ? Number(draft[r.key]) : cur(r)]));
    setBusy(true);
    try { await setDoc(doc(db, 'appConfig', 'prices'), { items: cleanPrices(items), updatedBy: '지수', updatedAt: serverTimestamp() }); setDraft({}); setMsg('저장했어요 ✅'); }
    catch { setMsg('저장하지 못했어요. 다시 시도해 주세요.'); }
    setBusy(false);
  };
  const reset = async () => {
    if (busy || !window.confirm('모든 가격을 원래대로 되돌릴까요?')) return;
    setBusy(true);
    try { await deleteDoc(doc(db, 'appConfig', 'prices')); setDraft({}); setMsg('원래 가격으로 되돌렸어요.'); }
    catch { setMsg('되돌리지 못했어요. 다시 시도해 주세요.'); }
    setBusy(false);
  };

  return (
    <div style={card}>
      <div style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: '#222' }}>🪙 상점 가격</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="검색" aria-label="검색" style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: 13, marginBottom: 8 }} />
      {!q.trim() && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {PRICE_GROUPS.map(([id, label]) => (
            <button key={id} onClick={() => setGroup(id)} style={{ padding: '6px 10px', fontSize: 12, borderRadius: 8, border: '1px solid #ddd', cursor: 'pointer', background: group === id ? '#7B4FA6' : '#fff', color: group === id ? '#fff' : '#444', fontWeight: group === id ? 700 : 400 }}>{label}</button>
          ))}
        </div>
      )}
      <div style={{ maxHeight: 360, overflowY: 'auto' }}>
        {rows.map((r) => {
          const v = r.key in draft ? draft[r.key] : String(cur(r));
          const changed = Number(v) !== r.base, wrong = bad.includes(r.key);
          return (
            <div key={r.key} style={{ display: 'flex', alignItems: 'center', gap: 8, borderTop: '1px solid #eee', padding: '6px 0' }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: changed ? 700 : 400, color: '#222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
              {changed && <button onClick={() => edit(r.key, String(r.base))} aria-label="원래 가격" style={{ border: 'none', background: 'none', color: '#999', fontSize: 12, cursor: 'pointer', textDecoration: 'line-through', padding: '4px' }}>{r.base}</button>}
              <input value={v} inputMode="numeric" onChange={(e) => edit(r.key, e.target.value)} aria-label={`${r.name} 가격`} style={{ width: 64, padding: '6px 8px', textAlign: 'right', border: `1px solid ${wrong ? '#C0392B' : '#ddd'}`, borderRadius: 8, fontSize: 13 }} />
            </div>
          );
        })}
      </div>
      {bad.length > 0 && <div style={{ fontSize: 12, color: '#C0392B', marginTop: 8 }}>{PRICE_MIN}~{PRICE_MAX}</div>}
      {msg && <div style={{ fontSize: 12, color: msg.includes('못') ? '#C0392B' : '#1D9E75', marginTop: 8 }}>{msg}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button style={btn('#7B4FA6', !dirty || bad.length > 0 || busy)} disabled={!dirty || bad.length > 0 || busy} onClick={save}>{busy ? '저장 중…' : '저장'}</button>
        <button style={btn('#888', !dirty || busy)} disabled={!dirty || busy} onClick={() => { setDraft({}); setMsg(''); }}>되돌리기</button>
        <button style={{ ...btn('#C0392B', busy), marginLeft: 'auto' }} disabled={busy} onClick={reset}>원래대로</button>
      </div>
    </div>
  );
}
