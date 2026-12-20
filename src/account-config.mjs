// Fixed authorized host scopes; the database rules enforce the same mapping.
export const HOST_UID='trY5BmnWMdXnvjDpGM2NMjxNGjw2';
export const TEST_UID='Wbo2fDI4SsPhnKxcHLxLcfXLGQJ3';
export const BASE='christmas2026';
export const TEST_BASE='christmas2026_test';
export function hostScope(uid){return uid===HOST_UID?{kind:'championship',base:BASE,preset:true}:uid===TEST_UID?{kind:'test',base:TEST_BASE,preset:false}:null}
export function inviteCode(scope,key){return (scope==='test'?'test-':'')+key}
export function parseInvite(input){const code=String(input??'').trim().split('#').pop().toLowerCase();const match=/^(test-)?([0-9a-f]{32})$/.exec(code);return match?{base:match[1]?TEST_BASE:BASE,key:match[2],code}:null}
