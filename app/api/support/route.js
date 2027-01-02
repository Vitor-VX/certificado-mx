import {randomUUID} from 'node:crypto';
import {createSupportRequest} from '../../../lib/store';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const clean=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
const escapeHTML=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");

export async function POST(request){
  try{
    const body=await request.json();
    if(clean(body.website,200))return Response.json({ok:true});
    const name=clean(body.name,100);
    const email=clean(body.email,254).toLowerCase();
    const reason=clean(body.reason,2000);
    const orderId=clean(body.orderId,80);
    if(name.length<2)return Response.json({error:'Escribe tu nombre.'},{status:400});
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return Response.json({error:'Revisa el correo de compra.'},{status:400});
    if(reason.length<8)return Response.json({error:'Cuéntanos un poco más para ayudarte.'},{status:400});
    const record={id:randomUUID(),name,email,reason,orderId:orderId||null,status:'new',createdAt:new Date().toISOString(),notificationStatus:'pending'};
    await createSupportRequest(record);
    const {RESEND_API_KEY,RESEND_FROM,OWNER_EMAIL}=process.env;
    if(RESEND_API_KEY&&RESEND_FROM&&OWNER_EMAIL){
      try{
        const response=await fetch('https://api.resend.com/emails',{method:'POST',
          headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'support-request/'+record.id},
          body:JSON.stringify({from:RESEND_FROM,to:[OWNER_EMAIL],reply_to:email,subject:'Solicitud de soporte — '+name,
            text:'Nueva solicitud de soporte\nNombre: '+name+'\nCorreo de compra: '+email+'\nPedido: '+(orderId||'No indicado')+'\n\nMotivo:\n'+reason,
            html:'<h2>Nueva solicitud de soporte</h2><p><b>Nombre:</b> '+escapeHTML(name)+'</p><p><b>Correo de compra:</b> '+escapeHTML(email)+'</p><p><b>Pedido:</b> '+escapeHTML(orderId||'No indicado')+'</p><p><b>Motivo:</b></p><p>'+escapeHTML(reason).replaceAll('\n','<br>')+'</p>'})});
        if(response.ok)record.notificationStatus='sent';
        else record.notificationStatus='failed';
      }catch{record.notificationStatus='failed'}
    }else record.notificationStatus='not_configured';
    if(record.notificationStatus!=='pending'){
      const {supportCol}=await import('../../../lib/store');
      await (await supportCol()).updateOne({id:record.id},{$set:{notificationStatus:record.notificationStatus}});
    }
    return Response.json({ok:true});
  }catch{
    return Response.json({error:'Ahora no pudimos guardar la solicitud. Inténtalo de nuevo.'},{status:503});
  }
}
