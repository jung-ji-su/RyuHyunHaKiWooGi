// 농장 갈림길 2단계(길손 도감·이장님 부탁) 규칙 테스트 — node road-test.mjs
import { planGift, planQuest, questOf, roadOf, visitorFor, VISITORS } from './src/lib/crossroad.js';
const today='2026-12-10', me='지수';
let u={coins:100, farm:{xp:60,seeds:{}}, garden:{seeds:{}}, ranch:{feed:3}, road:{day:today,pick:3,gift:3,buy:[],dd:'',met:['fox']}};
const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m); if(!c) process.exitCode=1;};
let g=planGift(u,'owl',today,0.1); ok(g.ok && g.first && !g.coin && g.road.met.includes('owl') && g.road.gift===3,'cap지만 첫 만남은 도감에 남음');
ok(planGift(u,'fox',today).error==='cap','cap + 이미 만남 = 실패');
u.road.gift=0; g=planGift(u,'fox',today,0.1); ok(g.ok && !g.first && g.road.gift===1,'선물');
ok(roadOf({road:{day:'2026-12-01',met:['cat','bogus']}},today).met.join()==='cat','met은 날 지나도 남고 이상한 id 버림');
const q=questOf(u,me,today); console.log('quest', q.id, q.have, q.n);
u.road={day:today,pick:3,gift:2,buy:['veg'],dd:today};
const p=planQuest(u,me,today,0.5); ok(p.ok && p.coin===6 && p.road.qd===today,'부탁 완료 보상 '+JSON.stringify(p.box));
ok(planQuest({...u,road:p.road},me,today).error==='done','하루 한 번');
ok(planQuest({...u,road:{day:today}},me,today).error==='not_yet','아직');
for (const t of ['morning','day','evening','night']) { const c={}; for(let i=0;i<2000;i++){const v=visitorFor(t,i/2000); c[v]=(c[v]||0)+1;} console.log(t, JSON.stringify(c)); ok(Object.keys(c).every(id=>VISITORS.find(v=>v.id===id).tods.includes(t)), t+' 시간대 맞음'); }
