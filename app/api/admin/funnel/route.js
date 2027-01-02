import {funnelEventsCol,listLocalFunnelEvents,mongoConfigured} from '../../../../lib/store';

export const runtime='nodejs';
export const dynamic='force-dynamic';
function authorized(request){const pass=process.env.ADMIN_PASSWORD;return Boolean(pass)&&request.headers.get('x-admin-password')===pass}
function summarize(events){
  const group=(items,keyOf)=>{
    const groups=new Map();
    for(const item of items){const key=JSON.stringify(keyOf(item));if(!groups.has(key))groups.set(key,{_id:keyOf(item),sessions:new Set()});groups.get(key).sessions.add(item.sessionId)}
    return Array.from(groups.values(),item=>({_id:item._id,count:item.sessions.size}));
  };
  const totals=group(events.filter(e=>e.type==='page_view'),e=>e.page);
  const sections=group(events.filter(e=>e.type==='section_view'&&e.page==='home'),e=>e.section);
  const steps=group(events.filter(e=>['checkout_step','payment_generated'].includes(e.type)),e=>({type:e.type,step:e.step}));
  const exits=group(events.filter(e=>e.type==='session_exit'),e=>({page:e.page,section:e.section})).sort((a,b)=>b.count-a.count).slice(0,12);
  return{totals,sections,steps,exits};
}

export async function GET(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  try{
    const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
    if(!mongoConfigured&&process.env.NODE_ENV==='development')return Response.json({since,...summarize(await listLocalFunnelEvents(since))});
    const col=await funnelEventsCol();
    const [totals,sections,steps,exits]=await Promise.all([
      col.aggregate([{$match:{createdAt:{$gte:since},type:'page_view'}},{$group:{_id:'$page',sessions:{$addToSet:'$sessionId'}}},{$project:{_id:1,count:{$size:'$sessions'}}}]).toArray(),
      col.aggregate([{$match:{createdAt:{$gte:since},type:'section_view',page:'home'}},{$group:{_id:'$section',sessions:{$addToSet:'$sessionId'}}},{$project:{_id:1,count:{$size:'$sessions'}}}]).toArray(),
      col.aggregate([{$match:{createdAt:{$gte:since},type:{$in:['checkout_step','payment_generated']},page:'checkout'}},{$group:{_id:{type:'$type',step:'$step'},sessions:{$addToSet:'$sessionId'}}},{$project:{_id:1,count:{$size:'$sessions'}}}]).toArray(),
      col.aggregate([{$match:{createdAt:{$gte:since},type:'session_exit'}},{$group:{_id:{page:'$page',section:'$section'},sessions:{$addToSet:'$sessionId'}}},{$project:{_id:1,count:{$size:'$sessions'}}},{$sort:{count:-1}},{$limit:12}]).toArray()
    ]);
    return Response.json({since,totals,sections,steps,exits});
  }catch{return Response.json({error:'Não foi possível carregar o funil.'},{status:503})}
}
