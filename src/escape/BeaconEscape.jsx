// 끝나지 않는 등대 한 묶음 — 미니룸에서 처음 들어갈 때 따로 불러온다
import EscapeDialog from './EscapeDialog';
import BEACON from './beacon';

export default function BeaconEscape(props) {
  return <EscapeDialog theme={BEACON} {...props} />;
}
