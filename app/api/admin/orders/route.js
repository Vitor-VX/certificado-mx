import {listOrders,updateOrder,photoUrl} from '../../../../lib/store';
export const runtime='nodejs';
function authorized(request){
  const pass=process.env.ADMIN_PASSWORD;
  return Boolean(pass)&&request.headers.get('x-admin-password')===pass;
}
export async function GET(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  const orders=await listOrders();
  for(const o of orders)o.photoUrl=await photoUrl(o.photoKey).catch(()=>null);
  return Response.json({orders});
}
export async function POST(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  const {id,status}=await request.json();
  if(!id||!['paid','delivered','pending'].includes(status))return Response.json({error:'Datos inválidos'},{status:400});
  await updateOrder(id,{status,deliveredAt:status==='delivered'?new Date().toISOString():null});
  return Response.json({ok:true});
}
