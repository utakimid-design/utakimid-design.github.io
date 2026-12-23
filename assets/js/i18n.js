/**
 * 다국어 (KO 기본 + JA · EN · ZH)
 *  - t(key, vars): UI 문구 사전 (언어별 분리)
 *  - tc(text):     콘텐츠 문구 번역. 기본 콘텐츠(가격표 · 안내 등)는 사전으로 번역하고,
 *                  관리자가 새로 입력한 문구처럼 사전에 없는 문장은 입력한 원문 그대로 보여줍니다.
 *                  금액('150,000원 ~')은 언어별 표기(₩150,000〜 등)로 자동 변환.
 *  - 선택한 언어는 localStorage('uta-lang')에 저장되어 새로고침 후에도 유지됩니다.
 */
export const LANGS = [
  { code: 'ko', label: 'KO', name: '한국어' },
  { code: 'ja', label: 'JA', name: '日本語' },
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'zh', label: 'ZH', name: '简体中文' },
];
const LS_LANG = 'uta-lang';
const FONT_CSS = {
  ja: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap',
  zh: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700&display=swap',
  en: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
};

let current = 'ko';
try { const v = localStorage.getItem(LS_LANG); if (LANGS.some((l) => l.code === v)) current = v; } catch { /* 저장소 접근 불가 → KO */ }
export const getLang = () => current;
export const langInfo = (code = current) => LANGS.find((l) => l.code === code) || LANGS[0];

/** html[lang] 전환 + 해당 언어 웹폰트(Google Fonts) 로드 */
export function applyLang() {
  document.documentElement.lang = current;
  const href = FONT_CSS[current];
  if (href && !document.querySelector(`link[data-font="${current}"]`)) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href; l.dataset.font = current;
    document.head.appendChild(l);
  }
  const d = document.querySelector('meta[name="description"]');
  if (d) d.content = t('meta.desc');
}
export function setLang(code) {
  if (!LANGS.some((l) => l.code === code)) return;
  current = code;
  try { localStorage.setItem(LS_LANG, code); } catch { /* noop */ }
  applyLang();
}

/* =================================================================
   UI 문구 — [ko, ja, en, zh]
   ================================================================= */
