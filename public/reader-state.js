// Only non-sensitive reader metadata is persisted, scoped to a verified reader
// identity. The signed PDF and bearer/receipt tokens are never stored here.
export function readerState(storage,scope,total){
 const key=scope?'akili-reader-state-v1:'+scope:null;
 const validPage=p=>Number.isInteger(p)&&p>=1&&p<=total;
 const validRevision=r=>r===null||typeof r==='string'&&r.length<=40&&Number.isFinite(Date.parse(r));
 function read(){
  try{
   const x=key?JSON.parse(storage.getItem(key)||'null'):null;
   const pending=x?.pending&&validPage(x.pending.page)&&x.pending.total===total&&validRevision(x.pending.revision)?x.pending:null;
   const bookmarks=new Map((Array.isArray(x?.bookmarks)?x.bookmarks:[]).slice(0,200).filter(x=>Array.isArray(x)&&validPage(x[0])&&typeof x[1]==='string').map(([p,n])=>[p,n.slice(0,100)]));
   return {pending,bookmarks,page:validPage(x?.page)?x.page:null};
  }catch{return {pending:null,bookmarks:new Map(),page:null};}
 }
 function write(change){
  if(!key)return false;
  try{const old=read(),next={...old,...change};storage.setItem(key,JSON.stringify({...next,bookmarks:[...next.bookmarks]}));return true;}catch{return false;}
 }
 return {read,write};
}
