/**
 * backup.js — JSON 백업과 복구를 관리하는 독립 모듈
 * 책 목록, 순서, 기록, 장르, 제목, 테마와 글꼴·언어 설정을 파일로 보존함.
 * 검색용 API 키와 로컬 이미지 원본은 백업에 포함하지 않음.
 */

// 상수 선언: 가져오기 파일의 최대 크기를 10 MiB로 제한함. 실제 localStorage 용량은 브라우저에 따라 다름.
const MAX_BACKUP_BYTES=10*1024*1024;

// 이름 있는 함수 정의: 현재 책장 상태를 JSON 변환 가능한 객체로 묶음.
function createBookcaseSnapshot(){
  return {version:14,books,genres:{...genres},title:bookcaseTitle,theme:themeSetting.id,
    preferences:{...preferences},language:currentLanguage};
}

// 이름 있는 함수 정의: 객체 타입이 맞는지 검사함.
function isBackupObject(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}

// 이름 있는 함수 정의: 백업 형식을 검사하고 허용된 필드만 포함한 새 객체를 반환함.
function parseBackup(text){
  const data=JSON.parse(text);
  // 조건문: v13의 버전 없는 스냅샷 및 v14 스냅샷 형식을 지원함.
  if(!isBackupObject(data)||!Array.isArray(data.books)||!isBackupObject(data.genres)||typeof data.title!=='string'||!data.title.trim()||data.title.length>80)throw new Error('INVALID_BACKUP');
  if(data.version!==undefined&&![13,14].includes(data.version))throw new Error('INVALID_BACKUP');
  const ids=new Set(),newGenres=Object.create(null);
  // 반복문: 장르 이름과 색상의 형식을 검사한 뒤 별도 객체에 복사함.
  for(const [name,color] of Object.entries(data.genres)){
    if(!name.trim()||name.length>40||!HEX_COLOR.test(color))throw new Error('INVALID_BACKUP');
    newGenres[name]=color;
  }
  if(!Object.hasOwn(newGenres,'Uncategorized'))newGenres.Uncategorized='#c4b9aa';
  // 배열 메소드: 책의 ID 중복, 제목, 페이지 수, 기록 배열을 검증하고 허용된 필드만 복사함.
  const newBooks=data.books.map(book=>{
    if(!isBackupObject(book)||!['string','number'].includes(typeof book.id)||!String(book.id).trim()||ids.has(String(book.id))||
      typeof book.title!=='string'||!book.title.trim()||!Number.isSafeInteger(Number(book.pages))||Number(book.pages)<1)throw new Error('INVALID_BACKUP');
    ids.add(String(book.id));
    const pages=Number(book.pages),read=Number(book.readPages??0);
    if(!Number.isSafeInteger(read)||read<0||read>pages)throw new Error('INVALID_BACKUP');
    const str=key=>typeof book[key]==='string'?book[key]:'';
    // 화살표 함수: 과거 문자열 기록을 날짜가 비어 있는 객체로 이전하고 잘못된 기록은 거부함.
    const records=list=>{
      if(list===undefined)return [];
      if(!Array.isArray(list))throw new Error('INVALID_BACKUP');
      return list.map(item=>{
        if(typeof item==='string')return {text:item,date:''};
        if(!isBackupObject(item)||typeof item.text!=='string'||(item.date&& !validDate(item.date)))throw new Error('INVALID_BACKUP');
        return {text:item.text,date:item.date||''};
      });
    };
    const genre=str('genre')||'Uncategorized',cover=safeCoverURL(str('cover'));
    if(!Object.hasOwn(newGenres,genre))newGenres[genre]='#a5a5a5';
    return {id:book.id,title:book.title,author:str('author'),publisher:str('publisher'),genre,pages,readPages:read,
      isbn:str('isbn'),cover,coverColor:HEX_COLOR.test(book.coverColor||'')?book.coverColor:'',
      coverColorSource:str('coverColorSource'),heightSeed:Number.isFinite(Number(book.heightSeed))?Math.abs(Math.floor(Number(book.heightSeed)))%55:0,
      source:str('source')||'manual',sourceId:str('sourceId'),comments:records(book.comments),sentences:records(book.sentences),
      startedAt:validDate(book.startedAt)?book.startedAt:'',finishedAt:validDate(book.finishedAt)?book.finishedAt:'',lastReadAt:validDate(book.lastReadAt)?book.lastReadAt:''};
  });
  // 반환문: 검증된 데이터와 허용된 기본 설정만 복구에 사용함.
  return {books:newBooks,genres:newGenres,title:data.title.trim(),theme:{id:data.theme==='black'?'black':'white'},
    preferences:{font:Object.hasOwn(FONT_OPTIONS,data.preferences?.font)?data.preferences.font:'sans',colorMode:data.preferences?.colorMode==='cover'?'cover':'genre'},
    language:data.language==='ko'?'ko':'en'};
}

