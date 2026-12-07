// 우리 숏폼 스타일 목록(재생기 components/ShortsPlayer.jsx, 화면 CoupleShorts.jsx 공용). count = 쓰는 사진 장수.
export const SHORT_STYLES = {
  basic:  { id: 'basic',  label: '기본', emoji: '🎞️', count: 10, desc: '천천히 줌·페이드' },
  jungti: { id: 'jungti', label: '중티', emoji: '🔥', count: 20, desc: '빠른 컷, 화려한 효과' },
  emo:    { id: 'emo',    label: '감성', emoji: '🌙', count: 7,  desc: '아련한 필름 감성' },
};
export const styleOf = (id) => SHORT_STYLES[id] || SHORT_STYLES.basic;
