// Storage 경로 추출 단위 테스트. 실행: node storage-file-test.mjs
import { pathFromDownloadUrl, storagePathOf } from './src/lib/storageFile.js';
let bad = 0; const ck = (n, c) => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
const u = 'https://firebasestorage.googleapis.com/v0/b/ryuhyunhakiwoogi.firebasestorage.app/o/images%2F1712345_my%20photo.jpg?alt=media&token=abc';
ck('일기 사진 주소 → images/1712345_my photo.jpg', pathFromDownloadUrl(u) === 'images/1712345_my photo.jpg');
ck('한글 파일명 디코딩', pathFromDownloadUrl('https://firebasestorage.googleapis.com/v0/b/b/o/images%2F1_%EC%82%AC%EC%A7%84.jpg?alt=media') === 'images/1_사진.jpg');
ck('외부 주소는 null(지울 게 없음)', pathFromDownloadUrl('https://example.com/o/images%2Fa.jpg') === null);
ck('빈 값/비문자열 null', pathFromDownloadUrl('') === null && pathFromDownloadUrl(undefined) === null && pathFromDownloadUrl('not a url') === null);
ck('path 있으면 path 우선', storagePathOf({ path: 'images/x.jpg', url: u }) === 'images/x.jpg');
ck('path 없으면 주소에서', storagePathOf({ url: u }) === 'images/1712345_my photo.jpg');
ck('둘 다 없으면 null', storagePathOf({}) === null && storagePathOf() === null);
process.exit(bad ? 1 : 0);
