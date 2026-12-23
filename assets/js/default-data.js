/**
 * 초기(시드) 콘텐츠 — DB가 비어 있을 때 사용되며, 관리자에서 첫 저장 시 DB로 옮겨집니다.
 * 텍스트는 Figma 디자인(UTA Portfolio) 기준 / 가격 출처: UTA 노션 가격표
 */
const IMG = 'assets/img/works/';

const TYPE_DEFAULTS = { period: '기본 14일', revision: '무제한', rework: '1회 무료', visible: true };

export const DEFAULT_CONTENT = {
  version: 2,
  profile: {
    name: 'UTA',
    handle: '@utakimid',
    tagline: 'Logo & Graphic Designer',
    email: 'yrodft1214@naver.com',
    kakaoUrl: 'https://open.kakao.com/o/sR4gPGQh',
    xUrl: 'https://x.com/utakimid',
    others: 'Discord  .m.1569\nCrepe · Artmug · Meenit',   // 기타 연락처 (한 줄에 하나, URL은 자동 링크)
    copyright: '© 2026 UTA. All rights reserved.',
  },

  categories: [
    {
      id: 'logo-commercial', ...TYPE_DEFAULTS,
      name: '로고 - 상업',
      price: '150,000원 ~',
      priceLabel: '상업적 용도',
      thumbnail: IMG + 'khronos.jpg',
      thumbnails: [IMG + 'khronos.jpg', IMG + 'perdition.jpg'],
      summary: '방송 · 굿즈 판매 등 수익 창출 목적의 로고입니다.',
      details: ['수정 무제한 · 재작업 1회 무료 · PNG/JPG 300dpi · 미리보기 파일 제공', '저작권 양도는 별도 문의'],
    },
    {
      id: 'logo-personal', ...TYPE_DEFAULTS,
      name: '로고 - 개인',
      price: '10,000원 ~',
      priceLabel: '개인 소장용',
      thumbnail: IMG + 'eclat.jpg',
      thumbnails: [IMG + 'eclat.jpg', IMG + 'misobelia.jpg', IMG + 'ke-logo.jpg'],
      summary: '수익 창출이 없는 개인 소장 · 비영리 용도의 로고입니다.',
      details: ['수정 무제한 · 재작업 1회 무료', '커버 보컬팀 등 비상업 활동 포함'],
    },
    {
      id: 'logo-simple', ...TYPE_DEFAULTS,
      name: '로고 - 간단',
      price: '35,000원 ~',
      priceLabel: '준상업적 용도',
      thumbnail: IMG + 'chyaca.jpg',
      thumbnails: [IMG + 'chyaca.jpg'],
      summary: '준상업적 용도의 간결한 타입 로고입니다. 범위는 문의 후 결정합니다.',
      details: ['오브제 최소화, 타이포 중심 구성', '용도에 따라 상업 타입으로 변경될 수 있음'],
    },
    {
      id: 'graphic', ...TYPE_DEFAULTS,
      name: '그래픽',
      price: '25,000원 ~',
      priceLabel: 'Infographic, Goods Design',
      thumbnail: IMG + 'ke-goods.jpg',
      thumbnails: [IMG + 'ke-goods.jpg'],
      summary: '인포그래픽 · 굿즈 · 버튜버 디자인 등 로고 외 그래픽 작업입니다.',
      details: ['예산에 맞춰 상의 후 진행'],
    },
  ],

  works: [
    { id: 'w-khronos',   categoryId: 'logo-commercial', title: 'STUDIO KHRONOS',            year: '2026', client: '', image: IMG + 'khronos.jpg',   images: [], description: '눈꽃 오브제와 곡선 스트로크를 더한 스튜디오 로고.', published: true },
    { id: 'w-perdition', categoryId: 'logo-commercial', title: "LAST HUMANITY'S PERDITION", year: '2026', client: '', image: IMG + 'perdition.jpg', images: [], description: '날카로운 세리프와 붉은 섬광으로 종말의 분위기를 표현한 타이틀 로고.', published: true },
    { id: 'w-eclat',     categoryId: 'logo-personal',   title: 'Fairest Éclat',             year: '2026', client: '', image: IMG + 'eclat.jpg',     images: [], description: '리본과 하트 오브제를 엮은 핑크 · 퍼플 톤 로고.', published: true },
    { id: 'w-misobelia', categoryId: 'logo-personal',   title: 'Mis Obelia',                year: '2026', client: '', image: IMG + 'misobelia.jpg', images: [], description: '날개와 체스 오브제를 더한 블루 그라데이션 로고.', published: true },
    { id: 'w-ke',        categoryId: 'logo-personal',   title: 'Ke',                        year: '2026', client: '', image: IMG + 'ke-logo.jpg',   images: [], description: '하트 라인과 반짝이 장식을 더한 이니셜 로고.', published: true },
    { id: 'w-chyaca',    categoryId: 'logo-simple',     title: 'ChyaCa',                    year: '2026', client: '', image: IMG + 'chyaca.jpg',    images: [], description: '블루 그라데이션 한 획으로 이어지는 간결한 타입 로고.', published: true },
    { id: 'w-ke-goods',  categoryId: 'graphic',         title: 'Ke — 포토카드 굿즈',        year: '2026', client: '', image: IMG + 'ke-goods.jpg',  images: [], description: '로고를 활용한 포토카드 앞 · 뒷면 굿즈 디자인.', published: true },
  ],

  hero: {
    enabled: true,            // 배너 활성화
    workIds: ['w-ke-goods', 'w-khronos', 'w-eclat', 'w-misobelia'],
    slides: {},               // { [workId]: { interval: 0(=기본), hidden: false } }
    settings: {
      /* 재생 · 전환 */
      autoplay: true,
      interval: 4,            // 초 (1 ~ 30, 0.5 단위)
      effect: 'slide',        // 'slide' | 'fade' | 'none'
      speed: 500,             // ms (100 ~ 3000)
      easing: 'ease-in-out',  // 'ease-in-out' | 'ease' | 'ease-out' | 'linear'
      loop: true,
      direction: 'forward',   // 'forward' | 'backward'
      startIndex: 0,
      pauseOnHover: true,
      resumeAfter: 3,         // 조작 후 자동 재개 (초, 0 = 즉시)
      /* 조작 */
      drag: true,
      sensitivity: 'mid',     // 'low' | 'mid' | 'high'
      keyboard: true,
      arrows: false,
      /* 인디케이터 */
      dots: true,
      dotStyle: 'dot',        // 'dot' | 'bar' | 'number'
      dotPosition: 'right',   // 'left' | 'center' | 'right'
      dotSize: 8,             // px (4 ~ 16)
      timerBar: false,
      /* 레이아웃 · 이미지 */
      heightDesktop: 480,     // px (320 ~ 800)
      mobileRatio: 'original',// 'original' | '16:9' | '4:3'
      fit: 'cover',           // 'cover' | 'contain'
      focus: 'center',        // 'top' | 'center' | 'bottom'
      overlay: 20,            // % (0 ~ 80)
      /* 캡션 */
      caption: true,
      captionFormat: 'type-year',     // 'type-year' | 'title' | 'title-type-year'
      captionPosition: 'bottom-left', // 'bottom-left' | 'top-left'
    },
  },

  pricing: [
    {
      id: 'g-logo', title: 'LOGO', note: '수정 무제한, 기본 14일 마감, 재작업 1회 무료',
      items: [
        { id: 'p1', name: '개인 소장용', price: '10,000원 ~', description: '기본 14일 마감 · 수정 무제한 · 재작업 1회 무료\n개인 소장 · 비영리 용도. 신청 양식은 토글 참고 부탁드립니다.' },
        { id: 'p2', name: '준상업적 용도', price: '35,000원 ~', description: '기본 14일 마감 · 수정 무제한 · 재작업 1회 무료\n소규모 수익 활동이 포함된 경우입니다. 문의 후 결정해주세요.' },
        { id: 'p3', name: '상업적 용도', price: '150,000원 ~', description: '방송 · 브랜드 등 상업 용도\n방송용 · 굿즈 판매용 등 수익 창출 목적 로고입니다. 저작권 양도는 별도 문의.' },
      ],
    },
    {
      id: 'g-other', title: 'Other than type', note: '생각하신 예산이 있으시다면 편하게 말씀해주세요. 예산에 맞춰 상의 후 작업해드립니다.',
      items: [
        { id: 'p4', name: 'Infographic, Goods Design', price: '25,000원 ~', description: '예산에 맞춰 상의 후 작업\n인포그래픽, 굿즈 디자인 기본 타입입니다.' },
        { id: 'p5', name: 'Goods Design Ⅱ', price: '80,000원 ~', description: '예산에 맞춰 상의 후 작업\n구성 요소가 많은 굿즈 세트 디자인입니다.' },
        { id: 'p6', name: 'Vtuber Design', price: '35,000원 ~', description: '예산에 맞춰 상의 후 작업\n방송 화면 · 대기 화면 등 버튜버 관련 그래픽입니다.' },
      ],
    },
    {
      id: 'g-option', title: 'Option', note: '추가 옵션은 기본 작업에 더해 선택할 수 있습니다.',
      items: [
        { id: 'p7', name: 'ai, psd 파일 원본 제공', price: '25,000원', description: '폰트는 아웃라인 처리 후 전달\n파일 원본을 함께 제공합니다.' },
        { id: 'p8', name: '1회 이상 재작업', price: '+20,000원 ~', description: '기한 14일 리셋 후 작업\n회당 추가되며, 작업 기한은 14일로 다시 리셋한 후 작업합니다.' },
        { id: 'p9', name: '포트폴리오 비공개', price: '25,000원', description: '3개월 이내 공개 요청은 무료\n특정 날짜 공개 요청은 추가금 없이 반영해드립니다.' },
        { id: 'p10', name: '화려함 추가 및 퀄리티업', price: '5,000원', description: '분위기에 맞춰 퀄리티업\n오브제 · 장식 요소를 더해 화려하게 작업합니다.' },
        { id: 'p11', name: '빠른 마감 (당일 / 3일 / 7일)', price: '별도 협의', description: '꼭 미리 연락 부탁드립니다\n날짜와 일정에 따라 금액이 달라집니다.' },
      ],
    },
  ],

  /* 표(Table) 형태 가격표 — #/price-table
   *  columns[0] = 분류 열(같은 분류 행은 세로 병합), columns[1..] = 행 셀(cells). 마지막 열 = 금액(할인 표시 대상)
   *  sale: { on, original(취소선 원가), badge(뱃지 문구) } */
  priceTable: {
    visible: true,
    noteTop: '수정 무제한 · 기본 14일 마감 · 재작업 1회 무료',
    noteBottom: 'Other than type: 생각하신 예산이 있으시다면 편하게 말씀해주세요. 예산에 맞춰 상의 후 작업해드립니다.',
    columns: ['분류', '항목', '금액'],
    groups: [
      { id: 'tg-logo', name: 'LOGO', rows: [
        { id: 'tr1', cells: ['개인 소장용', '10,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr2', cells: ['준상업적 용도', '35,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr3', cells: ['상업적 용도', '150,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
      ] },
      { id: 'tg-other', name: 'Other than type', rows: [
        { id: 'tr4', cells: ['Infographic, Goods Design', '25,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr5', cells: ['Goods Design Ⅱ', '80,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr6', cells: ['Vtuber Design', '35,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
      ] },
      { id: 'tg-option', name: 'Option', rows: [
        { id: 'tr7', cells: ['ai, psd 파일 원본 제공', '25,000원'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr8', cells: ['1회 이상 재작업 (14일 리셋)', '회당 +20,000원 ~'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr9', cells: ['포트폴리오 비공개 (3개월 내 지정 공개 무료)', '25,000원'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr10', cells: ['화려함 추가 및 퀄리티업 추가', '5,000원'], sale: { on: false, original: '', badge: 'Sale' } },
        { id: 'tr11', cells: ['빠른 마감 (당일 / 3일 / 7일)', '별도 문의'], sale: { on: false, original: '', badge: 'Sale' } },
      ] },
    ],
    contacts: [
      ['Mail', 'yrodft1214@naver.com'],
      ['Crepe', 'https://crepe.cm/ko/@utakimid'],
      ['Artmug', 'https://artmug.kr/index.php?channel=view&uid=56426'],
      ['Meenit', 'https://mee.nz/DFXDk4i'],
      ['X', '@utakimid'],
      ['Discord', '.m.1569'],
    ],
  },

  info: {
    specs: [
      { label: '파일 형식', value: 'PNG · JPG' },
      { label: '해상도', value: '300dpi' },
      { label: '기본 사이즈', value: '150 × 100mm' },
      { label: '제공 파일', value: '최종 PNG + 미리보기' },
      { label: '폰트', value: '아웃라인 처리' },
    ],
    process: ['문의 · 견적/일정 확인', '신청서 작성', '입금', '작업 진행 (최종 컨펌 1회)', '파일 수령 확인'],
    notices: [
      { id: 'n1', title: '신청 시 샘플 첨부', body: '참고 샘플은 신청서에 스크린샷으로 첨부해주세요. 번호 · 줄 지정 방식은 받지 않습니다.' },
      { id: 'n2', title: '분위기 조정 안내', body: '어둡고 날카로운 분위기에 특히 자신 있으며, 원하시는 분위기는 웬만하면 모두 맞춰드립니다.\n신청서 확인 후 더 어울리는 요소가 있으면 오브제를 추가하거나 분위기를 조금 조정할 수 있습니다.' },
      { id: 'n3', title: '추가 금액', body: '로고 텍스트 4글자 이상 시 글자당 +4,000원\n빠른 마감(당일/3일/7일): 일정에 따라 5,000 ~ 35,000원\nai, psd 원본 제공: +25,000원\n1회 이상 재작업: 회당 +20,000원 (작업 기간 14일 리셋)\n확정 후 색상 변경 · 색상 추가 · 오브젝트 추가: 개당 +5,000원' },
      { id: 'n4', title: '컨펌 방식', body: '중간 컨펌 없이 최종 컨펌만 진행합니다. 추가 수정 비용과 수정 횟수 제한은 없습니다.\n기본 마감은 결제일로부터 14일이며, 개수당 14일씩 늘어납니다. (3개 신청 시 42일)' },
      { id: 'n5', title: '저작권 및 사용 범위', body: '저작권은 작가에게 있으며 상업적 사용 · 2차 가공은 금지됩니다. 소량 굿즈 제작은 추가금 없이 허용합니다.\n상업적 이용은 가격 책정이 다르므로 먼저 연락 부탁드립니다.' },
    ],
  },
};

/** 카테고리 하나에 빠진 필드를 기본값으로 채움 (구버전 데이터 호환)
 *  thumbnails: 메인 '전체' 탭 타일 이미지 1~10장 (자동 전환). thumbnail = 첫 장 (구버전 호환) */
export const THUMB_MAX = 10;
export const withTypeDefaults = (c) => {
  const out = { ...TYPE_DEFAULTS, priceLabel: '', details: [], ...c };
  const list = Array.isArray(out.thumbnails) ? out.thumbnails.filter(Boolean) : [];
  out.thumbnails = (list.length ? list : [out.thumbnail].filter(Boolean)).slice(0, THUMB_MAX);
  out.thumbnail = out.thumbnails[0] || '';
  return out;
};
