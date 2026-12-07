// 우리 숏폼 스타일 목록(재생기 components/ShortsPlayer.jsx, 화면 CoupleShorts.jsx 공용).
// count = 쓰는 사진 장수, footer = 재생기 아래에 노래 정보 줄을 띄울지(자체 화면이 있는 버전은 false).
export const SHORT_STYLES = {
  basic:    { id: 'basic',    label: '기본',      emoji: '🎞️', count: 10, footer: true },
  jungti:   { id: 'jungti',   label: '중티',      emoji: '🔥', count: 20, footer: true },
  emo:      { id: 'emo',      label: '감성',      emoji: '🌙', count: 7,  footer: false },
  cy:       { id: 'cy',       label: '싸이월드',  emoji: '🌰', count: 10, footer: false },
  trailer:  { id: 'trailer',  label: '예고편',    emoji: '🎬', count: 8,  footer: false },
  news:     { id: 'news',     label: '뉴스',      emoji: '📺', count: 8,  footer: false },
  buri:     { id: 'buri',     label: '부리부리',  emoji: '🐷', count: 10, footer: true },
  polaroid: { id: 'polaroid', label: '폴라로이드', emoji: '📸', count: 8,  footer: false },
};
export const styleOf = (id) => SHORT_STYLES[id] || SHORT_STYLES.basic;
