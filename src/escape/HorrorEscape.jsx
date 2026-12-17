// 공포 테마 방탈출 창 — 햄찌 화면 첫 로딩에 안 실리게 따로 불러오는 묶음(EscapeDialog + 공포 테마 그림·데이터)
import EscapeDialog from './EscapeDialog';
import HORROR from './horror';

export default function HorrorEscape(props) { return <EscapeDialog theme={HORROR} {...props} />; }
