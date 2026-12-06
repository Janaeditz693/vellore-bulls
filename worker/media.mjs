// siteAssets and the public Firebase web API key are supplied by the build.
const maxPhotoBytes = 2 * 1024 * 1024;
const logoFallback = 'Image storage has not been connected yet.';
function problem(message,status) {
  return Response.json({message},{status,headers:{'Cache-Control':'no-store'}});
}
async function limitedBytes(request) {
  if (Number(request.headers.get('Content-Length'))>maxPhotoBytes) return null;
  const reader=request.body?.getReader();
  if (!reader) return null;
  let size=0;
  const chunks=[];
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    size+=value.length;
    if (size>maxPhotoBytes) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes=new Uint8Array(size);
  let offset=0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.length; }
  return bytes;
}
async function digest(bytes) {
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
}
async function upload(request,bucket,id) {
  if (!bucket) return problem(logoFallback,503);
  const token=request.headers.get('Authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1];
  if (!token) return problem('Sign in to upload a photo.',401);
  if (request.headers.get('Content-Type')!=='image/jpeg') return problem('Choose a JPEG image.',415);
  const lookup=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+firebaseApiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})});
  if (!lookup.ok) return problem(lookup.status>=500?'Sign-in verification is temporarily unavailable.':'Sign in again to upload a photo.',lookup.status>=500?503:401);
  const uid=(await lookup.json()).users?.[0]?.localId;
  if (!uid || !/^[\w-]{1,128}$/.test(uid)) return problem('Could not verify this member.',401);
  const bytes=await limitedBytes(request);
  if (!bytes) return problem('Choose a photo smaller than 2 MB.',413);
  if (bytes.length<4 || bytes[0]!==255 || bytes[1]!==216 || bytes[2]!==255) return problem('This photo could not be read.',415);
  const suffix=uid+'/'+id+'/'+await digest(bytes);
  await bucket.put(suffix+'.jpg',bytes,{httpMetadata:{contentType:'image/jpeg'}});
  return Response.json({photo:'/media/'+suffix+'.jpg'},{headers:{'Cache-Control':'no-store'}});
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    const uploadRoute=url.pathname.match(/^\/api\/post-images\/([\w-]{8,64})$/);
    if (uploadRoute) {
      if (request.method!=='POST') return problem('POST required.',405);
      try { return await upload(request,env.BUCKET,uploadRoute[1]); }
      catch { return problem('Photo storage is temporarily unavailable.',503); }
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405});
    const photo=url.pathname.match(/^\/media\/([\w-]{1,128}\/[\w-]{8,64}\/[a-f0-9]{64}\.jpg)$/);
    if (photo) {
      if (!env.BUCKET) return problem(logoFallback,503);
      const key=photo[1];
      const head=request.method==='HEAD';
      const object=head?await env.BUCKET.head(key):await env.BUCKET.get(key);
      if (!object) return new Response('Photo not found',{status:404});
      const headers={'Content-Type':'image/jpeg','Cache-Control':'public, max-age=31536000, immutable','ETag':object.httpEtag,'X-Content-Type-Options':'nosniff'};
      return new Response(head?null:object.body,{headers});
    }
    const asset=siteAssets[url.pathname==='/'?'/index.html':url.pathname];
    if (!Array.isArray(asset)) return new Response('Not found',{status:404});
    const [type,base64]=asset;
    return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff'}});
  }
};
