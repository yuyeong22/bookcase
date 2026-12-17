# BookCase v14 — 코드 구조, 기능별 설명 및 Flow

## 1. 전체 프로그램 개요

실제 책장 형태의 독서 기록 웹사이트를 HTML, CSS, JavaScript 기반으로 구현함.
v13에서 사용하던 Google 계정 인증·동기화 코드를 제거하고, 브라우저 localStorage와 JSON 백업·복구를 독립적으로 관리함. 외부 도서 검색 API와 웹 글꼴 요청은 유지하되 독서 기록 자체를 외부 데이터베이스로 전송하지 않음.

### 주요 구현 목표

- 책을 실제 선반에 꽂는 것처럼 표현함.
- 전체 페이지 수를 책등 두께로 시각화함.
- API를 이용하여 수기 입력 부담을 줄임.
- 표지 자동 대표색 및 사용자 지정 스포이드 색상을 지원함.
- 독서 진행률, 날짜, 인상 깊은 문장과 메모를 저장함.
- 장르, 테마, 제목, 글꼴, 언어로 화면을 개인화함.
- 로그인 없이 JSON 파일을 통해 데이터를 다른 기기로 옮길 수 있게 함.

## 2. 전체 프로젝트 파일 구조

```text
BookCase-v14/
├── index.html                     화면 및 입력 폼 구조
├── css/
│   └── style.css                  무채색 디자인과 책장 UI
├── js/
│   ├── config.js                  공통 변수·저장·날짜·초기 데이터 이전
│   ├── i18n.js                    한영 번역 사전과 적용 함수
│   ├── owner.js                   책장 전체 제목
│   ├── genres.js                  장르 선택·추가·색상·삭제
│   ├── themes.js                  라이트·다크 모드
│   ├── settings.js                글꼴·책등 색상 방식
│   ├── cover-colors.js            표지 자동색·스포이드
│   ├── shelf.js                   책장 렌더링·두께·드래그
│   ├── detail.js                  표지·서지·진행률·독서 날짜
│   ├── book-actions.js            책 추가·수정·삭제
│   ├── notes.js                   문장·메모 및 날짜
│   ├── language.js                언어 선택과 저장
│   ├── book-search.js             도서 API 검색·자동 입력
│   ├── backup.js                  JSON 백업 및 복구
│   └── app.js                     프로그램 초기화
├── README.md                      사용 방법 및 API 키 등록
└── BookCase_v14_코드구조_및_Flow.md
```

총 15개 JavaScript 파일을 사용함. HTML과 CSS도 각 기능별 설명 주석을 포함함.

| 영역 | 관련 파일 | 책임 |
|---|---|---|
| 기반 | config.js, app.js | 상태 복원 및 초기 실행을 담당함. |
| 인터페이스 | index.html, style.css | 화면의 구조 및 디자인을 제공함. |
| 개인화 | owner.js, themes.js, genres.js, settings.js, i18n.js, language.js | 개인 설정을 관리함. |
| 도서·책장 | shelf.js, book-actions.js, detail.js, notes.js | 등록한 도서와 독서 기록의 CRUD를 처리함. |
| 외부 데이터 및 색상 | book-search.js, cover-colors.js | 검색 API 연동 및 표지 분석을 처리함. |
| 데이터 보존 | backup.js | JSON 내보내기와 복구를 독립적으로 처리함. |

## 3. 전체 프로그램 Flow

```mermaid
flowchart TD
    A[index.html 열기] --> B[HTML 및 CSS 로드]
    B --> C[config.js: localStorage 복원]
    C --> D[기능별 JS의 함수와 이벤트 등록]
    D --> E[app.js 초기화]
    E --> F[테마·언어·글꼴·제목 적용]
    F --> G[renderShelf 책장 렌더링]
    G --> H{사용자 입력}
    H --> I[도서 검색 및 등록]
    H --> J[상세 기록 편집]
    H --> K[개인화 설정]
    H --> L[JSON 백업·복구]
    I --> M[공유 데이터 변경]
    J --> M
    K --> M
    M --> N[localStorage 저장]
    N --> O[화면 다시 렌더링]
    L --> P[JSON 다운로드]
    L --> Q[파일 검증·복구 확인]
    Q --> N
```

### 데이터와 화면의 상호작용

1. 사용자가 HTML 버튼, 입력 폼 또는 책등을 조작함.
2. 연결된 JavaScript 이벤트 리스너가 실행됨.
3. 입력값 유효성을 확인한 뒤 books 배열 또는 개인 설정 객체를 변경함.
4. localStorage에 변경한 데이터를 JSON 문자열 형태로 저장함.
5. 관련 렌더링 함수로 DOM을 업데이트함.

