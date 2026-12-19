/* themes.js — 흑백 화면 테마 설정. 기능별 주석은 함수, 선언문, 이벤트 및 메소드의 역할을 설명함. */
/**
 * themes.js — 라이트·다크 모드 전환을 담당함.
 * UI 색은 CSS 변수로 관리하고 장르 색은 독립적으로 처리함.
 */
// 이름 있는 함수 정의: 현재 테마를 HTML data-theme 속성과 버튼의 상태에 반영함.
function applyTheme(){
  // 상수 선언: dark 값을 현재 실행 범위에서 사용함.
  const dark = themeSetting.id === 'black';
  document.documentElement.dataset.theme = dark ? 'black' : 'white';
  // 상수 선언: control 값을 현재 실행 범위에서 사용함.
  const control = $('theme-settings');
  control.textContent = t(dark ? 'lightMode' : 'darkMode');
  control.setAttribute('aria-pressed', String(dark));
}
// click 이벤트 등록: theme-settings — 클릭했을 때 연결된 기능을 실행함.
$('theme-settings').addEventListener('click', () => {
  themeSetting = {id: themeSetting.id === 'black' ? 'white' : 'black'};
  localStorage.setItem(THEME_KEY, JSON.stringify(themeSetting));
  applyTheme();
});
