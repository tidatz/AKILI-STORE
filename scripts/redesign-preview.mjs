/* Generate an offline, self-contained owner preview from the actual frontend.
   No production API, authentication, credentials, billing or data. */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>readFileSync(new URL('../public/'+p,import.meta.url),'utf8');
const logo='data:image/webp;base64,'+readFileSync(new URL('../public/assets/akili-store-logo.webp',import.meta.url)).toString('base64');
const moduleText=p=>read(p).replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
const css=['market.css','preferences.css','redesign.css'].map(read).join('\n').replace(/@import[^;]*;/g,'');
const source=moduleText('market.js').replaceAll('/assets/akili-store-logo.webp',logo).replace(/\n\(async\(\)=>\{const settings=await authSettings\(\)[\s\S]*$/,'');
const fixture=`
const previewOrigin='https://preview.invalid';
let location=new URL(previewOrigin+'/'), demoRole='guest';
const history={state:{},pushState(_,__,url){location=new URL(url,previewOrigin)},replaceState(_,__,url){location=new URL(url,previewOrigin)}};
const demoAuthor='00000000-0000-4000-8000-000000000001';
const demoBooks=[
 ['safari-ya-maarifa','Safari ya Maarifa','Amina Juma','Elimu',12000,'#173351'],
 ['biashara-makini','Biashara Makini','Hassan Omari','Biashara',18000,'#6e252e'],
 ['nguvu-ya-tabia','Nguvu ya Tabia Ndogo','Amina Juma','Maendeleo Binafsi',15000,'#234b41'],
 ['fedha-kwa-vitendo','Fedha kwa Vitendo','Salma Ali','Fedha',10000,'#6d572e'],
 ['ubunifu','Ubunifu wa Kila Siku','Hassan Omari','Maendeleo Binafsi',8500,'#55416b'],
 ['afya','Afya na Maisha','Salma Ali','Afya',14000,'#235a68']
].map(([slug,title,author_name,category,price_tzs,color],i)=>({id:'demo-'+i,slug,title,author_name,category,price_tzs,language:'Kiswahili',status:'published',page_count:86+i*7,description:'Kitabu cha mfano kwa ajili ya kukagua muonekano wa AKILI STORE. Maudhui na bei si bidhaa halisi.',author_path:'/authors/id/'+(i%3===0?demoAuthor:('00000000-0000-4000-8000-00000000000'+(i%3+2))),has_preview:i%2===0,can_share:false,cover_url:null,color,updated_at:'2026-12-15'}));
function makeCover(b){const canvas=document.createElement('canvas');canvas.width=320;canvas.height=480;const ctx=canvas.getContext('2d');ctx.fillStyle=b.color;ctx.fillRect(0,0,320,480);ctx.fillStyle='#fff';ctx.fillRect(26,30,45,4);ctx.font='14px sans-serif';ctx.fillText('AKILI • MFANO',26,60);ctx.font='bold 38px sans-serif';let line='',y=175;for(const word of b.title.split(' ')){const n=line?line+' '+word:word;if(ctx.measureText(n).width>264&&line){ctx.fillText(line,26,y);y+=48;line=word;}else line=n;}ctx.fillText(line,26,y);ctx.font='17px sans-serif';ctx.fillText(b.author_name,26,420);ctx.globalAlpha=.15;ctx.strokeStyle='#fff';ctx.lineWidth=3;for(let i=0;i<5;i++)ctx.strokeRect(222+i*12,310+i*12,120,120);return canvas.toDataURL('image/png');}
demoBooks.forEach(b=>b.cover_url=makeCover(b));
const demoCatalog={books:demoBooks,settings:{appearance:{design:'classic',mode:'normal'},primary_color:'#D92332'},payments_enabled:false};
const demoAuthorData={books:demoBooks.filter(b=>b.author_name==='Amina Juma'),ledger:[{amount_tzs:12000}],balance:{earned:27000,available:17000,withdrawn:10000},withdrawals:[],profiles:[]};
const demoAdminData={books:demoBooks,orders:[],reviews:[],integration:{payments_enabled:false},withdrawals:[],ledger:[],profiles:[],tickets:[]};
const demoLibrary={books:[{...demoBooks[0],progress:{page:18,total_pages:86}},{...demoBooks[2],progress:null}]};
const demoAffiliate={status:'active',code:'DEMO',books:demoBooks,rules:[],campaigns:[],withdrawals:[],ledger:[],clicks:24,earned:1200,available:1200};
const session=()=>demoRole!=='guest'?{demo:true}:null;
const safeNext=x=>typeof x==='string'&&x.startsWith('/')&&!x.startsWith('//')?x:'/';
const rememberNext=()=>{};
const authSettings=async()=>({});
const api=async(action,body)=>{switch(action){
case 'catalog':return demoCatalog;
case 'market-me':return {user:{role:demoRole==='affiliate'?'reader':demoRole,display_name:'Amina Juma (Mfano)',email:'mfano@example.invalid',unread_notifications:0}};
case 'market-library':return demoLibrary;
case 'market-author-data':return demoAuthorData;
case 'market-admin-data':return demoAdminData;
case 'market-affiliate-data':return demoAffiliate;
case 'market-orders':return {orders:[]};
case 'book-reviews':return {reviews:[]};
case 'public-author':{const b=demoBooks.find(b=>b.author_path.endsWith(body.authorId||'none'));return {author:{display_name:b?.author_name||'Mwandishi wa mfano'},books:demoBooks.filter(x=>x.author_name===b?.author_name)}}
case 'market-notifications':return {notifications:[]};
case 'market-support':return {tickets:[]};
default:throw Error('Preview: huduma hii haijaunganishwa na backend. Hakuna ombi halisi lililotumwa.');}};
const login=register=undefined;
`;
// Import helpers used by the real frontend; keep auth and all network calls unavailable.
const helpers=moduleText('icons.js')+'\n'+moduleText('experience-ui.js').replace(/^const h=.*\n/m,'')+'\n'+moduleText('reporting.js')+'\n'+moduleText('checkout-attempt.js');
const preflight=`
const signout=async()=>{demoRole='guest';};const register=async()=>{throw Error('Preview pekee')};const login=register,recover=register,googleLogin=register,callback=register,changePassword=register,shareBook=register,uploadMime=register,uploadBinary=register;
`;
const controls=`
window.akiliAppearance={setDefaults(){},current(){return {design:'classic',mode:'normal'}},personal(){return {}},setPersonal(v){document.documentElement.dataset.theme=v.mode==='dark'?'dark':'light';}};
document.querySelector('#preview-roles').addEventListener('change',e=>{demoRole=e.target.value;me=null;invalidate();navigate({guest:'/',reader:'/my-library',author:'/author-dashboard',affiliate:'/affiliate-dashboard',admin:'/admin'}[demoRole]);});
document.querySelector('#preview-theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark'};
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const href=a.getAttribute('href');if(!href||href.startsWith('#'))return;if(!href.startsWith('/')||href.startsWith('//')){e.preventDefault();e.stopImmediatePropagation();return}e.preventDefault();e.stopImmediatePropagation();if(href.startsWith('/reader.html')){modal('PDF Reader — mfano','<p>Ukurasa wa mfano. Hakuna PDF halisi iliyofunguliwa.</p><p>Maendeleo: 18 / 86</p>');return;}navigate(href);},true);
document.addEventListener('submit',e=>{if(e.target.id==='search-form')return;e.preventDefault();e.stopImmediatePropagation();toast('Preview: hakuna data au malipo halisi yaliyotumwa.');},true);
document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el)return;const allowed=['menu','side-open','side-close','category','clear-filters','catalog-more','editor-next','editor-back','toggle-password','retry'];if(allowed.includes(el.dataset.action))return;e.preventDefault();e.stopImmediatePropagation();if(el.dataset.action==='preview')modal('Sampuli ya kitabu','<p>Hii ni sampuli ya maandishi ya majaribio. Hakuna PDF ya mteja.</p>');else toast('Preview: hatua hii haitumi ombi halisi.');},true);
render();
`;
const index=read('index.html');
const body=index.slice(index.indexOf('<body>')+6,index.indexOf('<script type="module"')).replace(/\/assets\/akili-store-logo.webp/g,logo);
const html='<!doctype html><html lang="sw" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><title>AKILI STORE — Preview</title><style>'+css+'\n#preview-bar{position:sticky;top:0;z-index:100;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:8px;background:#08152f;color:white;font:13px system-ui}#preview-bar select,#preview-bar button{color:#08152f;background:white;padding:5px;border-radius:6px;border:none} .initial-load{display:none}</style></head><body><div id="preview-bar"><strong>PREVIEW • DATA ZA MFANO</strong><label>Workspace <select id="preview-roles"><option value="guest">Mgeni</option><option value="reader">Msomaji</option><option value="author">Mwandishi</option><option value="affiliate">Affiliate</option><option value="admin">Admin</option></select></label><button id="preview-theme">Light / Dark</button></div>'+body+'<script>'+fixture.replace('const login=register=undefined;','')+preflight+helpers+'\n'+source+'\n'+controls+'</script></body></html>';
writeFileSync(resolve(process.argv[2]||'AKILI-STORE-Redesign-Preview.html'),html);
