// src/firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore, disableNetwork, enableNetwork } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth"; // ⭐ 인증(Auth) 기능 추가
import { getFunctions } from "firebase/functions"; // 로그인 PIN 서버 검증용 Cloud Functions

const firebaseConfig = {
  apiKey: "AIzaSyA6AD1G7MZdzZJxzwmwVezJv4QSLBdItqI",
  authDomain: "ryuhyunhakiwoogi.firebaseapp.com",
  projectId: "ryuhyunhakiwoogi",
  storageBucket: "ryuhyunhakiwoogi.firebasestorage.app",
  messagingSenderId: "15019135528",
  appId: "1:15019135528:web:90b671a40d90eec8c89b1d",
  measurementId: "G-M9WCYQDPYV"
};

// 1. Firebase 초기화
const app = initializeApp(firebaseConfig);

// 2. 외부에서 쓸 수 있도록 'export' (이게 다 있어야 App.js에서 에러가 안 납니다)
export const db = getFirestore(app);     // 데이터베이스
export const storage = getStorage(app); // 스토리지 (나중에 혹시 쓸 수 있으니 유지)
export const auth = getAuth(app);       // ⭐ 인증 (App.js에서 로그인 체크할 때 필수!)
export const functions = getFunctions(app);

// 앱을 내려 뒀다 돌아오면(10초+) Firestore 연결을 새로 맺는다(2026-12-22) — 아이폰이 앱을 재우면 연결이 조용히 죽는데,
// SDK가 알아채기까지 수십 초 동안 새로 구독한 화면(근무 캘린더 등)이 비어 있었다(에뮬레이터 재현: 43초~).
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!hiddenAt || Date.now() - hiddenAt < 10000) return;
  hiddenAt = 0;
  disableNetwork(db).catch(() => {});   // 기다리지 않고 바로 켠다(SDK가 순서대로 처리) — 끊긴 채 남지 않게
  enableNetwork(db).catch((e) => console.error('Firestore 재연결 오류:', e));
});
