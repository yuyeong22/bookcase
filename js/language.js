/* language.js — 언어 선택 및 설정 저장. 기능별 주석은 함수, 선언문, 이벤트 및 메소드의 역할을 설명함. */
/* 언어 변경 시 저장한 도서 데이터는 수정하지 않음. */
// click 이벤트 등록: language-settings — 클릭했을 때 연결된 기능을 실행함.
$('language-settings').addEventListener('click', () => $('language-dialog').showModal());
// click 이벤트 등록: close-language — 클릭했을 때 연결된 기능을 실행함.
$('close-language').addEventListener('click', () => $('language-dialog').close());
document.querySelectorAll('[data-language]').forEach(button => {
  // click 이벤트 등록: 해당 요소 — 클릭했을 때 연결된 기능을 실행함.
  button.addEventListener('click', () => {
    currentLanguage = button.dataset.language;
    localStorage.setItem(LANGUAGE_KEY, currentLanguage);
    applyLanguage();
    $('language-dialog').close();
  });
});
