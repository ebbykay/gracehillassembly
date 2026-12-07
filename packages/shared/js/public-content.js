// Static, reviewed website data stays the fallback when live publishing is disabled.
(() => {
 const base='https://gracehill-api-staging.onrender.com/public/content/';
 window.gracehillPublicContent=async function(kind,fallback){
  // Only the actual published site consumes the hosted read model. Local tests may inject it explicitly.
  if(location.origin!=='https://ebbykay.github.io')return fallback();
  try{const res=await fetch(base+kind,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(3500)});
   if(!res.ok)throw Error('unavailable');const value=await res.json();if(value.version!==1)throw Error('version');if(kind==='schedule'?(!value.data||typeof value.data!=='object'||Array.isArray(value.data)):!Array.isArray(value.data))throw Error('shape');return value.data;
  }catch{return fallback();}
 };
})();
