import {saveFunnelEvents} from '../../../../lib/store';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const types=new Set(['page_view','section_view','checkout_step','payment_method','payment_generated','session_exit']);
const pages=new Set(['home','checkout']);
const clean=(v,max)=>typeof v==='string'?v.slice(0,max):'';

export async function POST(request){
  try{
    const body=await request.json();
    if(!Array.isArray(body.events)||body.events.length>40)return Response.json({ok:true});
    const events=body.events.flatMap(item=>{
      const type=clean(item?.type,32),page=clean(item?.page,16),sessionId=clean(item?.sessionId,64);
      if(!types.has(type)||!pages.has(page)||!/^[\w-]{12,64}$/.test(sessionId))return [];
      const event={type,page,sessionId,createdAt:new Date().toISOString()};
      if(type==='section_view'||type==='session_exit')event.section=clean(item.section,48);
      if(type==='checkout_step')event.step=Math.max(0,Math.min(2,Number(item.step)||0));
      if(type==='payment_method'&&['SPEI','OXXO'].includes(item.method))event.method=item.method;
      if(type==='payment_generated')event.plan=['esencial','completo'].includes(item.plan)?item.plan:'';
      return [event];
    });
    await saveFunnelEvents(events);
    return Response.json({ok:true});
  }catch{return Response.json({ok:false},{status:503})}
}
