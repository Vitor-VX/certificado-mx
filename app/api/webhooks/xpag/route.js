import {createHmac,timingSafeEqual} from 'node:crypto';
import {getOrder,updateOrder} from '../../../../lib/store';
import {deliverOrder,normalizeFrom} from '../../../../lib/customer-email';
export const runtime='nodejs';
export const maxDuration=60;

// Pago confirmado -> genera el/los certificado(s) y los envía directo al
// cliente por Resend (Básico: 1 + Kit y Credencial; Completo: 2 + 5 bonos).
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
      const retry=await deliverOrder(order);
      return retry.ok?Response.json({ok:true}):new Response('Delivery retry later',{status:503});
    }
    await updateOrder(order.id,{status:'paid',transactionId:event.transaction_id||null,paidAt:new Date().toISOString()});
    const delivery=await deliverOrder({...order,status:'paid'});
    const {RESEND_API_KEY,RESEND_FROM,OWNER_EMAIL,APP_BASE_URL}=process.env;
    if(RESEND_API_KEY&&RESEND_FROM&&OWNER_EMAIL){
      await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({from:normalizeFrom(RESEND_FROM),to:[OWNER_EMAIL],subject:'💌 Acta pagada: '+order.names+' (modelo '+order.model+')'+(delivery.ok?' — entregada automática':' — FALHOU entrega automática'),
          text:(delivery.ok?'Certificado(s) generado(s) y enviado(s) automáticamente al cliente.':'La entrega automática falló: '+(delivery.error||'')+' — reintentar desde el admin.')+'\nPareja: '+order.names+'\nCiudad: '+order.city+'\nInicio: '+order.startDate+'\nModelo: '+order.model+'\nPlan: '+order.plan+' $'+order.amount+' MXN\nCorreo cliente: '+order.email+'\nAdmin: '+(APP_BASE_URL||'')+'/admin'})}).catch(()=>{});
    }
    return delivery.ok?Response.json({ok:true}):new Response('Delivery retry later',{status:503});
  }catch(e){console.error('Webhook Acta:',e.message);return new Response('Retry later',{status:503})}
}
