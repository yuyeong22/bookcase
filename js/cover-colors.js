/**
 * cover-colors.js — 표지 대표 색상 추출 및 책등 색상 선택
 * Canvas의 픽셀을 양자화해 가장 많은 색상 구간의 평균 RGB를 구함.
 * 서버가 CORS를 허용하지 않는 원격 이미지는 픽셀 접근이 불가능하므로 장르 색상으로 대체함.
 */

// 상수 선언: 유효한 6자리 HEX 색상 형식을 검증하는 정규 표현식임.
const HEX_COLOR=/^#[0-9a-f]{6}$/i;
// Map 및 배열 선언: 표지별 처리 상태와 대기열을 기록하여 중복 요청을 방지함.
const colorAttempts=new Map();
const colorQueue=[];
let activeColorJobs=0;

// 이름 있는 함수 정의: 선택한 책의 색상 모드에 따라 사용할 HEX 값을 반환함.
function spineColorForBook(book){
  if(preferences.colorMode==='cover'&&HEX_COLOR.test(book.coverColor||''))return book.coverColor;
  return colorForGenre(book.genre||'Uncategorized');
}

// 이름 있는 함수 정의: RGBA 픽셀 배열을 색상 값으로 분석함.
function dominantColorFromPixels(pixels){
  const histogram=new Map();
  // 반복문: 픽셀마다 4개 값(R,G,B,A)을 읽고 투명한 픽셀은 제외함.
  for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];
    if(a<128)continue;
    // 비트 연산: RGB 채널을 32단계 간격의 구간으로 묶어 유사한 색을 계산함.
    const key=(r>>5)*64+(g>>5)*8+(b>>5);
    const bin=histogram.get(key)||{count:0,r:0,g:0,b:0};
    bin.count++;bin.r+=r;bin.g+=g;bin.b+=b;histogram.set(key,bin);
  }
  // 반복문: 가장 많은 픽셀이 속한 색상 구간을 찾음.
  let dominant=null;
  for(const bin of histogram.values())if(!dominant||bin.count>dominant.count)dominant=bin;
  if(!dominant)return '';
  // 배열 메소드: 각 채널 평균을 16진수 두 자리로 변환함.
  return '#'+[dominant.r,dominant.g,dominant.b].map(sum=>Math.round(sum/dominant.count).toString(16).padStart(2,'0')).join('');
}

// 이름 있는 함수 정의: 이미지를 작은 Canvas로 축소한 다음 픽셀을 읽음.
function sampleImageColor(image){
  if(image.naturalWidth<2||image.naturalHeight<2)return '';
  const canvas=document.createElement('canvas');
  canvas.width=48;canvas.height=72;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return '';
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  // getImageData(): CORS 제한으로 읽기 불가능한 이미지는 예외가 발생할 수 있음.
  return dominantColorFromPixels(ctx.getImageData(0,0,canvas.width,canvas.height).data);
}

// 이름 있는 함수 정의: 비동기 이미지 로딩과 대표 색상 계산을 Promise로 연결함.
function readCoverColor(url,remote=true){
  return new Promise(resolve=>{
    const img=new Image();
    if(remote){img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';}
    let done=false;
    const finish=color=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(color);};
    const timer=setTimeout(()=>finish(''),12000);
    img.onload=()=>{try{finish(sampleImageColor(img));}catch{finish('');}};
    img.onerror=()=>finish('');
    img.src=url;
  });
}

// 이름 있는 함수 정의: 화면에 이미 생성된 해당 책 버튼의 배경 및 글자색을 갱신함.
function refreshSpine(book){
  for(const element of document.querySelectorAll('.book')){
    if(element.dataset.bookId===String(book.id)){
      const color=spineColorForBook(book);
      element.style.backgroundColor=color;element.style.color=spineTextColor(color);
    }
  }
  if(currentBook()===book&&!$('detail-view').hidden)renderCoverColorControls(book);
}

// 이름 있는 함수 정의: 대기열에서 한 번에 최대 세 장을 처리하여 검색 API의 과도한 요청을 피함.
function drainColorQueue(){
  while(activeColorJobs<3&&colorQueue.length){
    const {book,url,key}=colorQueue.shift();activeColorJobs++;
    readCoverColor(url).then(color=>{
      colorAttempts.set(key,color?'done':'failed');
      // 조건문: 처리 중 삭제된 책이나 표지가 바뀐 책에는 이전 결과를 적용하지 않음.
      if(!books.includes(book)||safeCoverURL(book.cover)!==url)return;
      if(color&&!HEX_COLOR.test(book.coverColor||'')){
        book.coverColor=color;book.coverColorSource=url;
        saveBooks();
      }
      refreshSpine(book);
    }).finally(()=>{activeColorJobs--;drainColorQueue();});
  }
}
// 이름 있는 함수 정의: 표지 모드에서 아직 색상이 없는 책만 추출 대기열에 넣음.
function requestCoverColor(book){
  const url=safeCoverURL(book.cover);
  if(preferences.colorMode!=='cover'||!url||HEX_COLOR.test(book.coverColor||''))return;
  const key=url+'|'+book.id;
  if(colorAttempts.has(key))return;
  colorAttempts.set(key,'loading');colorQueue.push({book,url,key});drainColorQueue();
}

