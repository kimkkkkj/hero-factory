export const MODES = [
  { key: 'OBJECT', label: 'Object', desc: '캐릭터·오브젝트' },
  { key: 'SPRITE', label: 'Sprite Sheet', desc: '스프라이트 시트' },
  { key: 'UI', label: 'UI/UX', desc: '게임 UI 요소' },
  { key: 'ANIMATION', label: 'Animation', desc: '프레임 애니메이션' },
]

/**
 * '예시' 문장. 누를 때마다 다음 것으로 바뀐다.
 * 무엇을(주인공) · 어떻게 보이는지(시점 · 자세 · 동작) · 분위기를 한 줄에 담아, 고쳐 쓰기 좋은 본보기가 되게 한다.
 */
export const EXAMPLES = {
  OBJECT: [
    '푸른 망토를 두른 젊은 기사, 롱소드를 든 정면 전신',
    '모자를 눌러쓴 고양이 마법사, 지팡이를 든 3/4 시점',
    '보석이 박힌 낡은 나무 보물상자, 살짝 열린 뚜껑',
    '빛나는 붉은 물약이 든 둥근 유리병, 코르크 마개',
  ],
  SPRITE: [
    '갈색 머리 소년 모험가, 측면 시점, 걷기 · 달리기 · 점프 · 공격',
    '갑옷을 입은 해골 병사, 걷기 · 칼 휘두르기 · 쓰러지기',
    '꼬리가 긴 여우 닌자, 달리기 · 점프 · 표창 던지기',
  ],
  UI: [
    '판타지 RPG의 나무와 금속 테두리 버튼, HP · MP 바',
    '파스텔 톤 모바일 게임 상점 창과 코인 · 보석 아이콘',
    '어두운 SF 느낌의 인벤토리 슬롯과 퀘스트 알림창',
  ],
  ANIMATION: [
    '제자리에서 말랑하게 숨 쉬는 초록 슬라임',
    '작은 아기 드래곤이 불꽃을 내뿜는 공격 동작',
    '빗자루를 타고 둥실 떠 있는 꼬마 마녀',
  ],
}

/** 원본 시안 문구: 스프라이트시트·UI 모드에서는 캔버스를 덮고 안내한다. */
export const STYLES = [
  { key: '', label: '기본', desc: '깔끔한 2D 게임 그림체', swatch: 'linear-gradient(135deg,#2b2d35,#5a5e6b)' },
  { key: 'pixel', label: '픽셀아트', desc: '적은 색과 또렷한 도트', swatch: 'conic-gradient(#3a86ff 0 25%,#8338ec 0 50%,#ffbe0b 0 75%,#0d1321 0)' },
  { key: 'cartoon', label: '카툰', desc: '굵은 외곽선과 밝은 색', swatch: 'linear-gradient(135deg,#ff6b6b,#ffe66d,#4ecdc4)' },
  { key: 'dark_fantasy', label: '다크 판타지', desc: '가라앉은 색과 극적인 빛', swatch: 'linear-gradient(135deg,#0c0a10,#6e283c,#c8a05a)' },
  { key: 'chibi', label: '치비', desc: '2~3등신 SD · 큰 머리, 작은 몸', swatch: 'linear-gradient(135deg,#ffa0c8,#fff0f5,#82c8ff)' },
  { key: 'watercolor', label: '수채화', desc: '번지는 물감과 종이 질감', swatch: 'radial-gradient(circle at 30% 30%,#c8e1d2,#6eaac8 60%,#f0b48c)' },
  { key: 'cel_shading', label: '셀 셰이딩', desc: '평평한 색면과 두 단계 그림자', swatch: 'linear-gradient(135deg,#2ec4b6 50%,#0e2a2a 50%)' },
]

export const ACTIONS = [
  { key: 'walk', label: '걷기' },
  { key: 'run', label: '달리기' },
  { key: 'attack', label: '공격' },
  { key: 'jump', label: '점프' },
  { key: 'idle', label: '대기' },
]

export const MAX_PROMPT = 300

export const LAST_OBJECT_KEY = 'hf_last_object'

/** 생성 화면을 열 때 처음 고를 그림체 · 강도(마이페이지 설정, 이 브라우저에만 저장) */
export const GEN_DEFAULTS_KEY = 'hf-gen-defaults'
export const DEFAULT_LEVEL = 50
export function readGenDefaults() {
  try {
    const d = JSON.parse(localStorage.getItem(GEN_DEFAULTS_KEY) || '{}')
    return {
      style: STYLES.some((s) => s.key === d.style) ? d.style : '',
      level: Number.isFinite(d.level) && d.level >= 0 && d.level <= 100 ? d.level : DEFAULT_LEVEL,
    }
  } catch {
    return { style: '', level: DEFAULT_LEVEL }
  }
}
export function saveGenDefaults(next) {
  localStorage.setItem(GEN_DEFAULTS_KEY, JSON.stringify({ ...readGenDefaults(), ...next }))
}

export const randomSeed = () => Math.floor(Math.random() * 2_000_000_000)