핵심 설계는 상태 값과 DOM 표시를 구분하는 것임. 예를 들어 화면에 표시된 책 제목만 직접 변경하면 새로고침 뒤에는 기존 저장값이 표시되므로 먼저 books 배열에서 해당 책의 값을 바꾸고 저장하는 것이 필요함.

## 4. index.html — 화면 구조 및 스크립트 연결

### 4.1 화면 영역

- masthead: 책장 전체 제목과 도서 수를 표시함.
- shelf-view: 두 개의 선반과 책 추가, 삭제, 다크 모드, Settings 버튼을 배치함.
- detail-view: 책 표지, 색상칩, 서지 정보, 진행률, 날짜, 문장·메모를 표시함.
- dialog 요소: 검색, 책 등록·수정, 메모, 날짜, 진행률, 제목, 설정, 장르, 언어, 표지 스포이드를 팝업으로 제공함.

```html
<div id="cover-color-controls" class="cover-color-controls">
  <button id="cover-color-pick" class="color-chip" type="button" data-i18n-title="pickCoverColor">
    <span id="cover-color-swatch" class="color-swatch" aria-hidden="true"></span>
    <span id="cover-color-value"></span>
    <span aria-hidden="true" class="chip-pencil">⌁</span>
  </button>
</div>
```

색상칩 자체에 버튼 기능을 부여함. span 요소로 현재 색과 HEX를 표현하여 별도 설명 버튼 없이 조작할 수 있게 함.

### 4.2 외부 파일 연결

```html
<link rel="stylesheet" href="css/style.css">
<script defer src="js/config.js"></script>
<!-- 중간 기능별 파일 연결 -->
<script defer src="js/backup.js"></script>
<script defer src="js/app.js"></script>
```

defer는 HTML 파싱 후 스크립트를 문서에 적힌 순서대로 실행하도록 함. 공통 상태를 선언하는 config.js를 가장 먼저 등록하고, 모든 함수를 사용해야 하는 app.js를 마지막에 등록함. 일반 스크립트들이 전역 상태를 공유하는 구조이며 별도의 JavaScript 프레임워크를 사용하지 않음.

## 5. css/style.css — 디자인 및 반응형 구조

CSS 변수에 화면 배경색, 본문 색, 선반 테두리 및 버튼 색을 정의함. 라이트 모드와 다크 모드에 따라 변수 값을 변경함. 책등의 실제 배경색은 JavaScript에서 지정함.

```css
:root { --app-font: Arial, "Noto Sans KR", "Malgun Gothic", sans-serif; }
body { font-family: var(--app-font); }
:root[data-theme="black"] .book { border-color: #fff; }
```

- :root: 문서 루트의 공통 변수를 선언함.
- var(): CSS 변수의 값을 읽어 스타일에 적용함.
- data-theme 속성 선택자: 다크 모드인 경우에만 책등 테두리를 흰색으로 표시함.
- border-color: 기존 테두리 두께를 유지하면서 흰색으로 전환함.
- .book의 writing-mode: 책 제목을 세로 방향으로 표시함.
- media query: 창 크기가 좁을 경우 책장과 상세 정보의 배치를 조정함.
- .picker-image-area와 .color-chip: 스포이드 창, 색상칩, 현재 HEX의 모양과 크기를 구성함.

## 6. config.js — 공통 데이터와 저장

### 6.1 전역 상태

```js
const STORAGE_KEY = 'whos-bookcase-v1';
const TITLE_KEY = 'whos-bookcase-title-v13';
const PREFERENCES_KEY = 'whos-bookcase-preferences-v13';
const $ = id => document.getElementById(id);
let books = readJSON(STORAGE_KEY, []);
```

기존 버전의 데이터를 보존하기 위해 저장 키의 이름을 유지함. TITLE_KEY와 PREFERENCES_KEY에 v13이 포함되어 있어도 v14에서 동일한 값의 복원을 위해 그대로 사용함.

| 변수 | 의미 |
|---|---|
| books | 도서 객체 배열을 저장함. |
| genres | 장르명과 HEX 색의 대응 관계를 저장함. |
| bookcaseTitle | 사용자가 수정한 전체 제목을 저장함. |
| preferences | font 및 colorMode 설정을 저장함. |
| themeSetting | 라이트·다크 모드 상태를 저장함. |
| currentId | 상세 화면에서 열어 본 책의 ID를 기억함. |
| selectedId | 선택된 책을 구분함. |
| deleteMode | 삭제 모드 여부를 저장함. |
| draggedBookId | 드래그 중인 책의 ID를 기억함. |