// 이름 있는 함수 정의: 상세 표지 아래에 현재 실제 책등 색상과 HEX 값을 표시함.
function renderCoverColorControls(book){
  const color=spineColorForBook(book);
  $('cover-color-swatch').style.backgroundColor=color;
  $('cover-color-value').textContent=color.toUpperCase();
  $('cover-color-pick').setAttribute('aria-label',t('currentSpineColor')+' '+color+' · '+t('pickCoverColor'));
  $('cover-color-pick').title=t('pickCoverColor');
  requestCoverColor(book);
}

// 변수 선언: 스포이드의 편집 대상, 임시 색상, 이미지 로딩 세대 번호와 픽셀 컨텍스트를 관리함.
let pickerBook=null,pickerColor='',pickerGeneration=0,pickerContext=null;

// 이름 있는 함수 정의: 현재 선택한 색상을 모달의 색상칩, HEX 및 입력에 반영함.
function setPickerColor(color){
  if(!HEX_COLOR.test(color))return;
  pickerColor=color.toLowerCase();
  $('picker-swatch').style.backgroundColor=pickerColor;
  $('picker-hex').textContent=pickerColor.toUpperCase();
  $('picker-color-input').value=pickerColor;
}

// 이름 있는 함수 정의: 원격 이미지와 로컬 이미지의 픽셀 접근 가능 여부를 검사함.
// 원격 이미지가 CORS를 허용하지 않을 때는 표시 가능한 원본 이미지를 유지하고 화면 스포이드로 대체함.
function loadPickerImage(url,remote=true){
  const generation=++pickerGeneration;
  const image=$('picker-cover-image'),canvas=$('picker-canvas'),empty=$('picker-empty');
  pickerContext=null;canvas.hidden=true;image.hidden=true;empty.hidden=!!url;
  image.removeAttribute('src');
  $('picker-status').textContent=t(url?'pickerLoading':'pickerNoCover');
  if(!url)return;
  // 이벤트 콜백: Canvas에서 읽을 수 없는 표지라도 원본 이미지 자체는 표시함.
  image.onload=()=>{if(generation===pickerGeneration&&!pickerContext){image.hidden=false;empty.hidden=true;}};
  image.onerror=()=>{if(generation===pickerGeneration&&!pickerContext){image.hidden=true;empty.hidden=false;}};
  image.src=url;
  const loader=new Image();
  if(remote){loader.crossOrigin='anonymous';loader.referrerPolicy='no-referrer';}
  let finished=false;
  // 함수 표현식: 타임아웃 또는 보안 오류가 발생하면 대체 경로를 안내함.
  const fallback=()=>{
    if(finished)return;finished=true;clearTimeout(timer);
    loader.onload=null;loader.onerror=null;
    if(generation!==pickerGeneration)return;
    $('picker-status').textContent=t('pickerBlocked');
    empty.hidden=!image.hidden;
  };
  const timer=setTimeout(fallback,12000);
  loader.onerror=fallback;
  loader.onload=()=>{
    if(generation!==pickerGeneration||finished){clearTimeout(timer);return;}
    try{
      // Canvas 메소드: 이미지 종횡비를 유지하며 최대 1000px로 축소해 선명한 픽셀 선택을 지원함.
      const scale=Math.min(1,1000/Math.max(loader.naturalWidth,loader.naturalHeight));
      if(loader.naturalWidth<2||loader.naturalHeight<2)throw new Error('NO_IMAGE');
      canvas.width=Math.max(1,Math.round(loader.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(loader.naturalHeight*scale));
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(loader,0,0,canvas.width,canvas.height);
      // 메소드 호출: 한 픽셀을 읽어 실제 접근 권한을 확인함.
      ctx.getImageData(0,0,1,1);
      finished=true;clearTimeout(timer);pickerContext=ctx;
      image.hidden=true;empty.hidden=true;canvas.hidden=false;
      $('picker-status').textContent=t('pickerReady');
    }catch{fallback();}
  };
  loader.src=url;
}

// 이름 있는 함수 정의: 화면에 표시된 Canvas 위치를 이미지 좌표로 환산하고 RGB를 HEX로 바꿈.
function pickCanvasPixel(x,y){
  if(!pickerContext)return;
  const canvas=$('picker-canvas');
  const px=Math.max(0,Math.min(canvas.width-1,Math.floor(x)));
  const py=Math.max(0,Math.min(canvas.height-1,Math.floor(y)));
  const [r,g,b,a]=pickerContext.getImageData(px,py,1,1).data;
  if(a<128){$('picker-status').textContent=t('pickerNoPixel');return;}
  setPickerColor('#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join(''));
  $('picker-status').textContent=t('pickerColorChosen');
}

// 이름 있는 함수 정의: 현재 책을 편집 대상으로 기억하고 표지 스포이드 모달을 엶.
function openCoverColorPicker(){
  const book=currentBook();if(!book)return;
  pickerBook=book;
  setPickerColor(spineColorForBook(book));
  $('picker-mode-note').hidden=preferences.colorMode==='cover';
  $('screen-eyedropper').hidden=typeof window.EyeDropper!=='function';
  $('picker-cover-image').alt=book.title;
  $('color-picker-dialog').showModal();
  loadPickerImage(safeCoverURL(book.cover));
}

// 클릭 이벤트 등록: 색상칩을 클릭하면 표지에서 픽셀을 선택하는 모달을 표시함.
$('cover-color-pick').addEventListener('click',openCoverColorPicker);
// 클릭 이벤트 등록: 실제 화면에 나타난 클릭 위치를 Canvas의 원래 좌표에 대응시킴.
$('picker-canvas').addEventListener('click',event=>{
  const canvas=event.currentTarget,rect=canvas.getBoundingClientRect();
  pickCanvasPixel((event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height);
});
// 키보드 이벤트 등록: Enter 또는 Space로 표지 중앙 픽셀을 선택함.
$('picker-canvas').addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' '){event.preventDefault();pickCanvasPixel(event.currentTarget.width/2,event.currentTarget.height/2);}
});
// change 이벤트 등록: 색상 입력기로 선택한 색을 조정할 수 있도록 함.
$('picker-color-input').addEventListener('input',event=>setPickerColor(event.target.value));

