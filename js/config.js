/**
 * config.js
 * 공통 설정: 저장 키, 이전 버전 데이터 이전, 장르/테마 목록, 공유 상태와 보조 함수. 다른 모든 JS보다 먼저 실행해야 함.
 * 주석은 기능 단위뿐 아니라 각 실행문의 목적까지 설명함.
 */

// localStorage에 저장할 때 사용하는 고유한 키 이름임.
const STORAGE_KEY = 'whos-bookcase-v1';
// localStorage에 저장할 때 사용하는 고유한 키 이름임.
const OWNER_KEY = 'whos-bookcase-owner-v1';
// 상수 선언: 전체 제목을 독립된 키로 저장해 기존 소유자 이름과 구분함.
const TITLE_KEY = 'whos-bookcase-title-v13';
// 상수 선언: 글꼴 및 책등 색상 모드를 저장할 키임.
const PREFERENCES_KEY = 'whos-bookcase-preferences-v13';
// localStorage에 저장할 때 사용하는 고유한 키 이름임.
const GENRE_KEY = 'whos-bookcase-genres-v1';
// localStorage에 저장할 때 사용하는 고유한 키 이름임.
const THEME_KEY = 'whos-bookcase-theme-v1';
// 이 구간에서 사용할 지역 변수를 선언하여 계산값 또는 DOM 요소를 보관함.
const $ = id => document.getElementById(id);
// 이 구문은 위에서 설명한 기능에 필요한 값·속성·실행 순서를 설정함.
// 이전 Who's Bookshelf 기록을 보존함.
// 구버전 Bookshelf 저장 키와 새 Bookcase 저장 키를 대응시켜 이전 데이터도 사용할 수 있게 함.
const previousKeys = {
// 이 구문은 위에서 설명한 기능에 필요한 값·속성·실행 순서를 설정함.
  [STORAGE_KEY]:'whos-bookshelf-v1', [OWNER_KEY]:'whos-bookshelf-owner-v1',
// 이 구문은 위에서 설명한 기능에 필요한 값·속성·실행 순서를 설정함.
  [GENRE_KEY]:'whos-bookshelf-genres-v1', [THEME_KEY]:'whos-bookshelf-theme-v1'
// 앞에서 시작한 함수/조건문/반복문/이벤트 처리 구간을 닫음.
};
// 구버전 Bookshelf 저장 키와 새 Bookcase 저장 키를 대응시켜 이전 데이터도 사용할 수 있게 함.
for (const [key, oldKey] of Object.entries(previousKeys)) {
// 브라우저에 이미 저장된 문자열 값을 읽음. 값이 없으면 null을 반환함.
  if (localStorage.getItem(key) === null && localStorage.getItem(oldKey) !== null) {
// 브라우저에 이미 저장된 문자열 값을 읽음. 값이 없으면 null을 반환함.
    localStorage.setItem(key, localStorage.getItem(oldKey));
// 앞에서 시작한 함수/조건문/반복문/이벤트 처리 구간을 닫음.
  }
// 앞에서 시작한 함수/조건문/반복문/이벤트 처리 구간을 닫음.
}
// 새 사용자에게 기본 제공할 장르 이름과 색상 코드임.
const defaultGenres = {'Uncategorized':'#c4b9aa','Fiction':'#b4c7b1','Essay':'#d8b3a6','Humanities':'#a9c4d4','Self-help':'#e9ce8c','Science':'#c9b9d9'};
// 흑백 라이트 및 다크 모드만 지원함.
const themes = {white: 'Light', black: 'Dark'};
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function readJSON(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return value && typeof value === 'object' ? value : fallback; } catch { return fallback; } }
// 책 한 권을 객체로 저장하는 배열을 로드함.
let books = readJSON(STORAGE_KEY, []);
// 데이터가 없거나 입력값이 잘못된 경우를 걸러 오류와 잘못된 저장을 방지함.
if (!Array.isArray(books)) books = [];
// 반복문: 기존 문자열 문장과 메모를 날짜를 가진 객체로 이전함.
// 기존 날짜를 추측하지 않고 빈 문자열을 넣음.
// 이름 있는 함수 정의: 이전 버전 책과 문장·메모의 저장 구조를 날짜 객체로 변환함.
function normalizeBooks(list) {
  return list.filter(book=>book && typeof book==='object' && book.id!=null).map(book=>{
    const notes = values => (Array.isArray(values)?values:[]).map(entry=>typeof entry==='string'?{text:entry,date:''}:{text:String(entry?.text||''),date:validDate(entry?.date)?entry.date:''});
    return {...book, comments:notes(book.comments), sentences:notes(book.sentences),
      startedAt:validDate(book.startedAt)?book.startedAt:'',
      finishedAt:validDate(book.finishedAt)?book.finishedAt:'',
      lastReadAt:validDate(book.lastReadAt)?book.lastReadAt:'',
      coverColor:/^#[0-9a-f]{6}$/i.test(book.coverColor||'')?book.coverColor:''
    };
  });
}
books = normalizeBooks(books);
// 기존 저장 데이터를 손상 없이 날짜 구조로 이전함.
localStorage.setItem(STORAGE_KEY,JSON.stringify(books));
// 상수와 변수 선언: 사용자의 전체 제목과 화면 설정을 복원함.
let bookcaseTitle=localStorage.getItem(TITLE_KEY);
if(bookcaseTitle===null) {
  bookcaseTitle=(localStorage.getItem(OWNER_KEY)||'Who')+"'s Bookcase";
  localStorage.setItem(TITLE_KEY,bookcaseTitle);
}
let preferences=readJSON(PREFERENCES_KEY,{font:'sans',colorMode:'genre'});
preferences={font:['sans','serif','system','mono','rounded','cute','soft'].includes(preferences.font)?preferences.font:'sans',colorMode:preferences.colorMode==='cover'?'cover':'genre'};