### 6.2 실제 도서 객체 구조 예시

다음은 설명용 예시 값이며 실제 도서 데이터가 아님.

```js
{
  id: "book-example",
  title: "My Book",
  author: "Author",
  publisher: "Publisher",
  genre: "Essay",
  pages: 300,
  readPages: 120,
  isbn: "",
  cover: "",
  coverColor: "#2255cc",
  coverColorSource: "manual",
  startedAt: "2026-12-01",
  finishedAt: "",
  lastReadAt: "2026-12-17",
  comments: [{text: "예시 메모", date: "2026-12-17"}],
  sentences: [{text: "예시 문장", date: "2026-12-17"}],
  heightSeed: 20,
  source: "manual",
  sourceId: ""
}
```

고유 ID를 기준으로 책을 조회하므로 같은 제목의 책을 구분할 수 있음. coverColor에는 HEX를 저장하고 coverColorSource에는 수동 선택 또는 추출 대상의 출처를 기록함.

### 6.3 저장 및 이전

```js
function saveBooks(){
  localStorage.setItem(STORAGE_KEY,JSON.stringify(books));
}
```

JSON.stringify로 배열·객체를 문자열로 바꾸고 localStorage.setItem으로 저장함. readJSON 함수에서 JSON.parse로 원래 자료 구조를 복원함. 오류가 발생하면 기본값으로 대체함.

normalizeBooks()는 구버전 문자열 기록을 날짜 객체로 이전하고, 날짜가 없는 기록에는 빈 문자열을 남김. 오늘 날짜로 과거 기록을 임의 보완하지 않음.

### 6.4 보조 함수

| 함수 | 역할 |
|---|---|
| readJSON(key, fallback) | 저장 문자열을 해석하고 유효하지 않으면 기본값을 반환함. |
| normalizeBooks(list) | 이전 버전의 도서 기록 구조를 이전함. |
| saveBooks(), saveGenres(), savePreferences() | 종류별 데이터를 localStorage에 저장함. |
| currentBook() | currentId에 해당하는 책을 배열에서 조회함. |
| todayDate() | 기기 현지 날짜를 YYYY-MM-DD로 계산함. |
| validDate(value) | 실제 달력 날짜인지 검사함. |
| bookWidth(pages) | 페이지 수에 따른 책등 너비를 계산함. |
| colorForGenre(name) | 해당 장르의 색을 반환하고 없으면 기본값을 사용함. |
| safeCoverURL(value) | 표지 URL이 허용된 HTTPS 주소인지 확인함. |
| makeBookID() | 가능한 경우 UUID로 도서 ID를 발급함. |
| spineTextColor(hex) | 색의 상대 명도로 검정 또는 흰색 글자색을 선택함. |

## 7. app.js — 초기화 및 렌더링 순서

```js
applyPreferences();
applyLanguage();
renderOwner();
applyTheme();
renderGenreOptions();
updateDeleteUI();
renderShelf();

window.addEventListener('resize',()=>{
  if(!$('shelf-view').hidden)renderShelf();
});
```

app.js에서 각 기능 파일에 정의한 함수를 호출하여 초기 화면을 구성함. 창 크기가 변경되면 resize 이벤트 콜백을 실행하고 현재 책장 화면이 표시 중인 경우에만 선반의 너비를 다시 계산함. 별도 계정 인증 초기화 함수는 존재하지 않음.

## 8. shelf.js — 책장 생성과 물리적 배치

### 8.1 두께 계산

```js
function bookWidth(pages){
  return Math.min(86,28+Math.max(0,Math.floor((Number(pages)-1)/100))*8);
}
```

100페이지 구간마다 8픽셀씩 증가시키며 최소 28px, 최대 86px로 제한함.

| 페이지 | 계산된 너비 |
|---:|---:|
| 100 | 28px |
| 250 | 44px |
| 450 | 60px |
| 800 | 84px |

Math.floor로 내림하고 Math.min으로 상한을 정함. 책 높이는 heightSeed로 결정하므로 페이지 수와 직접 연동되는 값은 두께임.

### 8.2 상단 선반 우선 배치

```js
top.replaceChildren(); bottom.replaceChildren();
const css=getComputedStyle(top);
const capacity=top.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
const gap=parseFloat(css.columnGap)||4;
let used=0,onBottom=false;
```

renderShelf()에서 실제 가로 공간을 계산함. books.forEach로 도서 배열을 순회하고 document.createElement('button')으로 책을 생성함.

```js
const needed=width+(used>0?gap:0);
if(!onBottom&&used+needed>capacity)onBottom=true;
(onBottom?bottom:top).appendChild(el);
if(!onBottom)used+=needed;
```

