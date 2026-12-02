export const MODES = [
  { key: 'OBJECT', label: 'Object', desc: '캐릭터·오브젝트' },
  { key: 'SPRITE', label: 'Sprite Sheet', desc: '스프라이트 시트' },
  { key: 'UI', label: 'UI/UX', desc: '게임 UI 요소' },
  { key: 'ANIMATION', label: 'Animation', desc: '프레임 애니메이션' },
]

export const PLACEHOLDERS = {
  OBJECT: '칼을 들고 있는 사람의 모습, 흰색 바탕',
  SPRITE: '빨간 망토를 두른 모험가, 걷기·달리기·점프·공격 동작',
  UI: '판타지 RPG 게임의 버튼, HP/MP 바, 인벤토리 슬롯, 대화창',
  ANIMATION: '통통 튀는 초록 슬라임, 부드러운 움직임',
}

/** 원본 시안 문구: 스프라이트시트·UI 모드에서는 캔버스를 덮고 안내한다. */
export const CANVAS_DISABLED_TEXT = {
  SPRITE: '스프라이트시트는 드로잉이 사용되지 않습니다.',
  UI: 'UI/UX는 드로잉이 사용되지 않습니다.',
}

export const STYLES = [
  { key: '', label: '기본', swatch: 'linear-gradient(135deg,#2b2d35,#5a5e6b)' },
  { key: 'pixel', label: '픽셀아트', swatch: 'conic-gradient(#3a86ff 0 25%,#8338ec 0 50%,#ffbe0b 0 75%,#0d1321 0)' },
  { key: 'cartoon', label: '카툰', swatch: 'linear-gradient(135deg,#ff6b6b,#ffe66d,#4ecdc4)' },
  { key: 'dark_fantasy', label: '다크 판타지', swatch: 'linear-gradient(135deg,#0c0a10,#6e283c,#c8a05a)' },
  { key: 'chibi', label: '치비', swatch: 'linear-gradient(135deg,#ffa0c8,#fff0f5,#82c8ff)' },
  { key: 'watercolor', label: '수채화', swatch: 'radial-gradient(circle at 30% 30%,#c8e1d2,#6eaac8 60%,#f0b48c)' },
  { key: 'cel_shading', label: '셀 셰이딩', swatch: 'linear-gradient(135deg,#2ec4b6 50%,#0e2a2a 50%)' },
]

export const ACTIONS = [
  { key: 'walk', label: '걷기' },
  { key: 'run', label: '달리기' },
  { key: 'attack', label: '공격' },
  { key: 'jump', label: '점프' },
  { key: 'idle', label: '대기' },
]

export const MAX_PROMPT = 300

/** 사용자 가이드 9단계. STEP1·3·7 문구는 원본 시안 그대로. */
export const GUIDE_STEPS = [
  { target: 'draw', title: '드로잉영역', text: '여기에 캐릭터를 스케치하면 AI가 이를 기반으로 완성된 리소스를 제공합니다.' },
  { target: 'modes', title: '모드 선택', text: '왼쪽 메뉴에서 Object · Sprite Sheet · UI/UX · Animation 중 만들 리소스 종류를 고르세요. 방향키로도 바꿀 수 있어요.' },
  { target: 'prompt', title: '입력영역', text: '원하는 리소스를 만들기 위해 상세 설명을 입력해 주세요. 스케치와 결합해 결과물을 생성합니다.' },
  { target: 'tools', title: '작업도구', text: '펜, 지우개, 실행취소, 다시실행, 전체 지우기로 스케치를 다듬어요. 펜 굵기·색을 바꾸거나 이미지를 올려 스케치를 대신할 수도 있어요.' },
  { target: 'generate', title: '생성하기', text: '준비가 끝나면 생성하기를 눌러 주세요. 오늘 남은 생성 횟수는 위쪽에 표시돼요.' },
  { target: 'recommend', title: '추천', text: '추천 받기를 누르면 입력한 설명을 게임 리소스에 맞게 다듬은 문장을 보여 드려요. 클릭하면 입력칸에 들어가고, 복사도 할 수 있어요.' },
  { target: 'output', title: '이미지 출력영역', text: '완성된 이미지가 여기에 표시됩니다.' },
  { target: 'styleseed', title: '스타일 · 시드', text: '스타일과 강도, 시드를 바꿔 같은 설명으로 다른 결과를 만들어 보세요. 자물쇠로 시드를 고정하면 같은 결과를 다시 만들 수 있어요.' },
  { target: 'actions', title: '저장 · 공유', text: '결과 이미지에 마우스를 올리면 저장하기와 공유 버튼이 나타나요. 내 작업함에서 언제든 다시 열 수 있어요.' },
]

export const GUIDE_LOCAL_KEY = 'hf_guide_done'
export const LAST_OBJECT_KEY = 'hf_last_object'

export const randomSeed = () => Math.floor(Math.random() * 2_000_000_000)
