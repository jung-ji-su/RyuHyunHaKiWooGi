// 정원 화분(미니룸 가구) id 목록(2026-12-09) — 꽃마다 하나. 의존성 없는 상수만(villageGrid·villageActions·villageDecorData가 순수하게 쓰도록).
export const POT_SEEDS = ['sunflower', 'tulip', 'clover', 'cactus', 'rose', 'strawberry', 'banana', 'monster', 'rainbow', 'heartbloom', 'sunspike', 'luckyberry', 'bananamon'];
export const POT_ITEM_IDS = POT_SEEDS.map((s) => `pot_${s}`);
export const isPotId = (id) => typeof id === 'string' && POT_ITEM_IDS.includes(id);
