export const FLOWROLL_FEATURES = [
  {
    id: 'tagless',
    side: 'left',
    number: '01',
    title: '태그리스 취침 모드',
    subtitle: '화면과 자연스럽게 멀어지는 시간.',
    description:
      '베개에 머리를 기대고 스마트폰이 설정된 거리 안으로 들어오면 지정된 SNS 앱의 사용을 자동으로 제한합니다. 별도의 태그 접촉 없이 블루투스 근접 감지를 통해 작동하며, 전용 앱에서 감지 거리와 취침 시간을 설정할 수 있습니다.',
    hotspot: { x: 50, y: 42 },
    videoLabel: '태그리스 근접 감지 시연 영상 영역',
  },
  {
    id: 'aircell',
    side: 'left',
    number: '02',
    title: '에어셀 안마',
    subtitle: '하루 동안 쌓인 긴장을 부드럽게.',
    description:
      '베개 내부의 에어셀이 부드럽게 팽창하고 수축하며 목과 어깨, 승모근 주변을 편안하게 이완할 수 있도록 돕습니다.',
    hotspot: { x: 46, y: 56 },
    videoLabel: '에어셀 팽창·수축 이완 영상 영역',
  },
  {
    id: 'temp',
    side: 'right',
    number: '03',
    title: '온도 조절',
    subtitle: '나에게 꼭 맞는 포근함.',
    description:
      '사용자의 취향과 주변 환경에 맞춰 베개의 온도를 조절할 수 있습니다. 나만의 편안한 온도로 하루의 끝을 따뜻하게 마무리하세요.',
    hotspot: { x: 56, y: 48 },
    videoLabel: '온열 순환 온도 조절 영상 영역',
  },
  {
    id: 'sound',
    side: 'right',
    number: '04',
    title: '백색소음',
    subtitle: '고요한 밤을 채우는 편안한 소리.',
    description:
      '베개 양측에 내장된 스피커를 통해 빗소리, 파도 소리, 자연음, 화이트 노이즈 등 다양한 사운드를 재생할 수 있습니다.',
    hotspot: { x: 76, y: 62 },
    videoLabel: '양측 내장 스피커 사운드 영상 영역',
  },
];

export const FLOWROLL_REVIEWS = [
  {
    id: 1,
    rating: '★★★★★',
    quote: '“잠들기 전 습관이 달라졌어요.”',
    body: '침대에 누우면 습관처럼 SNS를 보곤 했는데, 자연스럽게 스마트폰을 내려놓는 계기가 생겼어요.',
    author: '김** · 27세',
  },
  {
    id: 2,
    rating: '★★★★★',
    quote: '“스마트 제품인데 따뜻한 느낌이에요.”',
    body: '전자기기처럼 차갑지 않고 침실 인테리어와 잘 어울리는 색감과 패턴이 마음에 들어요.',
    author: '이** · 25세',
  },
  {
    id: 3,
    rating: '★★★★★',
    quote: '“하루를 마무리하는 작은 루틴.”',
    body: '따뜻한 온도와 잔잔한 빗소리를 설정하는 시간이 하루의 작은 즐거움이 되었어요.',
    author: '박** · 31세',
  },
  {
    id: 4,
    rating: '★★★★★',
    quote: '“스마트폰 없이도 조작할 수 있어서 좋아요.”',
    body: '리모컨으로 필요한 기능만 설정하고 바로 휴식할 수 있다는 점이 편리해요.',
    author: '최** · 29세',
  },
];

export const SOUND_TRACKS = [
  { id: 'rain', label: '잔잔한 빗소리', short: 'RAIN' },
  { id: 'wave', label: '부드러운 파도', short: 'WAVE' },
  { id: 'wind', label: '숲속의 바람', short: 'WIND' },
  { id: 'white', label: '화이트 노이즈', short: 'WHITE' },
];

export const MASSAGE_LEVELS = ['꺼짐', '약하게', '보통', '강하게'];

export const DETOX_CHALLENGE_FEATURES = [
  {
    title: '나만의 목표',
    desc: '원하는 취침 시간과 디지털 디톡스 목표를 자유롭게 설정하세요.',
  },
  {
    title: '자동 기록',
    desc: '태그리스 취침 모드와 연동하여 매일의 실천 기록을 자동으로 저장합니다.',
  },
  {
    title: '함께하는 휴식',
    desc: '친구들과 각자의 목표를 공유하고 서로의 실천을 응원하세요.',
  },
  {
    title: '30일 챌린지',
    desc: '하루하루의 작은 실천을 모아 나만의 휴식 기록을 완성하세요.',
  },
  {
    title: '작은 성취의 즐거움',
    desc: '목표를 달성할 때마다 별과 배지, 새로운 그래픽을 만나보세요.',
  },
];