현재까지 사용한 공간과 새로운 책의 필요 너비를 비교함. 윗칸에 공간이 없으면 아랫칸으로 이동함.

### 8.3 드래그 정렬

dragstart에서 sourceId를 기억하고 drop 위치를 기준으로 moveBook()을 호출함.

```js
const from=books.findIndex(b=>String(b.id)===String(sourceId));
const [moved]=books.splice(from,1);
const to=books.findIndex(b=>String(b.id)===String(targetId));
```

findIndex로 배열의 위치를 찾아 splice로 제거 및 삽입함. 실제 books 배열의 순서를 바꿔 저장하므로 재실행 후에도 순서를 유지함.

## 9. book-actions.js — 도서 등록, 수정 및 삭제

| 구분 | 주요 함수/메소드 | 동작 |
|---|---|---|
| Create | openAddBook(), readBookForm(), push() | 입력 또는 검색 결과를 검증한 뒤 새 도서를 추가함. |
| Read | currentBook(), openDetail() | ID로 책의 상세 기록을 조회함. |
| Update | openBookEditor(), Object.assign() | 기존 ID와 기록을 유지하며 서지 정보를 수정함. |
| Delete | deleteBookById(), filter() | 확인 후 선택 ID에 해당하는 책만 제거함. |

readBookForm()은 FormData로 제목, 저자, 출판사, 장르, 전체 페이지, ISBN, 표지 주소를 읽음. 제목·장르가 없거나 페이지 수가 양의 정수가 아니면 저장하지 않음. safeCoverURL로 외부 표지 URL을 검사함.

기존 표지 주소가 변경되면 coverColor 및 coverColorSource를 초기화함. 이전 표지로 추출한 색이 바뀐 표지에 잘못 적용되는 것을 예방함.

## 10. book-search.js — 외부 검색과 정보 자동 입력

### 10.1 요청 및 응답 Flow

```mermaid
flowchart LR
    A[제목·저자·ISBN 입력] --> B[API 출처 결정]
    B --> C[fetchSearch 호출]
    C --> D[JSON 응답 수신]
    D --> E[API별 응답 정규화]
    E --> F[검색 결과 표시]
    F --> G[등록 폼 자동 입력]
    G --> H[정보 검증 및 저장]
```

### 10.2 핵심 코드

```js
const url=new URL(provider==='google'
  ?'https://www.googleapis.com/books/v1/volumes'
  :'https://openlibrary.org/search.json');
url.searchParams.set('q',queryForAPI(query));
```

Google Books인 경우 브라우저의 로컬 저장소에서 API 키를 읽어 URL 파라미터에 추가함. Open Library는 키 없이 검색 요청을 수행함.

```js
const response=await fetch(url.toString(),{signal,cache:'no-store',credentials:'omit'});
if(!response.ok)throw new Error('HTTP_'+response.status);
const result=await response.json();
const list=provider==='google'?result.items:result.docs;
if(!Array.isArray(list))return [];
return list.map(provider==='google'?normalizeGoogle:normalizeOpenLibrary)
  .filter(book=>book.title).slice(0,20);
```

fetch()는 HTTP 요청을 보내는 메소드임. async/await를 이용해 비동기 응답을 처리하고 response.ok로 성공 상태를 확인함. response.json으로 JSON을 해석함. 응답 구조에 맞는 정규화 함수와 배열 메소드를 사용해 최대 20개의 검색 결과를 공통 객체로 변환함.

| 주요 함수 | 역할 |
|---|---|
| updateSearchProvider | 검색 출처 및 API 키 입력 영역을 표시함. |
| queryForAPI | ISBN을 일반 검색어와 구분하고 검색 문법을 적용함. |
| normalizeOpenLibrary | docs 및 판본 정보에서 공통 도서 객체를 구성함. |
| normalizeGoogle | volumeInfo에서 공통 도서 객체를 구성함. |
| fetchSearch | 요청 URL 생성, fetch, JSON 및 결과 변환을 담당함. |
| runSearch | AbortController, 검색 순번, 시간 제한을 관리함. |
| renderSearchResults | DOM에 검색 결과와 미리보기 표지를 생성함. |
| selectSearchResult | 등록 폼 채우기 또는 기존 책의 표지만 교체함. |
| openSearch | 검색 모달을 초기화하고 열도록 함. |

## 11. cover-colors.js — 자동 대표 색상 및 스포이드

### 11.1 자동 대표색 추출

