import {createHmac,timingSafeEqual} from 'node:crypto';
import {getOrder,updateOrder} from '../../../../lib/store';
import {sendPreparationEmail} from '../../../../lib/customer-email';
export const runtime='nodejs';

// Pago confirmado -> pedido queda "paid" listo para edición/envío manual (admin).
// Aviso por correo al dueño (opcional, vía Resend) para editar y enviar rápido.
export async function POST(request){
  const secret=process.env.XPAG_CLIENT_SECRET;
  if(!secret)return new Response('Unavailable',{status:503});
  const raw=await request.text(),signature=request.headers.get('x-webhook-signature')||'';
  const expected=createHmac('sha256',secret).update(raw).digest('hex');
  const a=Buffer.from(expected),b=Buffer.from(signature);
  if(a.length!==b.length||!timingSafeEqual(a,b))return new Response('Unauthorized',{status:401});
  try{
    const event=JSON.parse(raw);
    if(event.type!=='cashin'||event.status!=='confirmed')return Response.json({ok:true});
    const order=await getOrder(event.external_id);
    if(!order||event.currency!=='MXN'||Number(event.amount)!==order.amount)return new Response('Order mismatch',{status:400});
    if(order.status==='paid'||order.status==='delivered'){
      await sendPreparationEmail(order);
      return Response.json({ok:true});
    }
    await updateOrder(order.id,{status:'paid',transactionId:event.transaction_id||null,paidAt:new Date().toISOString()});
    await sendPreparationEmail({...order,status:'paid'});
    const {RESEND_API_KEY,RESEND_FROM,OWNER_EMAIL,APP_BASE_URL}=process.env;
    if(RESEND_API_KEY&&RESEND_FROM&&OWNER_EMAIL){
      await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({from:RESEND_FROM,to:[OWNER_EMAIL],subject:'💌 Acta pagada: '+order.names+' (modelo '+order.model+')',
          text:'Pedido pagado listo para editar y enviar.\nPareja: '+order.names+'\nCiudad: '+order.city+'\nInicio: '+order.startDate+'\nModelo: '+order.model+'\nPlan: '+order.plan+' $'+order.amount+' MXN\nCorreo cliente: '+order.email+'\nAdmin: '+(APP_BASE_URL||'')+'/admin'})}).catch(()=>{});
    }
    return Response.json({ok:true});
  }catch(e){console.error('Webhook Acta:',e.message);return new Response('Retry later',{status:503})}
}