// 새 사용자에게 기본 제공할 장르 이름과 색상 코드임.
const storedGenres = readJSON(GENRE_KEY, null);
// 이미 저장된 장르 목록을 우선하고 삭제한 장르가 다시 생기지 않도록 처리함.
const genreListVersion = localStorage.getItem('whos-bookcase-genre-list-v12');
let genres = Object.assign(Object.create(null), genreListVersion === '1' && storedGenres ? {'Uncategorized':'#c4b9aa'} : defaultGenres, storedGenres||{});
for (const book of books) if (book.genre && !Object.hasOwn(genres,book.genre)) genres[book.genre]='#a5a5a5';
localStorage.setItem(GENRE_KEY,JSON.stringify(genres));
localStorage.setItem('whos-bookcase-genre-list-v12','1');
// 마지막 테마를 복원하며 저장값이 없으면 흰색 라이트 모드를 사용함.
let themeSetting = readJSON(THEME_KEY, {id:'white'});
// 이전 어두운 테마 선택값을 다크 모드로 이전함.
themeSetting = {id: ['black','gray','blue','darkgreen'].includes(themeSetting.id) ? 'black' : 'white'};
localStorage.setItem(THEME_KEY, JSON.stringify(themeSetting));
// 선택한 책, 상세 페이지의 책, 현재 메모 종류 등을 기억하는 공유 상태임.
let selectedId = null, currentId = null, noteType = 'comments';
// 수정 중인 메모의 배열 위치임. null이면 새 항목을 추가하는 상태임.
let editingNoteIndex = null;
// 드래그 중인 책의 고유 ID를 기억함.
let draggedBookId = null;
let deleteMode = false;
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function saveBooks(){
  localStorage.setItem(STORAGE_KEY,JSON.stringify(books));
}
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function saveGenres(){
  localStorage.setItem(GENRE_KEY,JSON.stringify(genres));
}
// 이름 있는 함수 정의: 사용자 설정을 로컬 저장소에 저장함.
function savePreferences(){localStorage.setItem(PREFERENCES_KEY,JSON.stringify(preferences));}
// 이름 있는 함수 정의: 현재 기기의 현지 날짜를 YYYY-MM-DD로 계산함.
function todayDate(){const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');}
// 이름 있는 함수 정의: 날짜 문자열이 실제 달력에 존재하는 날짜인지 확인함.
function validDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return !Number.isNaN(date.getTime())&&date.toISOString().slice(0,10)===value;
}
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function currentBook(){return books.find(b=>b.id===currentId);}
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function bookWidth(pages){return Math.min(86, 28+Math.max(0, Math.floor((Number(pages)-1)/100))*8);}
// 이름 있는 함수를 정의함. 이 함수는 필요할 때 다른 이벤트 처리 함수에서 호출됨.
function colorForGenre(name){return genres[name] || genres['Uncategorized'] || genres['미분류'] || '#c4b9aa';}

// 외부 표지 주소는 HTTPS만 허용하고 올바르지 않은 주소를 거부함.
// 이름 있는 함수 정의: HTTPS 표지 주소를 검증하여 안전한 이미지 주소만 반환함.
function safeCoverURL(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value).trim());
    if (url.protocol === 'http:' && (url.hostname === 'books.google.com' || url.hostname === 'books.googleusercontent.com' || url.hostname === 'covers.openlibrary.org')) url.protocol='https:';
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
// HTTPS 서버 없이 실행하는 환경에도 고유 ID 생성 대체 방식을 제공함.
// 이름 있는 함수 정의: 모든 책을 고유하게 구별할 수 있는 문자열 ID를 생성함.
function makeBookID() {
  return globalThis.crypto?.randomUUID?.() || 'book-' + Date.now() + '-' + Math.random().toString(36).slice(2);
}
// 책등 색의 상대 명도에 따라 검정 또는 흰색 글자색을 선택함.
// 이름 있는 함수 정의: 책등 배경의 명도를 계산하여 읽기 쉬운 흰색 또는 검은색 글씨를 선택함.
function spineTextColor(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#171717';
  const channels = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
    .map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return channels[0]*.2126 + channels[1]*.7152 + channels[2]*.0722 > .179 ? '#171717' : '#fff';
}