```mermaid
flowchart LR
  A[표지 URL] --> B[Image 로딩]
  B --> C[Canvas 48×72로 축소]
  C --> D[RGBA 픽셀 조회]
  D --> E[512개 이하의 RGB 구간]
  E --> F[최대 빈도 그룹]
  F --> G[평균 RGB → HEX]
  G --> H[coverColor 저장]
```

Canvas의 drawImage()로 48×72 크기의 이미지를 그린 후 getImageData()로 픽셀을 가져옴. RGBA 배열에는 한 픽셀의 R, G, B, A 값이 연속으로 저장됨.

```js
for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];
  if(a<128)continue;
  const key=(r>>5)*64+(g>>5)*8+(b>>5);
  const bin=histogram.get(key)||{count:0,r:0,g:0,b:0};
  bin.count++;bin.r+=r;bin.g+=g;bin.b+=b;histogram.set(key,bin);
}
```

RGB 각 채널을 8구간으로 분류함. 비트 연산 >>5는 0~255의 값을 0~7로 줄임. 전체 그룹 수는 최대 8×8×8=512개임. 각 그룹별 픽셀 개수 및 RGB 합계를 Map으로 누적하고, 최빈 그룹의 평균 RGB를 HEX로 변환함. 투명한 픽셀은 분석에서 제외함.

```js
function spineColorForBook(book){
  if(preferences.colorMode==='cover'&&HEX_COLOR.test(book.coverColor||''))return book.coverColor;
  return colorForGenre(book.genre||'Uncategorized');
}
```

표지 색상 모드에서 이미 저장된 유효한 값이 있으면 이를 반환함. 그렇지 않으면 장르 색을 적용함. readCoverColor()는 이미지 로드 완료를 Promise로 처리하고, drainColorQueue()가 최대 세 장씩 분석함. 분석 도중 사용자가 선택한 수동 색이 이미 저장되면 자동 결과가 이를 덮어쓰지 않음.

### 11.2 현재 책등 색상 표시

```js
function renderCoverColorControls(book){
  const color=spineColorForBook(book);
  $('cover-color-swatch').style.backgroundColor=color;
  $('cover-color-value').textContent=color.toUpperCase();
  $('cover-color-pick').setAttribute('aria-label',
    t('currentSpineColor')+' '+color+' · '+t('pickCoverColor'));
  $('cover-color-pick').title=t('pickCoverColor');
  requestCoverColor(book);
}
```

장르 모드 또는 표지 모드에서 실제 적용된 색상을 계산하고 표지 아래 원형 색상칩과 HEX 코드에 출력함. color 모드이며 아직 대표색을 구하지 못한 책은 자동 분석 대기열에 추가함.

### 11.3 직접 색을 선택하는 스포이드 Flow

```mermaid
flowchart TD
  A[상세 화면의 색상칩 클릭] --> B[openCoverColorPicker]
  B --> C[loadPickerImage]
  C --> D{Canvas 픽셀 접근 가능?}
  D -->|가능| E[표지에서 클릭 위치 선택]
  D -->|제한| F[지원 브라우저 화면 스포이드 또는 로컬 이미지]
  E --> G[RGB를 HEX로 변환]
  F --> G
  G --> H[임시 색 표시]
  H --> I{저장?}
  I -->|예| J[coverColor 저장 및 표지 모드 적용]
  I -->|아니오| K[기존 색 유지]
  J --> L[책장 표시 갱신]
```

표지 픽셀 선택 시 화면에 표시된 Canvas 크기와 원본 픽셀 크기가 다를 수 있으므로 좌표를 환산함.

```js
const canvas=event.currentTarget,rect=canvas.getBoundingClientRect();
pickCanvasPixel(
  (event.clientX-rect.left)*canvas.width/rect.width,
  (event.clientY-rect.top)*canvas.height/rect.height
);
```

getBoundingClientRect()로 요소의 실제 화면 좌표와 표시 크기를 읽음. clientX, clientY에서 좌측 및 상단 좌표를 빼 클릭한 위치를 구한 뒤 Canvas 픽셀 크기로 변환함.

```js
const [r,g,b,a]=pickerContext.getImageData(px,py,1,1).data;
if(a<128){ $('picker-status').textContent=t('pickerNoPixel');return; }
setPickerColor('#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join(''));
```

getImageData(px,py,1,1)은 해당 위치의 한 픽셀만 읽음. 각 RGB 값을 16진수로 바꿔 색상칩과 HEX를 갱신함.

### 11.4 CORS 및 직접 선택의 대체 경로

