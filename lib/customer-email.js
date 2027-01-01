import {updateOrder} from './store';
import {getBonusLinks} from './bonus-links';

const escapeHTML=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");

export async function sendPreparationEmail(order){
  if(!['paid','delivered'].includes(order.status)||order.customerEmailStatus==='sent')return;
  const {RESEND_API_KEY,RESEND_FROM}=process.env;
  if(!RESEND_API_KEY||!RESEND_FROM){
    await updateOrder(order.id,{customerEmailStatus:'failed',customerEmailError:'Configuración de correo incompleta.'});
    return;
  }
  const gifts=order.plan==='completo'?getBonusLinks():[];
  if(gifts.some(b=>!b.url)){
    await updateOrder(order.id,{customerEmailStatus:'waiting_bonuses',customerEmailError:'Faltan enlaces de bonos.'});
    return;
  }
  const intro='¡Gracias por su compra! Estamos preparando su Acta de Noviazgo personalizada. Nuestro equipo incorporará su foto y sus datos y enviará el certificado final a este correo cuando esté listo.';
  const text=['Hola, '+order.names+'.',intro,...(gifts.length?['Sus bonos digitales:',...gifts.map(b=>b.title+' — '+b.url)]:[]),'Registro del Amor'].join('\n\n');
  const html='<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#39232a"><h1 style="color:#712638">Su acta está en preparación</h1><p>Hola, '+escapeHTML(order.names)+'.</p><p>'+intro+'</p>'+
    (gifts.length?'<h2>Sus bonos digitales</h2><ul>'+gifts.map(b=>'<li><a href="'+escapeHTML(b.url)+'">'+escapeHTML(b.title)+'</a></li>').join('')+'</ul>':'')+
    '<p style="color:#712638">Registro del Amor</p></div>';
  try{
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'acta-preparacion/'+order.id},
      body:JSON.stringify({from:RESEND_FROM,to:[order.email],subject:'Su Acta de Noviazgo está en preparación',text,html})
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.id)throw Error('Resend no aceptó el mensaje.');
    await updateOrder(order.id,{customerEmailStatus:'sent',customerEmailId:data.id,customerEmailSentAt:new Date().toISOString(),customerEmailError:null});
  }catch{
    await updateOrder(order.id,{customerEmailStatus:'failed',customerEmailError:'No se pudo confirmar el envío en Resend.'});
  }
}