const UI = {
  'meta.desc': ['UTA(@utakimid) 로고 · 그래픽 디자인 포트폴리오 및 커미션 안내', 'UTA（@utakimid）ロゴ・グラフィックデザインのポートフォリオとコミッション案内', 'UTA (@utakimid) — logo & graphic design portfolio and commission info', 'UTA（@utakimid）标志 · 平面设计作品集与约稿说明'],
  'lang.label': ['언어 선택', '言語を選択', 'Select language', '选择语言'],

  'nav.home': ['메인으로', 'トップへ', 'Home', '返回首页'],
  'nav.main': ['주 메뉴', 'メインメニュー', 'Main menu', '主菜单'],
  'nav.sub': ['하위 메뉴', 'サブメニュー', 'Submenu', '子菜单'],
  'nav.info': ['안내', 'ご案内', 'Info', '须知'],
  'nav.price': ['가격표', '料金表', 'Pricing', '价目表'],
  'nav.all': ['{name} 전체', '{name} すべて', 'All {name}', '全部{name}'],
  'nav.contact': ['문의하기', 'お問い合わせ', 'Contact', '联系咨询'],
  'nav.contactShort': ['문의', 'お問合せ', 'Contact', '咨询'],
  'nav.openMenu': ['메뉴 열기', 'メニューを開く', 'Open menu', '打开菜单'],
  'nav.closeMenu': ['메뉴 닫기', 'メニューを閉じる', 'Close menu', '关闭菜单'],
  'nav.allMenu': ['전체 메뉴', 'メニュー', 'Menu', '全部菜单'],

  'info.spec': ['기본 작업 사양', '基本仕様', 'Basic specs', '基本规格'],
  'info.process': ['진행 순서', '制作の流れ', 'Process', '流程'],
  'info.notice': ['주의사항', '注意事項', 'Notes', '注意事项'],

  'foot.xAria': ['X 계정 {handle} 새 탭에서 열기', 'Xアカウント {handle} を新しいタブで開く', 'Open X account {handle} in a new tab', '在新标签页打开 X 账号 {handle}'],
  'foot.mail': ['이메일 문의', 'メールで問い合わせ', 'Email', '邮件咨询'],
  'foot.kakao': ['카카오톡 문의', 'カカオトークで問い合わせ', 'KakaoTalk', 'KakaoTalk 咨询'],

  'nf.title': ['페이지를 찾을 수 없습니다', 'ページが見つかりません', 'Page not found', '找不到页面'],
  'nf.desc': ['주소가 바뀌었거나 삭제된 페이지입니다.', 'URLが変更されたか、削除されたページです。', 'The address may have changed or the page was removed.', '地址可能已变更，或页面已被删除。'],
  'nf.back': ['메인으로 돌아가기', 'トップに戻る', 'Back to home', '返回首页'],
  'work.notFound': ['작업물을 찾을 수 없습니다.', '作品が見つかりません。', 'Work not found.', '找不到该作品。'],

  'home.heroAria': ['최근 작업', '最近の作品', 'Recent work', '近期作品'],
  'home.catAria': ['카테고리', 'カテゴリー', 'Categories', '分类'],
  'home.all': ['전체', 'すべて', 'All', '全部'],
  'home.notice': ['안내사항', 'ご案内', 'Notes', '须知'],
  'home.noticeMore': ['안내 전체 보기', '案内をすべて見る', 'View all info', '查看全部须知'],
  'home.empty': ['아직 등록된 작업물이 없습니다.', 'まだ登録された作品はありません。', 'No works yet.', '暂无作品。'],
  'home.more': ['더보기', 'もっと見る', 'View more', '查看更多'],
  'work.zoom': ['{title} 크게 보기', '{title} を拡大表示', 'View {title} larger', '放大查看 {title}'],

  'hero.empty': ['표시할 배너 작업이 없습니다.', '表示するバナー作品がありません。', 'No banner works to show.', '暂无横幅作品。'],
  'hero.prev': ['이전 슬라이드', '前のスライド', 'Previous slide', '上一张'],
  'hero.next': ['다음 슬라이드', '次のスライド', 'Next slide', '下一张'],
  'hero.dots': ['슬라이드 선택', 'スライドを選択', 'Choose slide', '选择幻灯片'],
  'hero.dot': ['{n}번 슬라이드: {title}', 'スライド{n}: {title}', 'Slide {n}: {title}', '第{n}张：{title}'],

  'jump.aria': ['섹션 바로가기', 'セクションへ移動', 'Jump to section', '跳转到版块'],
  'cat.base': ['기본가', '基本料金', 'Base price', '基础价格'],
  'cat.period': ['작업 기간', '納期', 'Turnaround', '工期'],
  'cat.revision': ['수정', '修正', 'Revisions', '修改'],
  'cat.rework': ['재작업', 'リテイク', 'Rework', '重做'],
  'cat.cta': ['이 타입으로 문의하기', 'このタイプで問い合わせる', 'Inquire about this type', '咨询此类型'],

  'info.title': ['안내', 'ご案内', 'Info', '须知'],
  'price.title': ['가격표', '料金表', 'Pricing', '价目表'],
  'price.noDesc': ['상세 설명이 없습니다.', '詳細説明はありません。', 'No details yet.', '暂无详细说明。'],
  'price.note': ['모든 금액은 기본가이며 세부 내용에 따라 달라질 수 있습니다.', '表示料金はすべて基本料金で、内容により変動する場合があります。', 'All prices are starting rates and may vary with the details.', '所有价格均为基础价，可能因具体内容而有所变动。'],
  'price.navAria': ['가격표 · 안내', '料金表・ご案内', 'Pricing · Info', '价目表 · 须知'],
  'info.navAria': ['안내 · 가격표', 'ご案内・料金表', 'Info · Pricing', '须知 · 价目表'],

  'sheet.title': ['가격 한눈에 보기', '料金一覧表', 'Price Sheet', '价目一览表'],
  'sheet.nav': ['표 가격표', '料金一覧', 'Price Table', '价目一览'],
  'sheet.short': ['한눈에 보기 (표)', '一覧表', 'Price sheet', '一览表'],
  'sheet.hint': ['표를 좌우로 밀어 전체 내용을 확인하세요.', '表は左右にスクロールできます。', 'Swipe the table sideways to see everything.', '左右滑动表格查看全部内容。'],
  'sheet.orig': ['정가', '通常価格', 'Regular price', '原价'],
  'sheet.empty': ['등록된 항목이 없습니다.', '登録された項目はありません。', 'No items yet.', '暂无项目。'],

  'lb.close': ['닫기', '閉じる', 'Close', '关闭'],
  'lb.prev': ['이전 이미지', '前の画像', 'Previous image', '上一张图片'],
  'lb.next': ['다음 이미지', '次の画像', 'Next image', '下一张图片'],

  'inq.title': ['이메일 문의', 'メールでのお問い合わせ', 'Email inquiry', '邮件咨询'],
  'inq.descD': ['보내주신 내용은 {email} 으로 전달됩니다.', 'お送りいただいた内容は {email} 宛てに届きます。', 'Your message will be sent to {email}.', '您的内容将发送至 {email}。'],
  'inq.descM': ['{email} 으로 즉시 전달됩니다.', '{email} 宛てにすぐ届きます。', 'Sent straight to {email}.', '将直接发送至 {email}。'],
  'inq.nick': ['이름 / 닉네임', 'お名前／ニックネーム', 'Name / nickname', '姓名 / 昵称'],
  'inq.nickPh': ['활동명 또는 닉네임', '活動名またはニックネーム', 'Your name or handle', '活动名或昵称'],
  'inq.reply': ['회신받을 이메일', '返信先メールアドレス', 'Reply-to email', '回复邮箱'],
  'inq.type': ['작업 타입', '制作タイプ', 'Work type', '项目类型'],
  'inq.other': ['기타', 'その他', 'Other', '其他'],
  'inq.msg': ['문의 내용', 'お問い合わせ内容', 'Message', '咨询内容'],
  'inq.msgPh': ['원하시는 로고 텍스트, 참고 이미지, 용도, 희망 일정을 적어주세요.', 'ご希望のロゴテキスト、参考画像、用途、希望スケジュールをご記入ください。', 'Tell me the logo text, references, intended use and preferred schedule.', '请填写想要的Logo文字、参考图片、用途和期望档期。'],
  'inq.mailto': ['메일 앱으로 열기 (mailto)', 'メールアプリで開く（mailto）', 'Open in mail app (mailto)', '用邮件应用打开（mailto）'],
  'inq.send': ['문의 보내기', '送信する', 'Send inquiry', '发送咨询'],
  'inq.subject': ['[커미션 문의]', '[コミッションのお問い合わせ]', '[Commission inquiry]', '[约稿咨询]'],
  'inq.sample': ['(참고 샘플은 스크린샷으로 첨부해주세요)', '（参考サンプルはスクリーンショットで添付してください）', '(Please attach reference samples as screenshots)', '（参考样例请以截图形式附上）'],
  'inq.errReply': ['회신받을 이메일 형식을 확인해주세요.', '返信先メールアドレスの形式をご確認ください。', 'Please check the reply-to email format.', '请检查回复邮箱格式。'],
  'inq.errRequired': ['필수 항목을 입력해주세요.', '必須項目を入力してください。', 'Please fill in the required fields.', '请填写必填项。'],
  'inq.done': ['메일 앱에 문의 내용을 담았습니다. 보내기를 누르면 전송됩니다.', 'メールアプリに内容を入力しました。送信を押すと送られます。', 'Your inquiry is ready in your mail app — just hit send.', '已在邮件应用中填好内容，点击发送即可。'],
  'load.fail': ['최신 콘텐츠를 불러오지 못해 기본 내용을 표시합니다.', '最新のコンテンツを読み込めなかったため、基本の内容を表示しています。', "Couldn't load the latest content, showing the default.", '无法加载最新内容，正在显示默认内容。'],
};
const IDX = { ko: 0, ja: 1, en: 2, zh: 3 };
export function t(key, vars = {}) {
  const row = UI[key];
  let s = row ? (row[IDX[current]] ?? row[0]) : key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  return s;
}

