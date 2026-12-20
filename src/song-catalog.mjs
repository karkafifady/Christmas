const idPattern=/^[a-f0-9]{24}$/;
const pathPattern=/^songs\/audio\/[a-f0-9]{24}\.(mp3|wav|m4a|aac|ogg|flac|webm)$/;
export const validEntry=x=>x&&idPattern.test(x.id)&&typeof x.en==='string'&&x.en.trim()&&x.en.length<=120&&typeof x.ar==='string'&&x.ar.length<=120&&pathPattern.test(x.path)&&x.path.split('/').pop().startsWith(x.id+'.');
export function validateCatalog(x){if(!Array.isArray(x)||x.length>1000||!x.every(validEntry)||new Set(x.map(v=>v.id)).size!==x.length)throw Error('Invalid song catalog');return x}
export const displayTitle=x=>x.en+(x.ar?' / '+x.ar:'');
export const songKey=x=>'song:'+x.id;
export function isAudioPath(x){return typeof x==='string'&&pathPattern.test(x)}
export async function publishedSongs(){const response=await fetch(new URL('../songs/catalog.json',import.meta.url),{cache:'no-store'});if(!response.ok)throw Error('Song catalog unavailable');return validateCatalog(await response.json())}