// 이름 있는 함수 정의: 검증된 데이터를 저장한 후 메모리 상태와 전체 UI에 반영함.
function restoreBackup(data){
  const values=[
    [STORAGE_KEY,JSON.stringify(data.books)],[GENRE_KEY,JSON.stringify(data.genres)],
    [TITLE_KEY,data.title],[THEME_KEY,JSON.stringify(data.theme)],[PREFERENCES_KEY,JSON.stringify(data.preferences)],
    [LANGUAGE_KEY,data.language],['whos-bookcase-genre-list-v12','1']
  ];
  // 배열 메소드: 현재 값을 보관하여 저장 중 오류 발생 시 가능한 범위에서 되돌림.
  const previous=values.map(([key])=>[key,localStorage.getItem(key)]);
  try{for(const [key,value] of values)localStorage.setItem(key,value);}
  catch(error){
    for(const [key,value] of previous){try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);}catch{}}
    throw error;
  }
  // 상태 갱신: 저장이 완료된 경우에만 화면에 새로운 책장 기록을 적용함.
  books=data.books;genres=data.genres;bookcaseTitle=data.title;themeSetting=data.theme;
  preferences=data.preferences;currentLanguage=data.language;
  currentId=null;selectedId=null;deleteMode=false;draggedBookId=null;
  colorAttempts.clear();colorQueue.length=0;
  $('detail-view').hidden=true;$('shelf-view').hidden=false;
  applyPreferences();applyLanguage();renderOwner();applyTheme();renderGenreOptions();updateDeleteUI();renderShelf();
}

// 클릭 이벤트 등록: 백업 버튼을 눌러 JSON을 생성하고 브라우저 다운로드를 시작함.
$('export-books').addEventListener('click',()=>{
  try{
    const blob=new Blob([JSON.stringify(createBookcaseSnapshot(),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download='BookCase-backup-'+todayDate()+'.json';
    link.click();
    // 타이머: 파일 다운로드를 시작한 뒤 임시 객체 URL을 해제함.
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch{alert(t('backupFailed'));}
});

// 클릭 이벤트 등록: 복구 버튼으로 숨겨진 파일 선택창을 엶.
$('restore-books').addEventListener('click',()=>$('import-backup').click());

// change 이벤트 등록: JSON 선택 → 읽기 → 검증 → 사용자 확인 → 복구 순서로 실행함.
$('import-backup').addEventListener('change',async event=>{
  const file=event.target.files?.[0];event.target.value='';
  if(!file)return;
  try{
    if(file.size>MAX_BACKUP_BYTES)throw new Error('INVALID_BACKUP');
    const data=parseBackup(await file.text());
    if(!confirm(t('importConfirm',{count:data.books.length})))return;
    restoreBackup(data);
    $('settings-dialog').close();
    alert(t('importDone'));
  }catch{alert(t('importFailed'));}
});
