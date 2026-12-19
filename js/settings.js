/**
 * settings.js — 통합 설정, 글꼴 및 책등 색상 모드
 * 글꼴은 사용자의 운영체제에 설치된 폰트를 우선 사용함.
 */

// 상수 선언: 선택한 글꼴 ID와 CSS font-family의 대응표임.
const FONT_OPTIONS = {
  sans: 'Arial, "Noto Sans KR", "Malgun Gothic", sans-serif',
  serif: 'Georgia, "Noto Serif KR", Batang, "AppleMyungjo", serif',
  system: 'system-ui, "Noto Sans KR", "Malgun Gothic", sans-serif',
  mono: '"Courier New", "D2Coding", "Malgun Gothic", monospace',
  rounded: '"Arial Rounded MT Bold", "Nanum Gothic", "Malgun Gothic", sans-serif',
  cute: '"Jua", "Arial Rounded MT Bold", "Nanum Gothic", "Malgun Gothic", sans-serif',
  soft: '"Gowun Dodum", "Nanum Gothic", "Malgun Gothic", sans-serif' 
};

// 이름 있는 함수 정의: 저장된 옵션을 CSS 변수와 설정 입력 요소에 반영함.
function applyPreferences() {
  // 조건문: 귀여운 웹 글꼴을 선택한 경우에만 Google Fonts 스타일시트를 연결함.
  if(['cute','soft'].includes(preferences.font)&&!$('rounded-web-fonts')){
    const link=document.createElement('link');link.id='rounded-web-fonts';link.rel='stylesheet';
    link.href='https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap';
    document.head.appendChild(link);
  }
  const font = FONT_OPTIONS[preferences.font] || FONT_OPTIONS.sans;
  document.documentElement.style.setProperty('--app-font', font);
  $('font-select').value = preferences.font;
  $('spine-mode').value = preferences.colorMode;
  $('color-mode-hint').hidden = preferences.colorMode !== 'cover';
}

// 클릭 이벤트 등록: 설정 메뉴를 열기 전 현재 상태를 표시함.
$('open-settings').addEventListener('click', () => {
  applyPreferences();
  $('settings-dialog').showModal();
});
// click 이벤트 등록: close-settings — 클릭했을 때 연결된 기능을 실행함.
$('close-settings').addEventListener('click', () => $('settings-dialog').close());

// change 이벤트 등록: 글꼴을 선택하면 화면 전체에 실시간으로 적용함.
$('font-select').addEventListener('change', event => {
  preferences.font = Object.hasOwn(FONT_OPTIONS,event.target.value)?event.target.value:'sans';
  savePreferences();
  applyPreferences();
});

// change 이벤트 등록: 장르 색상과 표지 대표 색상 중 책장 표시 방식을 바꿈.
$('spine-mode').addEventListener('change', event => {
  preferences.colorMode = event.target.value === 'cover' ? 'cover' : 'genre';
  savePreferences();
  applyPreferences();
  renderShelf();
});