/* =================================================================
   콘텐츠 문구 — 한국어 원문 → [ja, en, zh]  (업계 용어 기준, 직역 지양)
   ================================================================= */
const COND = ['修正無制限・基本納期14日・リテイク1回無料', 'Unlimited revisions · 14-day turnaround · 1 free rework', '无限次修改 · 默认工期14天 · 免费重做1次'];
const CONTENT_ROWS = [
  /* 카테고리 · 탭 (' - ' 기준으로 나눠서 번역) */
  ['로고', 'ロゴ', 'Logo', '标志'],
  ['상업', '商用', 'Commercial', '商用'],
  ['개인', '個人', 'Personal', '个人'],
  ['간단', '簡易', 'Simple', '简易'],
  ['그래픽', 'グラフィック', 'Graphic', '平面设计'],
  ['기본 14일', '基本14日', '14 days', '默认14天'],
  ['무제한', '無制限', 'Unlimited', '无限次'],
  ['1회 무료', '1回無料', '1 free', '免费1次'],
  ['Ke — 포토카드 굿즈', 'Ke — フォトカードグッズ', 'Ke — Photo card merch', 'Ke — 小卡周边'],

  /* 공통 조건 */
  ['수정 무제한, 기본 14일 마감, 재작업 1회 무료', ...COND],
  ['수정 무제한 · 기본 14일 마감 · 재작업 1회 무료', ...COND],
  ['기본 14일 마감 · 수정 무제한 · 재작업 1회 무료', '基本納期14日・修正無制限・リテイク1回無料', '14-day turnaround · Unlimited revisions · 1 free rework', '默认工期14天 · 无限次修改 · 免费重做1次'],

  /* 가격표 항목 */
  ['개인 소장용', '個人鑑賞用', 'Personal use', '个人自用'],
  ['준상업적 용도', '準商用（収益化等）', 'Semi-commercial', '准商用（含直播打赏等）'],
  ['상업적 용도', '商用利用', 'Commercial use', '商业用途'],
  ['Infographic, Goods Design', 'インフォグラフィック・グッズデザイン', 'Infographic, Goods Design', '信息图 · 周边设计'],
  ['Goods Design Ⅱ', 'グッズデザイン Ⅱ', 'Goods Design Ⅱ', '周边设计 Ⅱ'],
  ['Vtuber Design', 'VTuberデザイン', 'VTuber Design', '虚拟主播设计'],
  ['ai, psd 파일 원본 제공', '元データ（ai・psd）納品', 'Source files (AI/PSD)', '提供源文件（AI/PSD）'],
  ['1회 이상 재작업', '2回目以降のリテイク', 'Additional rework', '追加重做'],
  ['포트폴리오 비공개', '実績公開不可（非公開対応）', 'NDA / Portfolio opt-out', '买断不公开 / 不可展示'],
  ['화려함 추가 및 퀄리티업', '装飾追加・クオリティアップ', 'Extra detail & polish', '细节加量 / 精修升级'],
  ['화려함 추가 및 퀄리티업 추가', '装飾追加・クオリティアップ', 'Extra detail & polish', '细节加量 / 精修升级'],
  ['빠른 마감 (당일 / 3일 / 7일)', 'お急ぎ納品（当日 / 3日 / 7日）', 'Rush delivery (Same-day / 3 days / 7 days)', '加急档期（当天 / 3天 / 7天）'],
  ['별도 협의', '別途ご相談', 'Quote on request', '另行协商'],
  ['별도 문의', '別途お問い合わせ', 'Contact for quote', '另行咨询'],
  ['회당 +20,000원 ~', '1回につき +₩20,000〜', '+₩20,000~ per round', '每次 +₩20,000起'],
  ['신청 양식', 'お申し込みフォーム', 'Request form', '申请表'],
  ['토글 참고 부탁드립니다.', 'トグル内をご参照ください。', 'Please see the toggle.', '请参考折叠栏内容。'],
  ['작업 기한은 14일로 다시 리셋한 후 작업합니다.', '納期は14日にリセットしてから制作します。', 'The 14-day turnaround restarts for each round.', '工期将重新计为14天后制作。'],
  ['3개월 이내 몇 월 며칠에 공개해주세요, 라는 요청은 추가금 없이 반영해드립니다.', '「3か月以内の○月○日に公開してほしい」というご要望は追加料金なしで対応します。', 'Requests like “please publish on a set date within 3 months” are free of charge.', '如要求“在3个月内的某月某日公开”，不另收费。'],
  ['날짜와 저의 일정에 따라 금액이 달라집니다. 꼭 미리 연락 부탁드립니다.', '日程と私のスケジュールにより料金が変わります。必ず事前にご連絡ください。', 'The price depends on the date and my schedule. Please contact me in advance.', '价格根据日期和我的档期而定，请务必提前联系。'],
  ['구분', '項目', 'Item', '项目'],
  ['분류', 'カテゴリー', 'Category', '分类'],
  ['항목', '項目', 'Item', '项目'],
  ['금액', '料金', 'Price', '价格'],
  ['1회 이상 재작업 (14일 리셋)', '2回目以降のリテイク（納期14日リセット）', 'Additional rework (14-day turnaround restarts)', '追加重做（工期重置为14天）'],
  ['포트폴리오 비공개 (3개월 내 지정 공개 무료)', '実績公開不可（3か月以内の公開日指定は無料）', 'NDA / Portfolio opt-out (free if published within 3 months)', '买断不公开 / 不可展示（3个月内指定公开免费）'],
  ['Other than type: 생각하신 예산이 있으시다면 편하게 말씀해주세요. 예산에 맞춰 상의 후 작업해드립니다.', 'Other than type：ご予算がお決まりでしたらお気軽にお知らせください。ご予算に合わせてご相談のうえ制作いたします。', 'Other than type: If you have a budget in mind, just let me know — we can talk it through and work within it.', 'Other than type：如有预算，欢迎直接告诉我，我会根据预算与您沟通后进行制作。'],
  ['가격', '料金', 'Price', '价格'],
  ['비고', '備考', 'Notes', '备注'],
  ['채널', 'チャンネル', 'Channel', '渠道'],
  ['연락처', '連絡先', 'Contact', '联系方式'],

  /* 가격표 그룹 설명 */
  ['생각하신 예산이 있으시다면 편하게 말씀해주세요. 예산에 맞춰 상의 후 작업해드립니다.', 'ご予算がお決まりでしたらお気軽にお知らせください。ご予算に合わせてご相談のうえ制作いたします。', 'If you have a budget in mind, just let me know — we can talk it through and work within it.', '如有预算，欢迎直接告诉我，我会根据预算与您沟通后进行制作。'],
  ['추가 옵션은 기본 작업에 더해 선택할 수 있습니다.', '追加オプションは基本料金に加えてお選びいただけます。', 'Add-ons can be chosen on top of the base work.', '可在基础项目之外加选以下附加项。'],

  /* 가격표 항목 상세 (줄 단위) */
  ['개인 소장 · 비영리 용도. 신청 양식은 토글 참고 부탁드립니다.', '個人鑑賞・非営利目的向けです。お申し込みフォームはトグル内をご参照ください。', 'For personal, non-profit use. Please see the toggle for the request form.', '适用于个人收藏及非营利用途。申请表请参考折叠栏内容。'],
  ['소규모 수익 활동이 포함된 경우입니다. 문의 후 결정해주세요.', '小規模な収益活動を含む場合です。お問い合わせのうえご判断ください。', 'For small-scale monetized activity. Please ask before deciding.', '适用于包含小规模盈利活动的情况，请咨询后再决定。'],
  ['방송 · 브랜드 등 상업 용도', '配信・ブランドなどの商用利用', 'Streaming, brands and other commercial use', '直播、品牌等商业用途'],
  ['방송용 · 굿즈 판매용 등 수익 창출 목적 로고입니다. 저작권 양도는 별도 문의.', '配信用・グッズ販売用など、収益化を目的としたロゴです。著作権譲渡は別途ご相談ください。', 'Logos for monetized use such as streaming or merchandise. Copyright transfer is quoted separately.', '用于直播、周边售卖等盈利目的的标志。版权转让请另行咨询。'],
  ['예산에 맞춰 상의 후 작업', 'ご予算に合わせてご相談のうえ制作', 'Scoped to your budget after a quick chat', '根据预算沟通后制作'],
  ['인포그래픽, 굿즈 디자인 기본 타입입니다.', 'インフォグラフィック・グッズデザインの基本タイプです。', 'Standard infographic and merchandise design.', '信息图、周边设计的基础类型。'],
  ['구성 요소가 많은 굿즈 세트 디자인입니다.', '構成要素の多いグッズセットのデザインです。', 'Merchandise set design with many components.', '包含较多元素的周边套装设计。'],
  ['방송 화면 · 대기 화면 등 버튜버 관련 그래픽입니다.', '配信画面・待機画面などVTuber向けのグラフィックです。', 'VTuber graphics such as stream overlays and standby screens.', '直播画面、待机画面等虚拟主播相关设计。'],
  ['폰트는 아웃라인 처리 후 전달', 'フォントはアウトライン化して納品', 'Fonts are outlined before delivery', '字体转曲后交付'],
  ['파일 원본을 함께 제공합니다.', '元データを併せてお渡しします。', 'Original working files are included.', '同时提供源文件。'],
  ['기한 14일 리셋 후 작업', '納期を14日にリセットして制作', 'Turnaround resets to 14 days', '工期重置为14天后制作'],
  ['회당 추가되며, 작업 기한은 14일로 다시 리셋한 후 작업합니다.', '1回ごとに加算され、納期は14日にリセットしてから制作します。', 'Charged per round; the 14-day turnaround restarts each time.', '按次加收，工期将重新计为14天。'],
  ['3개월 이내 공개 요청은 무료', '3か月以内の公開日指定は無料', 'Free if publishing is only delayed (within 3 months)', '3个月内指定公开日期免费'],
  ['특정 날짜 공개 요청은 추가금 없이 반영해드립니다.', '特定日の公開リクエストは追加料金なしで対応します。', 'Requests to publish on a specific date are honored at no extra cost.', '指定日期公开的要求不另收费。'],
  ['분위기에 맞춰 퀄리티업', '雰囲気に合わせてクオリティアップ', 'Polished to match the mood', '根据风格进行精修'],
  ['오브제 · 장식 요소를 더해 화려하게 작업합니다.', 'オブジェや装飾を加えて華やかに仕上げます。', 'Adds ornaments and decorative elements for a richer look.', '增加装饰元素，使设计更加华丽。'],
  ['꼭 미리 연락 부탁드립니다', '必ず事前にご連絡ください', 'Please contact me in advance', '请务必提前联系'],
  ['날짜와 일정에 따라 금액이 달라집니다.', '日程とスケジュールにより料金が変わります。', 'The price varies with the date and my schedule.', '价格根据日期和档期而定。'],

  /* 기본 작업 사양 · 진행 순서 */
  ['파일 형식', 'ファイル形式', 'File format', '文件格式'],
  ['해상도', '解像度', 'Resolution', '分辨率'],
  ['기본 사이즈', '基本サイズ', 'Default size', '默认尺寸'],
  ['제공 파일', '納品ファイル', 'Deliverables', '交付文件'],
  ['최종 PNG + 미리보기', '最終PNG＋プレビュー', 'Final PNG + preview', '最终PNG + 预览图'],
  ['폰트', 'フォント', 'Fonts', '字体'],
  ['아웃라인 처리', 'アウトライン化', 'Outlined', '转曲处理'],
  ['문의 · 견적/일정 확인', 'お問い合わせ・見積もり／日程確認', 'Inquiry · quote & schedule check', '咨询 · 确认报价与档期'],
  ['신청서 작성', '申込書の記入', 'Fill out the request form', '填写申请表'],
  ['입금', 'お支払い', 'Payment', '付款'],
  ['작업 진행 (최종 컨펌 1회)', '制作（最終確認1回）', 'Production (one final review)', '制作（最终确认1次）'],
  ['파일 수령 확인', '納品データの受け取り確認', 'Confirm file delivery', '确认收到文件'],

  /* 주의사항 (제목 · 본문 줄 단위) */
  ['신청 시 샘플 첨부', 'お申し込み時のサンプル添付', 'Attach samples when applying', '申请时请附参考样例'],
  ['참고 샘플은 신청서에 스크린샷으로 첨부해주세요. 번호 · 줄 지정 방식은 받지 않습니다.', '参考サンプルは申込書にスクリーンショットで添付してください。番号・行の指定による方法はお受けしていません。', 'Please attach reference samples to the form as screenshots. References by number or line are not accepted.', '参考样例请以截图形式附在申请表中，不接受以编号或行号指定的方式。'],
  ['분위기 조정 안내', '雰囲気の調整について', 'About mood adjustments', '关于风格调整'],
  ['어둡고 날카로운 분위기에 특히 자신 있으며, 원하시는 분위기는 웬만하면 모두 맞춰드립니다.', 'ダークでシャープな雰囲気を特に得意としていますが、ご希望の雰囲気にはほぼ対応いたします。', 'Dark, sharp moods are my specialty, but I can match almost any mood you have in mind.', '尤其擅长暗黑、锐利的风格，您想要的氛围基本都能满足。'],
  ['신청서 확인 후 더 어울리는 요소가 있으면 오브제를 추가하거나 분위기를 조금 조정할 수 있습니다.', '申込書を確認し、より合う要素があればオブジェを追加したり雰囲気を少し調整したりすることがあります。', 'After reviewing your form, I may add objects or slightly adjust the mood if something fits better.', '查看申请表后，如有更合适的元素，可能会添加装饰或略微调整风格。'],
  ['추가 금액', '追加料金', 'Additional fees', '额外费用'],
  ['로고 텍스트 4글자 이상 시 글자당 +4,000원', 'ロゴテキストが4文字以上の場合、1文字につき +₩4,000', 'Logo text of 4+ characters: +₩4,000 per character', 'Logo文字4个字以上时，每字 +₩4,000'],
  ['빠른 마감(당일/3일/7일): 일정에 따라 5,000 ~ 35,000원', 'お急ぎ納品（当日／3日／7日）：日程により ₩5,000〜₩35,000', 'Rush delivery (same-day / 3 / 7 days): ₩5,000–₩35,000 depending on schedule', '加急档期（当天/3天/7天）：根据档期 ₩5,000～₩35,000'],
  ['ai, psd 원본 제공: +25,000원', '元データ（ai・psd）納品：+₩25,000', 'Source files (AI/PSD): +₩25,000', '提供源文件（AI/PSD）：+₩25,000'],
  ['1회 이상 재작업: 회당 +20,000원 (작업 기간 14일 리셋)', '2回目以降のリテイク：1回につき +₩20,000（納期14日リセット）', 'Additional rework: +₩20,000 per round (14-day turnaround restarts)', '追加重做：每次 +₩20,000（工期重置为14天）'],
  ['확정 후 색상 변경 · 색상 추가 · 오브젝트 추가: 개당 +5,000원', '確定後の色変更・色追加・オブジェ追加：1点につき +₩5,000', 'Color changes, extra colors or objects after approval: +₩5,000 each', '确认后更改颜色、增加颜色或装饰：每项 +₩5,000'],
  ['컨펌 방식', '確認方法', 'Review process', '确认方式'],
  ['중간 컨펌 없이 최종 컨펌만 진행합니다. 추가 수정 비용과 수정 횟수 제한은 없습니다.', '途中確認はなく、最終確認のみ行います。追加の修正費用や回数制限はありません。', 'There are no mid-way check-ins — only a final review. Revisions are free and unlimited.', '不进行中途确认，仅做最终确认。修改不额外收费，也不限次数。'],
  ['기본 마감은 결제일로부터 14일이며, 개수당 14일씩 늘어납니다. (3개 신청 시 42일)', '基本納期はお支払い日から14日で、1点ごとに14日ずつ延びます。（3点の場合42日）', 'Standard turnaround is 14 days from payment, plus 14 days per additional piece (3 pieces = 42 days).', '默认工期为付款日起14天，每多一件增加14天。（3件为42天）'],
  ['저작권 및 사용 범위', '著作権と利用範囲', 'Copyright & usage', '版权与使用范围'],
  ['저작권은 작가에게 있으며 상업적 사용 · 2차 가공은 금지됩니다. 소량 굿즈 제작은 추가금 없이 허용합니다.', '著作権は作者に帰属し、商用利用・二次加工は禁止です。少量のグッズ制作は追加料金なしで可能です。', 'Copyright remains with the artist; commercial use and derivative edits are not allowed. Small-batch merchandise is permitted at no extra cost.', '版权归作者所有，禁止商用及二次加工。少量周边制作无需额外费用。'],
  ['상업적 이용은 가격 책정이 다르므로 먼저 연락 부탁드립니다.', '商用利用は料金設定が異なるため、先にご連絡ください。', 'Commercial use is priced differently, so please reach out first.', '商业用途定价不同，请先与我联系。'],
];
const CONTENT = new Map(CONTENT_ROWS.map(([ko, ...rest]) => [ko, rest]));

/** 금액 표기: '150,000원 ~' → ₩150,000〜(JA) / ₩150,000~(EN) / ₩150,000起(ZH) */
function money(s) {
  const out = s.replace(/(\d{1,3}(?:,\d{3})+|\d+)\s*원/g, '₩$1');
  if (out === s) return s;
  return out.replace(/\s*~\s*$/, current === 'ja' ? '〜' : current === 'zh' ? '起' : '~');
}

/** 콘텐츠 문구 번역 (사전 → 줄 단위 → ' - ' 구분 → 금액 변환 → 원문) */
export function tc(s) {
  if (current === 'ko' || s == null || s === '') return s;
  const str = String(s);
  const hit = CONTENT.get(str.trim());
  if (hit) return hit[IDX[current] - 1];
  if (str.includes('\n')) return str.split('\n').map(tc).join('\n');
  if (/\s-\s/.test(str)) return str.split(/\s+-\s+/).map(tc).join(' - ');
  return money(str);
}
