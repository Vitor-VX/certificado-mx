export const attributionKeys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','campaign_id','adset_id','ad_id','creative_id','referrer'];
export function normalizeAttribution(data){
  if(!data||typeof data!=='object')return {};
  return Object.fromEntries(attributionKeys.filter(k=>typeof data[k]==='string'&&data[k].trim()).map(k=>[k,data[k].trim().slice(0,160)]));
}
const storageKey='acta-order-attribution';
export function captureAttribution(){
  if(typeof window==='undefined')return;
  try{
    const params=new URLSearchParams(window.location.search);
    const current=normalizeAttribution(Object.fromEntries(attributionKeys.filter(k=>k!=='referrer').map(k=>[k,params.get(k)])));
    const saved=sessionStorage.getItem(storageKey);
    if(Object.keys(current).length){
      sessionStorage.setItem(storageKey,JSON.stringify(current));
    }else if(!saved){
      const ref=document.referrer?new URL(document.referrer):null;
      sessionStorage.setItem(storageKey,JSON.stringify(ref&&ref.origin!==window.location.origin?{referrer:ref.origin}:{}));
    }
  }catch{}
}
export function getAttribution(){
  try{return normalizeAttribution(JSON.parse(sessionStorage.getItem(storageKey)||'{}'))}catch{return {}}
}