// 클릭 이벤트 등록: 지원되는 브라우저에서는 원격 표지의 CORS 제한과 무관하게 화면 색상을 선택함.
$('screen-eyedropper').addEventListener('click',async()=>{
  if(typeof window.EyeDropper!=='function')return;
  const book=pickerBook,generation=pickerGeneration;
  try{
    const result=await new window.EyeDropper().open();
    if(pickerBook===book&&pickerGeneration===generation&&$('color-picker-dialog').open){
      setPickerColor(result.sRGBHex);$('picker-status').textContent=t('pickerColorChosen');
    }
  }catch(error){if(error.name!=='AbortError')$('picker-status').textContent=t('pickerEyeFailed');}
});

// change 이벤트 등록: CORS 또는 표지 누락 시 기기 내 표지 파일에서 직접 색을 선택할 수 있게 함.
// 로컬 이미지 원본은 저장하거나 외부 서버로 보내지 않음.
let pickerObjectURL='';
$('cover-color-file').addEventListener('change',event=>{
  const file=event.target.files?.[0];event.target.value='';
  if(!file||!pickerBook)return;
  if(!file.type.startsWith('image/')||file.size>15*1024*1024){alert(t('imageFileInvalid'));return;}
  if(pickerObjectURL)URL.revokeObjectURL(pickerObjectURL);
  pickerObjectURL=URL.createObjectURL(file);
  loadPickerImage(pickerObjectURL,false);
});

// 이름 있는 함수 정의: 사용자가 표지 색을 직접 지정했을 때 표지 색상 모드로 전환함.
function enableCoverMode(){
  preferences.colorMode='cover';savePreferences();applyPreferences();
}

// 클릭 이벤트 등록: 선택한 색상을 저장하고 자동 추출 결과가 수동 색을 덮어쓰지 못하게 함.
$('apply-cover-color').addEventListener('click',()=>{
  const book=pickerBook;
  if(!book||!books.includes(book)||!HEX_COLOR.test(pickerColor))return;
  book.coverColor=pickerColor;book.coverColorSource='manual';
  enableCoverMode();saveBooks();refreshSpine(book);
  $('color-picker-dialog').close();
});

// 클릭 이벤트 등록: 수동 색상을 버리고 자동 표지 추출을 다시 요청함.
$('reset-cover-color').addEventListener('click',()=>{
  const book=pickerBook;
  if(!book||!books.includes(book)||!confirm(t('pickerReset')))return;
  book.coverColor='';book.coverColorSource='';
  colorAttempts.delete(safeCoverURL(book.cover)+'|'+book.id);
  enableCoverMode();saveBooks();refreshSpine(book);
  $('color-picker-dialog').close();
});

// 클릭 이벤트 등록: 취소와 닫기 버튼은 임시 색상만 버리고 실제 책 데이터는 그대로 유지함.
for(const id of ['close-color-picker','cancel-color-picker'])$(id).addEventListener('click',()=>$('color-picker-dialog').close());
// close 이벤트 등록: 늦게 도착한 이미지 응답을 무시하고 생성한 임시 URL을 해제함.
$('color-picker-dialog').addEventListener('close',()=>{
  pickerGeneration++;pickerBook=null;pickerContext=null;
  $('picker-cover-image').removeAttribute('src');
  if(pickerObjectURL){URL.revokeObjectURL(pickerObjectURL);pickerObjectURL='';}
});