외부 이미지 서버가 CORS를 허용하지 않으면 해당 Canvas에서 픽셀을 읽는 동작이 실패할 수 있음. 원본 이미지는 유지하되 브라우저에 EyeDropper API가 있는 경우 화면에서 색을 선택하거나, 로컬 이미지 파일을 읽어 스포이드로 선택하도록 구성함. 로컬 파일은 URL.createObjectURL로 임시 주소를 만들고 창이 닫히면 URL.revokeObjectURL로 해제함.

| 주요 함수 | 역할 |
|---|---|
| dominantColorFromPixels | 픽셀 배열에서 대표 그룹을 계산함. |
| sampleImageColor | 표지를 Canvas에 그려 픽셀을 분석함. |
| readCoverColor | 이미지 로딩 성공·실패 및 제한 시간을 처리함. |
| drainColorQueue / requestCoverColor | 자동 색 추출 요청을 관리함. |
| refreshSpine / renderCoverColorControls | 현재 책등 및 색상칩에 실제 색을 반영함. |
| openCoverColorPicker | 선택 대상 책과 임시 색을 설정하고 모달을 엶. |
| loadPickerImage | 원격 또는 로컬 이미지를 불러오고 접근 가능 여부를 검사함. |
| pickCanvasPixel | 클릭한 좌표의 한 픽셀을 RGB→HEX로 변환함. |
| setPickerColor | 선택한 임시 색상과 색상 입력을 동기화함. |
| enableCoverMode | 표지 색상 모드로 전환하고 설정을 저장함. |

## 12. detail.js — 상세 표지·진행률·날짜

```js
function openDetail(id){
  currentId=id;
  $('shelf-view').hidden=true;
  $('detail-view').hidden=false;
  renderDetail();
}
```

별도 HTML 페이지 이동 대신 hidden 속성을 이용해 기존 화면을 감추고 상세 화면을 표시함. renderCover는 표지 URL을 검사한 후 외부 표지를 표시하며 누락 또는 로딩 실패 시 흑백 대체 표지를 표시함.

```js
const read=Math.max(0,Math.min(Number(book.readPages)||0,Number(book.pages)||0));
const percent=book.pages>0?Math.round(read/book.pages*100):0;
$('progress-fill').style.width=percent+'%';
```

읽은 페이지 수를 전체 페이지로 나눈 뒤 백분율로 변환함. 300페이지 중 120페이지를 읽었으면 진행률을 40%로 나타냄. CSS의 width 속성과 aria-valuenow를 함께 변경함.

```js
book.readPages=value;book.lastReadAt=date;
if(value>0&&previousRead===0&&!book.startedAt)book.startedAt=date;
if(value===book.pages&&previousRead<book.pages&&!book.finishedAt)book.finishedAt=date;
if(value<book.pages&&previousRead>=book.pages)book.finishedAt='';
```

첫 기록 시 시작일을 저장하고 완독으로 변경할 때 완독일을 저장함. 이미 완독한 상태에서 페이지 수를 낮추면 완료 날짜를 지움. 날짜는 validDate로 검사하고 시작일과 종료일 순서도 비교함.

## 13. notes.js — 날짜가 있는 문장과 메모

openNote(type,index=null)은 문장(sentences) 또는 메모(comments)를 편집함. index가 null이면 새 기록, 숫자이면 기존 기록임. 새 기록의 기본 날짜는 todayDate()이며 이전 기록에는 저장된 날짜를 불러옴.

- push()로 새 항목을 추가함.
- 배열 인덱스 대입으로 기존 항목을 수정함.
- splice()로 해당 항목을 삭제함.
- saveBooks() 호출 이후 renderDetail()로 화면을 다시 그림.

renderDetail()의 반복문에서 각 기록을 li, span, time 등의 DOM 요소로 생성함. 사용자가 입력한 문장을 textContent로 넣어 HTML 코드로 해석하지 않도록 함.

## 14. 개인화 파일들의 역할

### owner.js

renderOwner()로 책장 제목, 글꼴 미리보기 제목 및 브라우저 document.title을 갱신함. 제출 이벤트에서 trim()으로 앞뒤 공백을 제거하고 빈 제목 입력을 방지한 뒤 TITLE_KEY에 저장함.

### themes.js

applyTheme()는 themeSetting.id에 따라 HTML 루트의 data-theme 속성을 white 또는 black으로 정함. 버튼의 문구와 aria-pressed를 변경함. style.css의 선택자가 data-theme에 반응하며 다크 모드에서 책의 흰색 윤곽선을 표현함.

### genres.js

renderGenreOptions()로 장르 select의 option을 생성함. selectedGenre()로 기존 또는 직접 입력 장르를 읽음. renderGenreSettings()로 장르 설정 행 및 색상 입력을 생성함. 기본 장르 및 사용 중인 장르 삭제를 막음.

