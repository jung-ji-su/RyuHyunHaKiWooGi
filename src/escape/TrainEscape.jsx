// 종점 없는 열차 방탈출 창 — 햄찌 화면 첫 로딩에 안 실리게 따로 불러오는 묶음(EscapeDialog + 열차 그림·데이터)
import EscapeDialog from './EscapeDialog';
import TRAIN from './train';

export default function TrainEscape(props) { return <EscapeDialog theme={TRAIN} {...props} />; }
