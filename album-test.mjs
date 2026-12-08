// 사진첩·프로필 순수 테스트: node album-test.mjs
import { profileOf, planProfile, moodToday, dPlus, cleanStart, canAddFolder, folderOfPhoto, canDeletePhoto, canDeleteComment, cleanCaption, ALBUM, fmtDot } from './src/lib/minihomeAlbum.js';

let fail = 0, n = 0;
const ck = (name, ok) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); };
const T = '2026-12-09';

ck('빈 프로필 = 햄찌 그림·메시지 없음', JSON.stringify(profileOf(null)) === JSON.stringify({ mode: 'hamster', photo: null, msg: '', mood: null }));
ck('사진 모드인데 사진 없음 → 햄찌', profileOf({ profile: { mode: 'photo' } }).mode === 'hamster');
ck('https 아닌 사진 주소 거부', profileOf({ profile: { mode: 'photo', photo: 'javascript:alert(1)' } }).photo === null);
let r = planProfile({}, { mode: 'photo', photo: 'https://x.com/a.jpg', msg: '  안녕\n하세요  ', mood: 'love' }, T);
ck('프로필 저장: 사진 모드·메시지 한 줄로·기분 오늘', r.profile.mode === 'photo' && r.profile.msg === '안녕 하세요' && r.profile.mood.day === T && r.profile.mood.id === 'love');
ck('메시지 40자 자름', planProfile({}, { msg: 'ㅋ'.repeat(80) }, T).profile.msg.length === 40);
ck('모르는 기분은 무시(예전 값 유지)', planProfile({ profile: { mood: { day: T, id: 'sad' } } }, { mood: 'zzz' }, T).profile.mood.id === 'sad');
ck('기분 지우기', planProfile({ profile: { mood: { day: T, id: 'sad' } } }, { mood: null }, T).profile.mood === null);
ck('오늘의 기분은 오늘 정한 것만', moodToday({ profile: { mood: { day: '2026-12-08', id: 'sad' } } }, T) === null && moodToday({ profile: { mood: { day: T, id: 'sad' } } }, T).label === '슬픔');
ck('사진 지우면 햄찌 모드로', planProfile({ profile: { mode: 'photo', photo: 'https://x.com/a.jpg' } }, { photo: null }, T).profile.mode === 'hamster');
ck('D+: 사귄 날 = D+1', dPlus(T, T) === 1 && dPlus('2026-12-01', T) === 9);
ck('D+: 윤년 넘어서', dPlus('2024-02-28', '2024-03-01') === 3);
ck('D+: 미래·잘못된 날짜는 없음', dPlus('2027-01-01', T) === null && dPlus('2026-13-40', T) === null && cleanStart('abc') === null);
ck('날짜 점 표기', fmtDot('2024-05-01') === '2024.05.01');
const fl = [{ id: 'a', name: '여행' }];
ck('폴더: 중복·빈 이름·"전체" 거부', canAddFolder(fl, ' 여행 ').error === 'dup' && canAddFolder(fl, '  ').error === 'name' && canAddFolder(fl, '전체').error === 'reserved');
ck('폴더: 최대 개수', canAddFolder(Array.from({ length: ALBUM.folderMax }, (_, i) => ({ id: String(i), name: 'f' + i })), '새').error === 'full');
ck('폴더 이름 10자', canAddFolder([], '가나다라마바사아자차카타').name.length === 10);
ck('지운 폴더의 사진은 전체에만', folderOfPhoto({ folder: 'gone' }, fl) === '' && folderOfPhoto({ folder: 'a' }, fl) === 'a');
ck('사진 지우기: 주인·올린 사람만', canDeletePhoto({ by: '지수' }, '지수', '현하') && canDeletePhoto({ by: '현하' }, '현하', '현하') && !canDeletePhoto({ by: '현하' }, '지수', '현하'));
ck('댓글 지우기: 쓴 사람·주인', canDeleteComment({ by: '지수' }, '지수', '현하') && canDeleteComment({ by: '지수' }, '현하', '현하') && !canDeleteComment({ by: '현하' }, '지수', '현하'));
ck('설명 60자·한 줄', cleanCaption('a\nb' + 'c'.repeat(100)).length === 60 && !cleanCaption('a\nb').includes('\n'));

console.log(fail ? `FAIL ${fail}/${n}` : `ALL PASS (${n})`);
process.exit(fail ? 1 : 0);
