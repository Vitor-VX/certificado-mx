import {getOrder,updateOrder,photoUrl} from '../../../../lib/store';
import {dashboardData} from '../../../../lib/dashboard';
import {deliverOrder} from '../../../../lib/customer-email';
import {getBonusLinks} from '../../../../lib/bonus-links';
export const runtime='nodejs';
export const maxDuration=60;
function authorized(request){
  const pass=process.env.ADMIN_PASSWORD;
  return Boolean(pass)&&request.headers.get('x-admin-password')===pass;
}
export async function GET(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  try{
    const params=new URL(request.url).searchParams;
    const page=Math.max(1,Math.min(100000,parseInt(params.get('page')||'1',10)||1));
    const data=await dashboardData({page,status:params.get('status')||'',q:(params.get('q')||'').trim()});
    await Promise.all(data.orders.map(async o=>{
      o.photoUrl=await photoUrl(o.photoKey).catch(()=>null);
      o.photoDownloadUrl=await photoUrl(o.photoKey,true).catch(()=>null);
    }));
    const bonusLinksReady=getBonusLinks().every(b=>Boolean(b.url));
    return Response.json({...data,bonusLinksReady});
  }catch{return Response.json({error:'Não foi possível carregar os pedidos.'},{status:503})}
}
export async function POST(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  const {id,status,action}=await request.json();
  if(id&&action==='retry_customer_email'){
    const order=await getOrder(id);
    if(!order||!['paid','delivered'].includes(order.status))return Response.json({error:'Pedido não está pago.'},{status:400});
    const delivery=await deliverOrder(order);
    return delivery.ok?Response.json({ok:true,delivery}):Response.json({error:delivery.error||'Falhou a entrega automática.'},{status:502});
  }
  if(!id||!['paid','delivered','pending'].includes(status))return Response.json({error:'Datos inválidos'},{status:400});
  await updateOrder(id,{status,deliveredAt:status==='delivered'?new Date().toISOString():null});
  return Response.json({ok:true});
}
