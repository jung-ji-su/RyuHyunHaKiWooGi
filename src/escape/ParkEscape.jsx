// 부리부리랜드 방탈출 창 — 햄찌 화면 첫 로딩에 안 실리게 따로 불러오는 묶음(EscapeDialog + 부리부리랜드 그림·데이터)
import EscapeDialog from './EscapeDialog';
import PARK from './park';

export default function ParkEscape(props) { return <EscapeDialog theme={PARK} {...props} />; }
