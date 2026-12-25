import {api} from './auth.js';
import {shareBook} from './share.js';
import {readerState} from './reader-state.js';
const $=s=>document.querySelector(s);
const token=new URLSearchParams(location.hash.slice(1)).get('token')||new URLSearchParams(location.search).get('token');
const bookId=new URLSearchParams(location.search).get('book');
const message=s=>{$('#reader-message').textContent=s;$('#reader-message').hidden=false};
const request=async purpose=>{
  if(bookId)return api('market-access',{bookId,purpose});
  const response=await fetch('/api?action=access',{method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({token,purpose})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'PDF haipatikani.');
  return data;
};
let pdf=null,page=1,zoom=1,paint=null,desiredRender=0,details=null;
let bookmarks=new Map(),textRequest=0;
let savedState=null,revision=null,pending=null,conflict=null,saving=false,saveTimer,shownPage=null;
const progressStatus=s=>$('#reader-save-status').textContent=s;
function showBookmarks(){const list=$('#reader-bookmarks');list.replaceChildren(new Option('Chagua ukurasa',''),...[...bookmarks].sort((a,b)=>a[0]-b[0]).map(([p,n])=>new Option(n+' · '+p,String(p))));}
function showConflict(result){conflict=result;$('#reader-conflict').hidden=false;$('#reader-conflict').querySelector('span').textContent='Kifaa kingine kina ukurasa '+result.page+'. Chagua maendeleo unayotaka kuhifadhi.';progressStatus('Maendeleo hayajapatanishwa.');}
function queueProgress(){
 if(shownPage===page)return;
 shownPage=page;
 if(!bookId){if(savedState?.write({page}))progressStatus('Ukurasa umehifadhiwa kwenye kifaa hiki.');else progressStatus('Kifaa hakikuruhusu kuhifadhi ukurasa.');return;}
 if(!details?.reader_scope){progressStatus('Huduma ya kuhifadhi maendeleo haipatikani.');return;}
 pending={page,total:pdf.numPages,revision};
 const durable=savedState?.write({pending});
 progressStatus(durable?'Imehifadhiwa kwenye kifaa; inasubiri akaunti.':'Inasubiri kuhifadhiwa kwenye akaunti.');
 if(!conflict){clearTimeout(saveTimer);saveTimer=setTimeout(syncProgress,700);}
}
async function syncProgress(){
 clearTimeout(saveTimer);
 if(!pending||saving||conflict||!bookId)return;
 const attempt=pending;
 saving=true;
 try{
  const r=await api('market-progress',{bookId,page:attempt.page,total_pages:attempt.total,revision:attempt.revision,reader_scope:details.reader_scope});
  if(r.conflict){showConflict(r);return;}
  if(r.saved!==true||typeof r.revision!=='string')throw Error('Unconfirmed progress');
  revision=r.revision;
  if(pending===attempt){pending=null;savedState?.write({pending:null});progressStatus('Maendeleo yamehifadhiwa kwenye akaunti.');}
  else if(pending){pending={...pending,revision};savedState?.write({pending});}
 }catch{progressStatus('Maendeleo hayajafika kwenye akaunti. Jaribu tena ukiwa na mtandao.');return;}
 finally{saving=false;}
 if(pending&&!conflict)syncProgress();
}
function resolveConflict(useLocal){
 if(!conflict)return;
 const current=conflict;
 conflict=null;$('#reader-conflict').hidden=true;revision=current.revision;
 if(useLocal&&pending){pending={...pending,revision};savedState?.write({pending});syncProgress();}
 else{pending=null;savedState?.write({pending:null});page=Math.min(pdf.numPages,Math.max(1,current.page));shownPage=page;progressStatus('Maendeleo ya akaunti yametumika.');render();}
}
$('#reader-use-local').onclick=()=>resolveConflict(true);
$('#reader-use-account').onclick=()=>resolveConflict(false);
$('#reader-retry-save').onclick=()=>syncProgress();
window.addEventListener('online',()=>syncProgress());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')syncProgress();});

function updateButtons(){
  const ready=!!pdf;
  $('#prev').disabled=!ready||page<=1;
  $('#next').disabled=!ready||page>=pdf.numPages;
  $('#zoom-in').disabled=!ready||zoom>=2.5;
  $('#zoom-out').disabled=!ready||zoom<=.5;

  $('#share-book').disabled=details?.can_share!==true;
  for(const id of ['reader-text','reader-bookmark','reader-remove-bookmark'])$('#'+id).disabled=!ready;
  $('#reader-speak').disabled=!ready||!('speechSynthesis' in window)||!window.speechSynthesis.getVoices().some(v=>v.localService&&/^sw/i.test(v.lang));
  $('#pages').textContent=ready?page+' / '+pdf.numPages:'— / —';
  $('#zoom-label').textContent=Math.round(zoom*100)+'%';
  const jump=$('#page-jump');jump.disabled=!ready;if(ready){jump.max=pdf.numPages;jump.value=page;}$('#reader-progress').value=ready?Math.round(page/pdf.numPages*100):0;
}
async function render(){
  if(!pdf)return;
  const renderId=++desiredRender;
  ++textRequest;$('#reader-text-output').hidden=true;$('#reader-text-output').textContent='';window.speechSynthesis?.cancel();
  if(paint){try{paint.cancel();await paint.promise}catch{}}
  const current=await pdf.getPage(page);
  if(renderId!==desiredRender)return;
  const stage=$('#pdf-stage'),unit=current.getViewport({scale:1});
  const scale=Math.min(1.7,(stage.clientWidth-25)/unit.width)*zoom;
  const viewport=current.getViewport({scale});
  const canvas=$('#page-canvas'),context=canvas.getContext('2d');
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.floor(viewport.width*ratio);
  canvas.height=Math.floor(viewport.height*ratio);
  canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';
  canvas.hidden=false;$('#reader-message').hidden=true;
  paint=current.render({canvasContext:context,viewport,transform:[ratio,0,0,ratio,0,0]});
  try{await paint.promise;}catch(e){if(e?.name!=='RenderingCancelledException')message('Imeshindikana kuonyesha ukurasa.');return;}
  if(renderId!==desiredRender)return;paint=null;
  updateButtons();
  queueProgress();
}
$('#prev').onclick=()=>{if(page>1){page--;render()}};
$('#next').onclick=()=>{if(pdf&&page<pdf.numPages){page++;render()}};
$('#zoom-in').onclick=()=>{zoom=Math.min(2.5,Math.round((zoom+.25)*100)/100);render()};
$('#zoom-out').onclick=()=>{zoom=Math.max(.5,Math.round((zoom-.25)*100)/100);render()};
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(render,200)});
async function openBook(){
  $('#retry-reader').hidden=true;
  if(!bookId&&!/^[a-f0-9]{64}$/.test(token||'')){message('Kiungo cha kitabu hakipo au si sahihi.');return}
  try{
    details=await request('read');
    $('#reader-title').textContent=details.title;document.title=details.title+' | AKILI STORE';
    updateButtons();
    const pdfjs=await import('/vendor/pdfjs/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdfjs/pdf.worker.min.mjs';
    pdf=await pdfjs.getDocument({url:details.url}).promise;
    revision=details.progress_revision??null;
    const scope=bookId&&/^[a-f0-9]{64}$/.test(details.reader_scope||'')?'account:'+details.reader_scope:!bookId&&/^AKS-[A-F0-9]{12}$/.test(details.watermark_ref||'')?'guest:'+details.watermark_ref:null;
    let storage;try{storage=window.localStorage;}catch{}
    savedState=readerState(storage,scope,pdf.numPages);
    const local=savedState.read();
    bookmarks=local.bookmarks;showBookmarks();
    pending=bookId?local.pending:null;
    const remote=Math.min(pdf.numPages,Math.max(1,Number(details.page)||1));
    page=bookId?(pending?.page||remote):(local.page||1);
    shownPage=page; // opening or resizing is not itself a page change
    if(pending){
      if(pending.revision!==revision&&pending.page!==remote)showConflict({page:remote,revision});
      else if(pending.page===remote){pending=null;savedState.write({pending:null});}
      else syncProgress();
    }
    updateButtons();await render();
  }catch(e){
    if(e.status===401){message('Ingia kwa akaunti uliyotumia kununua kitabu.');const login=$('#reader-login');login.href='/login?next='+encodeURIComponent(location.pathname+location.search);login.hidden=false;}
    else message(details?'Msomaji hajafunguka. Jaribu tena au wasiliana na msaada.':e.message||'Imeshindikana kufungua PDF.');
    $('#retry-reader').hidden=false;updateButtons();
  }
}
$('#page-jump').addEventListener('change',e=>{if(!pdf)return;const target=Number(e.target.value);if(Number.isInteger(target)&&target>=1&&target<=pdf.numPages){page=target;render();}else updateButtons();});
const toolStatus=s=>$('#reader-tool-status').textContent=s;
async function pageText(speak=false){
 if(!pdf)return;const seq=++textRequest,at=page;
 try{const p=await pdf.getPage(at),content=await p.getTextContent();if(seq!==textRequest||at!==page)return;const text=content.items.map(i=>typeof i.str==='string'?i.str:'').join(' ').trim();
  if(!text){toolStatus('Ukurasa huu ni picha au hauna maandishi yanayoweza kusomwa.');return;}
  if(speak){const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>v.localService&&/^sw/i.test(v.lang));if(!voice){toolStatus('Sauti ya Kiswahili ya ndani ya kifaa haipatikani.');return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;window.speechSynthesis.speak(u);toolStatus('Inasoma kwa sauti ya kifaa.');}
  else{$('#reader-text-output').textContent=text;$('#reader-text-output').hidden=false;toolStatus('Maandishi ya ukurasa '+at);}
 }catch{toolStatus('Maandishi ya ukurasa hayakuweza kufunguliwa.');}
}
$('#reader-text').onclick=()=>pageText();
$('#reader-speak').onclick=()=>pageText(true);
window.speechSynthesis?.addEventListener?.('voiceschanged',updateButtons);
$('#reader-bookmark').onclick=()=>{if(!pdf)return;const name=window.prompt('Jina la alama','Ukurasa '+page);if(name===null)return;if(!bookmarks.has(page)&&bookmarks.size>=200){toolStatus('Futa alama moja kabla ya kuongeza nyingine.');return;}bookmarks.set(page,String(name).trim().slice(0,100)||'Ukurasa '+page);showBookmarks();toolStatus(savedState?.write({bookmarks})?'Alama imehifadhiwa kwenye kifaa hiki.':'Alama imewekwa kwa kikao hiki tu.');};
$('#reader-remove-bookmark').onclick=()=>{if(!pdf)return;const target=Number($('#reader-bookmarks').value)||page;if(!bookmarks.delete(target)){toolStatus('Hakuna alama ya kufuta.');return;}showBookmarks();toolStatus(savedState?.write({bookmarks})?'Alama imefutwa kwenye kifaa hiki.':'Alama imefutwa kwa kikao hiki.');};
$('#reader-bookmarks').onchange=e=>{const p=Number(e.target.value);if(pdf&&bookmarks.has(p)&&p<=pdf.numPages){page=p;render();}};
$('#share-book').onclick=async()=>{if(details?.can_share!==true)return;try{const result=await shareBook({slug:details.slug,title:details.title});const out=$('#share-message');out.textContent=result.copied?'Link imenakiliwa.':result.shared?'Link imeshirikiwa.':result.cancelled?'':'Link: '+result.url;out.hidden=!out.textContent;}catch{toolStatus('Link haikuweza kushirikiwa.');}};
window.addEventListener('pagehide',()=>{window.speechSynthesis?.cancel();syncProgress();});
$('#retry-reader').onclick=openBook;
openBook();