export const PHILOSOPHY_BLOCKS = [
  {
    number: '01',
    title: 'Disconnect',
    subtitle: '연결을 내려놓다.',
    description:
      '불필요한 디지털 자극을 줄이고 잠들기 전 화면과의 거리를 만듭니다.',
    bg: '#216a50',
    text: '#faedd8',
    iconType: 'disconnect',
  },
  {
    number: '02',
    title: 'Unwind',
    subtitle: '긴장을 풀어내다.',
    description:
      '하루 동안 쌓인 신체적 긴장을 내려놓고 몸이 편안한 상태로 전환될 수 있도록 돕습니다.',
    bg: '#dc5838',
    text: '#faedd8',
    iconType: 'unwind',
  },
  {
    number: '03',
    title: 'Reset',
    subtitle: '새로운 하루를 준비하다.',
    description:
      '매일 반복할 수 있는 나만의 휴식 루틴으로 새로운 하루를 준비합니다.',
    bg: '#faedd8',
    text: '#44281f',
    iconType: 'reset',
  },
];

export const LIFESTYLE_SCENES = [
  {
    id: 1,
    caption: '화면을 내려놓는 시간',
    sceneLabel: '01 · 늦은 밤 스마트폰을 사용하는 모습',
    tone: '#2c221e',
    accent: '#dc5838',
  },
  {
    id: 2,
    caption: '화면을 내려놓는 시간',
    sceneLabel: '02 · 스마트폰을 협탁에 내려놓는 모습',
    tone: '#3c2b22',
    accent: '#faedd8',
  },
  {
    id: 3,
    caption: '나만의 포근한 공간',
    sceneLabel: '03 · 따뜻하게 빛나는 무드등',
    tone: '#4d3121',
    accent: '#e69b56',
  },
  {
    id: 4,
    caption: '손끝으로 느끼는 편안함',
    sceneLabel: '04 · FLOWROLL의 부드러운 패브릭 질감',
    tone: '#faedd8',
    accent: '#dc5838',
    image: '/FLOWROLL.png',
  },
  {
    id: 5,
    caption: '손끝으로 느끼는 편안함',
    sceneLabel: '05 · OFFLOCK을 조작하는 손',
    tone: '#216a50',
    accent: '#faedd8',
    image: '/OFFLOCK UI.png',
  },
  {
    id: 6,
    caption: '고요하게 마무리하는 하루',
    sceneLabel: '06 · 편안하게 휴식하는 사람',
    tone: '#2c3d35',
    accent: '#faedd8',
  },
  {
    id: 7,
    caption: '가볍게 시작하는 아침',
    sceneLabel: '07 · 아침 햇살이 들어오는 침실',
    tone: '#f2dec0',
    accent: '#dc5838',
  },
];

export const BRAND_COLORS = [
  {
    name: 'REST GREEN',
    hex: '#216a50',
    korean: '휴식의 초록.',
    meaning: '자연의 고요함과 균형, 안정적인 휴식을 상징합니다.',
    textColor: '#faedd8',
  },
  {
    name: 'SOFT IVORY',
    hex: '#faedd8',
    korean: '포근한 아이보리.',
    meaning: '부드러운 패브릭과 편안한 침구의 따뜻함을 담았습니다.',
    textColor: '#44281f',
  },
  {
    name: 'RETRO ORANGE',
    hex: '#dc5838',
    korean: '따뜻한 주황.',
    meaning: '은은한 무드등과 레트로 오브제의 친근한 감성을 표현합니다.',
    textColor: '#faedd8',
  },
  {
    name: 'COFFEE BROWN',
    hex: '#44281f',
    korean: '차분한 커피색.',
    meaning: '하루의 끝에서 느껴지는 깊이와 차분함을 전달합니다.',
    textColor: '#faedd8',
  },
];

export const FLOWROLL_SPECS = [
  { label: '브랜드', value: 'OFFLOW' },
  { label: '제품명', value: 'FLOWROLL' },
  { label: '제품 유형', value: '스마트 수면 베개' },
  { label: '외부 소재', value: '부드러운 패브릭' },
  { label: '내부 구조', value: '쿠션 충전재, 에어셀, 센서 및 전자 모듈' },
  { label: '연결 방식', value: 'Bluetooth Low Energy' },
  { label: '조작 방식', value: '전용 앱 및 OFFLOCK 리모컨' },
  { label: '크기', value: '추후 확정' },
  { label: '무게', value: '추후 확정' },
];
