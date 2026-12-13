import {HttpError,eq,isUuid,one,rows} from './lib.mjs';

const validId=id=>typeof id==='string'&&isUuid(id);
export const authorStorefrontPath=id=>validId(id)?'/authors/id/'+id.toLowerCase():'';
const missing=()=>new HttpError(404,'Mwandishi hakupatikana.');
const duplicate=()=>new HttpError(409,'Kiungo hiki cha zamani hakimtambulishi mwandishi mmoja. Fungua jina la mwandishi kutoka ukurasa wa kitabu chake.');
const slugForm=s=>s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const aliases=s=>{
 const original=String(s||'').normalize('NFKD');
 // Former client accidentally left combining marks in some links. Keep both
 // forms resolvable, but never use either form for a newly generated link.
 return [slugForm(original.replace(/[\u0300-\u036f]/g,'')),slugForm(original.replace(/[\\u0300-\\u036f]/g,''))];
};
const profileFields='user_id,display_name,bio,role,status,deleted_at';
const bookFields='id,author_id,slug,title,subtitle,description,price_tzs,cover_path,author_name,category,language,page_count,preview_path,status';

async function legacyCandidates(table,fields,order,filter=''){
 const batch=250,total=2000,maxPages=64,result=[];
 const incomplete=()=>new HttpError(503,'Kiungo cha zamani hakijathibitishwa. Fungua jina la mwandishi kutoka ukurasa wa kitabu chake.');
 let offset=0;
 // PostgREST can cap a response below the requested size. Only an empty page
 // proves completion; both row and request budgets fail closed on partial scans.
 for(let page=0;page<maxPages;page++){
   const limit=Math.min(batch,total-offset+1);
   const group=await rows(table,'select='+fields+'&order='+order+'&limit='+limit+'&offset='+offset+filter);
   if(!Array.isArray(group)||group.length>limit||offset+group.length>total)throw incomplete();
   if(!group.length)return result;
   result.push(...group);
   offset+=group.length;
 }
 throw incomplete();
}

async function legacyAuthorId(slug){
 if(typeof slug!=='string'||slug.length>200)throw missing();
 // Incoming links can carry the original accented spelling. Normalize only
 // Latin diacritics, then verify the same strict slug grammar as before.
 slug=slug.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw missing();
 const [profiles,books]=await Promise.all([
   legacyCandidates('akili_profiles','user_id,display_name','user_id.asc','&role=eq.author'),
   legacyCandidates('ebook_books','author_id,author_name','id.asc','&status=eq.published&author_id=not.is.null')
 ]);
 const ids=new Set([
   ...profiles.filter(p=>aliases(p.display_name).includes(slug)).map(p=>p.user_id),
   ...books.filter(b=>aliases(b.author_name).includes(slug)).map(b=>b.author_id)
 ].filter(validId).map(v=>v.toLowerCase()));
 if(ids.size!==1)throw ids.size?duplicate():missing();
 return ids.values().next().value;
}

export async function publicAuthor({authorId,slug}){
 // An explicit malformed ID must never fall back to legacy name resolution.
 const legacy=authorId===undefined;
 if(!legacy&&!validId(authorId))throw missing();
 const id=legacy?await legacyAuthorId(slug):authorId.toLowerCase();
 const profile=await one('akili_profiles',eq('user_id',id),profileFields);
 if(!profile||profile.user_id!==id||profile.status!=='active'||profile.deleted_at)throw missing();
 const admin=profile.role!=='author'?await one('ebook_admins',eq('user_id',id),'user_id'):null;
 if(profile.role!=='author'&&admin?.user_id!==id)throw missing();
 const rowsForAuthor=await rows('ebook_books','select='+bookFields+'&'+eq('author_id',id)+'&status=eq.published&order=featured.desc,created_at.desc,id.asc&limit=250');
 const books=rowsForAuthor.filter(b=>b.author_id===id&&b.status==='published');
 // Publishing admins without books have not exposed themselves as authors.
 if(profile.role!=='author'&&!books.length)throw missing();
 return {author:{display_name:profile.display_name,bio:profile.bio||''},books,canonical_path:authorStorefrontPath(id),legacy};
}