### settings.js

FONT_OPTIONS 객체에 일곱 가지 글꼴의 CSS font-family 문자열을 정의함. cute 및 soft 값에서 선택한 웹 글꼴을 불러오도록 함.

```js
const font = FONT_OPTIONS[preferences.font] || FONT_OPTIONS.sans;
document.documentElement.style.setProperty('--app-font', font);
$('font-select').value = preferences.font;
$('spine-mode').value = preferences.colorMode;
```

setProperty()를 활용하여 CSS 변수 하나만 바꾸어도 화면 전체에 새 글꼴을 적용할 수 있게 함. 글꼴 및 책등 색상 방식의 change 이벤트에서 사용자 설정을 저장함.

### i18n.js, language.js

i18n.js의 TRANSLATIONS는 언어별 화면 문자열을 담은 객체임. t(key,params)는 문구를 선택하고 필요한 값으로 치환함. applyLanguage()는 data-i18n, data-i18n-placeholder, data-i18n-aria-label 등의 HTML 속성을 찾아 사용 언어로 변환함.

language.js는 언어 선택 버튼의 클릭 이벤트와 localStorage 기록을 처리함. 사용자가 직접 입력한 책 및 메모의 내용은 번역하지 않음.

## 15. backup.js — v14의 핵심 데이터 보존 방식

### 15.1 백업 스냅샷 구조

```js
function createBookcaseSnapshot(){
  return {version:14,books,genres:{...genres},title:bookcaseTitle,
    theme:themeSetting.id,preferences:{...preferences},language:currentLanguage};
}
```

책장과 기록, 개인화 설정을 하나의 일관된 객체로 구성함. 스프레드 문법은 genres와 preferences의 속성을 복사함. API 키 및 로컬 표지 파일 원본은 백업에 포함하지 않음.

### 15.2 JSON 다운로드 Flow

```mermaid
flowchart LR
  A[Backup 버튼] --> B[createBookcaseSnapshot]
  B --> C[JSON.stringify]
  C --> D[Blob 생성]
  D --> E[객체 URL 생성]
  E --> F[다운로드 링크 클릭]
  F --> G[임시 URL 해제]
```

```js
const blob=new Blob([JSON.stringify(createBookcaseSnapshot(),null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob);
const link=document.createElement('a');
link.href=url;
link.download='BookCase-backup-'+todayDate()+'.json';
link.click();
setTimeout(()=>URL.revokeObjectURL(url),1000);
```

Blob은 파일 형태의 바이너리 데이터를 표현함. JSON.stringify의 세 번째 매개변수 2는 사람이 읽기 쉽도록 들여쓰기를 지정함. createObjectURL로 임시 다운로드 주소를 생성하고 a 요소의 download 속성으로 파일 이름을 설정함. setTimeout에서 임시 주소를 해제함.

### 15.3 JSON 복구 Flow

```mermaid
flowchart TD
  A[Restore 버튼] --> B[JSON 파일 선택]
  B --> C[File.text로 읽기]
  C --> D[parseBackup]
  D --> E{형식과 데이터 검증}
  E -->|실패| F[오류 표시·현재 기록 유지]
  E -->|성공| G[책 수와 교체 확인]
  G -->|취소| H[현재 기록 유지]
  G -->|확인| I[restoreBackup]
  I --> J[기존 저장 값 보존]
  J --> K[localStorage 갱신]
  K --> L{저장 성공 여부}
  L -->|실패| M[이전 저장 값 복구 시도]
  L -->|성공| N[공유 상태 변경]
  N --> O[책장과 설정 렌더링]
```

parseBackup(text)에서 JSON.parse로 파일을 객체로 변환함. version이 없는 v13 백업 및 v14 백업 구조를 허용함. 책 목록·장르·제목이 존재하는지 확인하고 중복 ID, 잘못된 페이지, 색상 코드, 날짜 기록 등의 데이터를 검사함. 허용 필드만 새 객체에 복사함.

복구 전 확인 대화상자를 보여 주고 동의 시 전체 책장을 교체함. restoreBackup()은 저장하려는 데이터를 배열로 구성하고 기존 localStorage 값을 먼저 읽어 둠. 순차적으로 저장한 뒤 모든 저장이 성공하면 메모리 상태 및 화면 요소를 갱신함. 저장 도중 오류가 발생하면 기존 값을 복원하는 절차를 시도함. localStorage의 여러 키 저장은 실제 데이터베이스 트랜잭션이 아니므로 복구 전 JSON 백업을 권장함.

