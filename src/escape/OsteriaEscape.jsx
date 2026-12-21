// 오스테리아 샘킴의 저주 방탈출 창 — 햄찌 화면 첫 로딩에 안 실리게 따로 불러오는 묶음(EscapeDialog + 오스테리아 그림·데이터)
import EscapeDialog from './EscapeDialog';
import OSTERIA from './osteria';

export default function OsteriaEscape(props) { return <EscapeDialog theme={OSTERIA} {...props} />; }
