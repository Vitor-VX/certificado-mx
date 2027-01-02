import {updateOrder,downloadPhoto,ordersCol} from './store';
import {getBonusLinks} from './bonus-links';
import {generateCertificate} from './certificate';
import {generateCredential} from './credential';

const escapeHTML=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");

// Aceita RESEND_FROM com ou sem <>: "Nombre correo@dom" vira
// "Nombre <correo@dom>" (foi o erro 422 que derrubou o primeiro e-mail).
export function normalizeFrom(value){
  const from=String(value||'').trim().replace(/^"|"$/g,'');
  if(/<[^@\s]+@[^@\s]+>/.test(from))return from;
  const match=from.match(/^(.*?)\s*([^\s<>]+@[^\s<>]+)$/);
  if(!match)return from;
  const name=match[1].trim();
  return name?`${name} <${match[2]}>`:match[2];
}

function fileSlug(value){
  return String(value||'pareja').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'')||'pareja';
}

// Entrega automática: pagamento confirmado -> gera o(s) certificado(s) com a
// lógica calibrada e envia direto por e-mail (sem aviso de preparação).
// Básico: 1 certificado + Kit de acabado e Credencial personalizada (anexo).
// Completo: 2 certificados + 5 bônus (credencial personalizada em anexo,
// demais bônus por link).
export async function deliverOrder(order){
  if(!['paid','delivered'].includes(order.status))return{ok:false,reason:'not_paid'};
  if(order.customerEmailStatus==='sent')return{ok:true,already:true};

  // Trava atômica contra webhook duplicado gerando/enviando duas vezes.
  const col=await ordersCol();
  const stale=new Date(Date.now()-10*60*1000).toISOString();
  const claimed=await col.findOneAndUpdate(
    {id:order.id,customerEmailStatus:{$ne:'sent'},
     $or:[{deliveryLockAt:{$exists:false}},{deliveryLockAt:null},{deliveryLockAt:{$lt:stale}}]},
    {$set:{deliveryLockAt:new Date().toISOString()}},
    {returnDocument:'after',projection:{_id:0}});
  const current=claimed?.value||claimed;
  if(!current)return{ok:true,already:true};
  order={...order,...current};

  try{
    const{RESEND_API_KEY,RESEND_FROM}=process.env;
    if(!RESEND_API_KEY||!RESEND_FROM)throw Error('Configuración de correo incompleta (RESEND_API_KEY/RESEND_FROM).');

    const models=(order.plan==='completo'?[order.model,order.secondModel,order.thirdModel]:[order.model]).filter(Boolean);
    if(models.some(m=>![1,2,3,4].includes(Number(m))))
      throw Error('Modelo de certificado inválido en el pedido.');
    // A credencial vai personalizada em anexo (foto/nomes/data do casal),
    // não como link da arte em branco.
    const gifts=getBonusLinks(order.plan).filter(b=>!b.title.startsWith('Credencial'));
    if(gifts.some(b=>!b.url))throw Error('Faltan enlaces de bonos.');

    const photoBuffer=await downloadPhoto(order.photoKey);
    const certificates=[];
    for(const model of models){
      certificates.push(await generateCertificate({
        model,nameEl:order.nameEl,nameElla:order.nameElla,
        city:order.city,startDate:order.startDate,photoBuffer}));
    }

    const credential=await generateCredential({
      nameEl:order.nameEl,nameElla:order.nameElla,
      startDate:order.startDate,photoBuffer});

    const plural=certificates.length>1;
    const intro=plural
      ?`¡Gracias por su compra! Sus ${certificates.length} Actas de Noviazgo personalizadas ya están listas y van adjuntas en PDF, listas para imprimir.`
      :'¡Gracias por su compra! Su Acta de Noviazgo personalizada ya está lista y va adjunta en PDF, lista para imprimir.';
    const printTip='Consejo de impresión: papel couché u opalina, escala 100% sin recorte. También se ve hermosa en un marco.';
    const text=['Hola, '+order.names+'.',intro,
      ...certificates.map(c=>'Adjunto: Acta de Noviazgo — '+c.modelName+' (PDF)'),
      'Adjunto: Credencial de pareja / ID de enamorados personalizada (PDF frente y reverso, lista para imprimir y llevar en la cartera o funda del celular)',
      ...(gifts.length?['Sus bonos digitales:',...gifts.map(b=>b.title+' — '+b.url)]:[]),
      printTip,'Con amor, Registro del Amor'].join('\n\n');
    const html='<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#39232a">'
      +'<h1 style="color:#712638">¡Su Acta de Noviazgo está lista!</h1>'
      +'<p>Hola, '+escapeHTML(order.names)+'.</p><p>'+intro+'</p>'
      +'<ul>'+certificates.map(c=>'<li>Acta de Noviazgo — '+escapeHTML(c.modelName)+' (PDF adjunto)</li>').join('')
      +'<li>Credencial de pareja / ID de enamorados personalizada (PDF frente y reverso adjunto, lista para imprimir)</li></ul>'
      +(gifts.length?'<h2>Sus bonos digitales</h2><ul>'+gifts.map(b=>'<li><a href="'+escapeHTML(b.url)+'">'+escapeHTML(b.title)+'</a></li>').join('')+'</ul>':'')
      +'<p>'+printTip+'</p><p style="color:#712638">Con amor, Registro del Amor</p></div>';

    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json',
        'Idempotency-Key':'acta-entrega/'+order.id},
      body:JSON.stringify({
        from:normalizeFrom(RESEND_FROM),to:[order.email],
        subject:plural?'¡Sus Actas de Noviazgo están listas, '+order.names+'!':'¡Su Acta de Noviazgo está lista, '+order.names+'!',
        text,html,
        attachments:[...certificates.map(c=>({
          filename:'Acta-de-Noviazgo-'+fileSlug(order.names)+'-'+fileSlug(c.modelName)+'.pdf',
          content:c.pdf.toString('base64')})),
          {filename:'Credencial-de-Pareja-'+fileSlug(order.names)+'.pdf',
           content:credential.pdf.toString('base64')}]
      })
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.id)
      throw Error('Resend HTTP '+response.status+': '+(data.message||data.name||'sin detalle'));
    const now=new Date().toISOString();
    await updateOrder(order.id,{
      status:'delivered',delivery:'automatic',deliveredAt:now,deliveryLockAt:null,
      certificateModels:models.map(Number),
      customerEmailStatus:'sent',customerEmailId:data.id,customerEmailSentAt:now,customerEmailError:null});
    return{ok:true,emailId:data.id,certificates:certificates.length,bonuses:gifts.length+1};
  }catch(error){
    await updateOrder(order.id,{
      deliveryLockAt:null,customerEmailStatus:'failed',
      customerEmailError:String(error.message||error).slice(0,500)}).catch(()=>{});
    return{ok:false,error:String(error.message||error)};
  }
}