| 함수 | 역할 |
|---|---|
| createBookcaseSnapshot | 백업 데이터 객체를 구성함. |
| isBackupObject | 백업 데이터가 객체인지 검사함. |
| parseBackup | 형식, 버전, 책별 필수 데이터 검증과 이전 형식 변환을 수행함. |
| restoreBackup | 검증된 데이터의 로컬 저장과 화면 갱신을 수행함. |

## 16. 주요 JavaScript 문법 및 메소드

| 문법 또는 메소드 | 사용 예 |
|---|---|
| function 선언 | 이름 있는 함수를 정의함. 예: renderShelf, parseBackup. |
| const / let | 상수·재할당 가능한 변수를 선언함. |
| 화살표 함수 | 이벤트 콜백 및 배열 조건을 간결하게 정의함. |
| if / else, return | 입력값 검증 및 실행 분기를 처리함. |
| for, forEach | 도서 및 이미지 픽셀을 반복 처리함. |
| find, findIndex | 도서 ID와 배열 위치를 조회함. |
| push, splice, filter | 책과 기록을 추가·삭제·재정렬함. |
| map, slice | API 검색 결과를 변환하고 최대 개수를 제한함. |
| Object.assign, Object.entries, Object.hasOwn | 객체 병합, 항목 반복 및 존재 여부를 검사함. |
| Set | JSON 복구 시 책 ID의 중복을 확인함. |
| Map | 대표색 그룹 수·합계를 기록함. |
| JSON.stringify, JSON.parse | 문자열 저장 및 원래 객체 복원을 수행함. |
| document.getElementById, querySelector | HTML 요소를 조회함. |
| createElement, appendChild, replaceChildren | 책 및 검색 결과의 DOM을 생성·교체함. |
| addEventListener, preventDefault | 클릭·제출·입력·드래그 이벤트를 등록하고 기본 동작을 막음. |
| showModal, close | dialog 모달을 열고 닫음. |
| textContent, style, classList | 화면 문구, 스타일 및 CSS 클래스를 갱신함. |
| fetch, async/await, Promise | 검색 API 및 비동기 이미지 로딩을 연결함. |
| AbortController | 이전 검색의 네트워크 요청을 취소함. |
| getImageData, drawImage | 표지 이미지의 픽셀을 그려 읽음. |
| getBoundingClientRect | 화면 좌표를 Canvas 이미지 좌표로 환산함. |
| Blob, URL.createObjectURL | JSON 파일과 선택한 로컬 이미지의 임시 주소를 만듦. |
| File.text | 선택한 JSON 파일을 문자열로 읽음. |
| localStorage.getItem, setItem, removeItem | 브라우저의 저장 값을 조회·저장·삭제함. |
| try / catch / finally | 데이터 오류 및 비동기 작업 실패를 처리함. |

## 17. v13 → v14 변경 요약 및 검증 범위

| 변경 전 | 변경 후 |
|---|---|
| Firebase 구성 파일, Cloud Sync, Firestore 보안 규칙 | 전부 제거함. backup.js가 JSON 관리 담당함. |
| 여러 동기화 및 복구 메뉴 | Backup, Restore 두 버튼을 설정에 배치함. |
| 추출 결과 설명 및 파일 선택 영역 | 현재 색상칩 클릭 후 스포이드로 직접 조정하도록 변경함. |
| 기존 5개 글꼴 | 주아체와 고운돋움을 추가하여 7개 선택지 제공함. |
| 다크 모드에서도 기본 어두운 책 윤곽 | 흰색 윤곽선 적용함. |
| 설명형 존댓말 주석 | 명사형 또는 개조식 ~함 형태로 수정함. |

JS 구문 및 HTML 참조 검사, 가상 DOM 이벤트와 예제 검색 응답 기반 기능 검증을 수행함. 대표색·직접 지정 색·JSON 변환·복구·잘못된 파일 거부·v13 형식 호환을 확인함. 실제 브라우저 실행 도구의 Chromium 바이너리가 없어 브라우저 렌더링 및 실제 네이티브 EyeDropper 테스트는 완료하지 못함. 외부 API 요청과 웹 글꼴 표시 환경에 대한 검증도 별도로 필요함.

## 18. 참고 자료

- Google Books API: https://developers.google.com/books/docs/v1/using
- Google Cloud API 키: https://cloud.google.com/docs/authentication/api-keys
- Open Library Search API: https://openlibrary.org/dev/docs/api/search
- 소스 기준: BookCase v14의 실제 HTML, CSS 및 JavaScript 파일을 바탕으로 주요 코드 조각을 발췌함. 설명을 위해 주변 주석과 코드 일부를 생략함.
