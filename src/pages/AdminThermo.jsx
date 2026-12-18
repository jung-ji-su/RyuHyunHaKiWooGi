import { useEffect, useMemo, useState } from 'react';
import {
  arrayRemove, arrayUnion, collection, deleteField, doc, getDocs, limit, onSnapshot, orderBy, query, setDoc, writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useThermo } from '../hooks/useThermoState';
import { thermoAdmin, USERS, START_TEMP, fmtTemp, kstToday } from '../lib/thermoClient';
import { alpha } from '../lib/color';

// 관리자 패널 — 감정 온도계(오늘의 질문). 온도·잠금 변경은 전부 서버(thermoAdmin)가 하고,
// 질문 덮어쓰기만 appConfig/thermoQuestions(edits/off/extra)에 직접 쓴다(필드 단위 merge).
const card = { background: '#fff', borderRadius: 14, padding: '14px 16px', marginBottom: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' };
const h = { margin: '0 0 12px', fontSize: 14, fontWeight: 700, color: '#222', display: 'flex', alignItems: 'center', gap: 6 };
const sub = { fontSize: 12, color: '#888', fontWeight: 600, margin: '14px 0 8px' };
const b = (bg = '#555', disabled = false) => ({
  padding: '5px 11px', borderRadius: 8, border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600,
  background: disabled ? '#ccc' : bg, color: '#fff', whiteSpace: 'nowrap', minHeight: 30,
});
const input = { flex: 1, minWidth: 0, padding: '6px 9px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13 };
const CFG = doc(db, 'appConfig', 'thermoQuestions');
const CATS = { all: '전체', taste: '취향', place: '장소', wish: '바람', dislike: '싫은 것', you: '너', memory: '추억', future: '미래', fun: '재미', extra: '추가' };
const REASON = { answer: '답변', miss: '미답 감점', rescue: '구해주기', 'admin-unlock': '관리자 해제', 'admin-set': '관리자 설정', 'admin-recover': '관리자 복구' };

// Firestore 값 → JSON(Timestamp는 ISO 문자열)
const plain = (v) => {
  if (v && typeof v.toDate === 'function') return v.toDate().toISOString();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
};

export default function AdminThermo() {
  const st = useThermo();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [temps, setTemps] = useState({ 지수: '', 현하: '' });
  const [logs, setLogs] = useState([]);
  const [qs, setQs] = useState(null);
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);   // { id, text }
  const [newQ, setNewQ] = useState('');
  const [backedIds, setBackedIds] = useState(null);   // 이번에 백업한 temperatures 문서 id — 이것만 지운다

  useEffect(() => onSnapshot(query(collection(db, 'thermoLog'), orderBy('at', 'desc'), limit(20)),
    (s) => setLogs(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {}), []);

  const run = async (key, fn, ok) => {
    if (busy) return; setBusy(key); setMsg('');
    try { const r = await fn(); setMsg(`✅ ${typeof ok === 'function' ? ok(r) : ok}`); }
    catch (e) { setMsg(`❌ ${e.message}`); }
    setBusy('');
  };
  const loadQs = () => run('qs', async () => setQs(await thermoAdmin({ action: 'questions' })), '질문 목록 불러옴');
  const writeCfg = (key, data, ok) => run(key, async () => { await setDoc(CFG, data, { merge: true }); setQs(await thermoAdmin({ action: 'questions' })); }, ok);

  const unlock = (u) => window.confirm(`${u}를 강제로 잠금 해제할까요? (${START_TEMP}°로)`)
    && run(`unlock-${u}`, () => thermoAdmin({ action: 'unlock', user: u }), `${u} 잠금 해제`);
  const setTemp = (u) => {
    const n = Number(temps[u]);
    if (temps[u] === '' || !Number.isFinite(n)) { setMsg('❌ 숫자를 넣어 주세요'); return; }
    if (!window.confirm(`${u} 체온을 ${n}°로 바꿀까요?${n <= 0 ? ' (0° 이하는 잠김!)' : ''}`)) return;
    run(`temp-${u}`, () => thermoAdmin({ action: 'setTemp', user: u, temp: n }), (r) => `${u} → ${fmtTemp(r.temp)}`);
  };
  const resettle = () => window.confirm('정산을 지금 다시 돌릴까요? (이미 정산된 날은 다시 깎이지 않아요)')
    && run('resettle', () => thermoAdmin({ action: 'resettle' }), (r) => `정산 완료 ${JSON.stringify(r.settled || {})}`);

  const backup = () => run('backup', async () => {
    const snap = await getDocs(collection(db, 'temperatures'));
    const docs = snap.docs.map((d) => ({ id: d.id, ...plain(d.data()) }));
    const blob = new Blob([JSON.stringify({ collection: 'temperatures', exportedAt: new Date().toISOString(), count: docs.length, docs }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `temperatures-backup-${kstToday()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setBackedIds(docs.map((d) => d.id));
    return docs.length;
  }, (n) => `temperatures ${n}개 백업 파일 저장`);

  // 옛 기록 삭제: 방금 백업한 문서만, 되돌릴 수 없어 확인을 두 번 받는다.
  const purgeOld = () => {
    if (!backedIds?.length) return;
    if (!window.confirm(`temperatures ${backedIds.length}개를 지울까요? 되돌릴 수 없어요.`)) return;
    if (!window.confirm('백업 파일이 저장된 걸 확인했나요? 정말 지울까요?')) return;
    run('purge', async () => {
      for (let i = 0; i < backedIds.length; i += 400) {
        const batch = writeBatch(db);
        backedIds.slice(i, i + 400).forEach((id) => batch.delete(doc(db, 'temperatures', id)));
        await batch.commit();
      }
      const n = backedIds.length; setBackedIds([]);
      return n;
    }, (n) => `temperatures ${n}개 삭제`);
  };

  const shown = useMemo(() => {
    if (!qs) return [];
    const s = search.trim();
    return qs.list.filter((q) => (cat === 'all' || q.cat === cat) && (!s || q.text.includes(s) || q.id.includes(s)));
  }, [qs, cat, search]);

  const saveEdit = () => {
    const t = editing.text.trim();
    if (!t || t.length > 80) { setMsg('❌ 1~80자로 써 주세요'); return; }
    const q = qs.list.find((x) => x.id === editing.id);
    writeCfg('edit', { edits: { [editing.id]: t === q.base ? deleteField() : t } }, `${editing.id} 수정`);
    setEditing(null);
  };
  const addQ = () => {
    const t = newQ.trim();
    if (!t || t.length > 80) { setMsg('❌ 1~80자로 써 주세요'); return; }
    writeCfg('add', { extra: arrayUnion({ id: `x-${Date.now()}`, text: t }) }, '질문 추가 (다음 출제에 먼저 나와요)');
    setNewQ('');
  };

  return (
    <div style={card}>
      <div style={h}>🌡️ 감정 온도계</div>

      {/* 상태 + 강제 해제 / 온도 설정 */}
      {st === undefined ? <div style={{ fontSize: 12, color: '#bbb' }}>불러오는 중…</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {USERS.map((u) => {
            const s = st?.[u];
            const color = s?.locked ? '#4A86C5' : '#E8630A';
            return (
              <div key={u} style={{ borderRadius: 10, padding: 10, background: alpha(color, '11'), border: `1px solid ${alpha(color, '33')}`, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{u} {s?.locked && '🧊'}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color }}>{s ? fmtTemp(s.temp) : '—'}</div>
                <div style={{ fontSize: 11, color: '#888', lineHeight: 1.5 }}>
                  {s ? <>연속 {s.streak || 0}일(최고 {s.bestStreak || 0}) · 답 {s.answered || 0}번<br />
                    정산 {s.lastSettled || '—'} · 최근답 {s.lastAnswered || '—'}
                    {s.locked && <><br />잠김 {s.lockedAt}{s.sosDate ? ` · SOS ${s.sosDate}` : ''}</>}</> : '아직 시작 전'}
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                  <input style={{ ...input, width: 0 }} inputMode="decimal" placeholder="온도" value={temps[u]}
                    onChange={(e) => setTemps((p) => ({ ...p, [u]: e.target.value }))} />
                  <button style={b('#555', !!busy)} disabled={!!busy} onClick={() => setTemp(u)}>설정</button>
                </div>
                <button style={{ ...b('#4A86C5', !!busy || !s?.locked), width: '100%', marginTop: 6 }} disabled={!!busy || !s?.locked} onClick={() => unlock(u)}>
                  🔓 강제 잠금 해제
                </button>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button style={b('#7B4FA6', !!busy)} disabled={!!busy} onClick={resettle}>{busy === 'resettle' ? '정산 중…' : '🔁 정산 다시 돌리기'}</button>
        <button style={b('#1D9E75', !!busy)} disabled={!!busy} onClick={backup}>{busy === 'backup' ? '백업 중…' : '💾 옛 기록(temperatures) JSON 백업'}</button>
        {backedIds?.length > 0 && <button style={b('#C0392B', !!busy)} disabled={!!busy} onClick={purgeOld}>{busy === 'purge' ? '삭제 중…' : `🗑 옛 기록 ${backedIds.length}개 삭제`}</button>}
      </div>
      {msg && <div style={{ fontSize: 12, color: msg.startsWith('❌') ? '#C0392B' : '#1D9E75', marginTop: 8, wordBreak: 'break-all' }}>{msg}</div>}

      {/* 최근 기록 */}
      <div style={sub}>최근 기록</div>
      <div style={{ maxHeight: 180, overflowY: 'auto', fontSize: 12 }}>
        {logs.length === 0 ? <div style={{ color: '#bbb' }}>아직 없어요</div> : logs.map((l) => (
          <div key={l.id} style={{ display: 'flex', gap: 6, padding: '3px 0', borderBottom: '1px solid #f3f3f3' }}>
            <span style={{ color: '#999', flexShrink: 0 }}>{l.date?.slice(5)}</span>
            <span style={{ fontWeight: 600, flexShrink: 0 }}>{l.user}</span>
            <span style={{ flex: 1, minWidth: 0, color: '#555' }}>{REASON[l.reason] || l.reason}{l.by ? ` (${l.by})` : ''}</span>
            <span style={{ color: l.delta < 0 ? '#4A86C5' : '#E8630A', flexShrink: 0 }}>{l.delta > 0 ? '+' : ''}{l.delta}° → {l.tempAfter}°</span>
          </div>
        ))}
      </div>

      {/* 질문 관리 */}
      <div style={{ ...sub, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>질문 관리</span>
        <button style={b('#555', !!busy)} disabled={!!busy} onClick={loadQs}>{qs ? '새로고침' : '불러오기'}</button>
      </div>
      {qs && (
        <>
          <div style={{ fontSize: 12, lineHeight: 1.6, background: '#fafafa', borderRadius: 8, padding: '8px 10px' }}>
            <div><b>오늘</b>{qs.todayQ?.expected ? ' (예상)' : ''} · {qs.todayQ?.text || '—'}{qs.todayQ?.author ? ` ✍️${qs.todayQ.author}` : ''}</div>
            <div><b>내일 예상</b> · {qs.tomorrow?.text || '—'}{qs.tomorrow?.author ? ` ✍️${qs.tomorrow.author}(예약)` : ''}</div>
            <div style={{ color: '#999' }}>{qs.cycle}바퀴째 · 출제 가능 {qs.active}개 · 오늘 질문은 이미 고정돼 수정해도 내일부터 반영</div>
          </div>
          <div style={{ ...sub, marginTop: 12 }}>✍️ 둘이 만든 질문 ({qs.customs?.length || 0})</div>
          <div style={{ maxHeight: 200, overflowY: 'auto' }}>
            {(qs.customs || []).length === 0 ? <div style={{ fontSize: 12, color: '#bbb' }}>아직 없어요</div> : qs.customs.map((c) => (
              <div key={c.date} style={{ display: 'flex', gap: 6, alignItems: 'flex-start', padding: '6px 0', borderBottom: '1px solid #f3f3f3' }}>
                <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.45 }}>
                  {c.text}
                  <div style={{ fontSize: 10.5, color: '#aaa' }}>{c.date} · {c.author}{c.date > qs.today ? ' · 예약' : c.date === qs.today ? ' · 오늘' : ''}</div>
                </div>
                <button style={b('#C0392B', !!busy)} disabled={!!busy}
                  onClick={() => window.confirm(c.date < qs.today ? '목록에서만 지울까요? (그날 질문·답은 그대로)' : c.date === qs.today ? '오늘 질문을 원래 자동 질문으로 되돌릴까요? (답이 있으면 안 돼요)' : '이 예약을 지울까요?')
                    && run('delc', async () => { await thermoAdmin({ action: 'deleteCustom', date: c.date }); setQs(await thermoAdmin({ action: 'questions' })); }, `${c.date} 삭제`)}>
                  삭제
                </button>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <input style={input} placeholder="새 질문 (빈칸은 ____ )" value={newQ} maxLength={80} onChange={(e) => setNewQ(e.target.value)} />
            <button style={b('#E8630A', !!busy)} disabled={!!busy} onClick={addQ}>추가</button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <select value={cat} onChange={(e) => setCat(e.target.value)} style={{ ...input, flex: '0 0 auto' }}>
              {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input style={input} placeholder="검색" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div style={{ fontSize: 11, color: '#999', margin: '6px 0' }}>{shown.length}개</div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {shown.map((q) => (
              <div key={q.id} style={{ padding: '7px 0', borderBottom: '1px solid #f3f3f3', opacity: q.off ? 0.45 : 1 }}>
                {editing?.id === q.id ? (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input style={input} value={editing.text} maxLength={80} autoFocus onChange={(e) => setEditing({ ...editing, text: e.target.value })} />
                    <button style={b('#1D9E75', !!busy)} disabled={!!busy} onClick={saveEdit}>저장</button>
                    <button style={b('#999')} onClick={() => setEditing(null)}>취소</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.45 }}>
                      {q.text}
                      <div style={{ fontSize: 10.5, color: '#aaa' }}>
                        {q.id}{q.edited && ' · ✏️수정됨'}{q.off && ' · 숨김'}{q.used && ' · 이번 바퀴 출제됨'}
                      </div>
                    </div>
                    <button style={b('#888', !!busy)} disabled={!!busy} onClick={() => setEditing({ id: q.id, text: q.text })}>수정</button>
                    <button style={b(q.off ? '#1D9E75' : '#C0392B', !!busy)} disabled={!!busy}
                      onClick={() => (!q.off && qs.active <= 10 ? setMsg('❌ 출제 가능한 질문은 10개 이상 남겨 주세요')
                        : writeCfg('off', { off: q.off ? arrayRemove(q.id) : arrayUnion(q.id) }, q.off ? `${q.id} 다시 보이기` : `${q.id} 숨김`))}>
                      {q.off ? '보이기' : '숨김'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
