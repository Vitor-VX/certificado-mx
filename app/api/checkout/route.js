import {randomUUID} from 'node:crypto';
import {PLANS,missingEnv,uploadPhoto,saveOrder,updateOrder,getExitOffer} from '../../../lib/store';
import {normalizeAttribution} from '../../../components/attribution';
export const runtime='nodejs';
export const maxDuration=60;

// Regla del dueño: el pago SOLO se genera cuando los datos ya están guardados.
// Orden: 1) foto -> R2  2) pedido -> MongoDB  3) recién ahí SPEI/OXXO en XPag.
export async function POST(request){
  try{
    const form=await request.formData();
    const get=k=>String(form.get(k)||'').trim();
    const plan=get('plan'),method=get('method'),email=get('email').toLowerCase();
    const nameEl=get('nameEl'),nameElla=get('nameElla'),city=get('city'),startDate=get('startDate'),model=get('model');
    const secondModel=get('secondModel');
    const thirdModel=get('thirdModel');
    const offerId=get('offerId');
    let attribution={};
    try{attribution=normalizeAttribution(JSON.parse(get('attribution')||'{}'))}catch{}
    const photo=form.get('photo');
    if(!PLANS[plan]||!['SPEI','OXXO'].includes(method))return Response.json({error:'Elige plan y método de pago.'},{status:400});
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return Response.json({error:'Revisa tu correo: ahí te enviamos tu Acta.'},{status:400});
    if(!nameEl||!nameElla||!city||!startDate||!['1','2','3','4'].includes(model))
      return Response.json({error:'Completa nombres, ciudad, fecha de inicio y modelo.'},{status:400});
    if(plan==='completo'&&(!['1','2','3','4'].includes(secondModel)||secondModel===model||!['1','2','3','4'].includes(thirdModel)||thirdModel===model||thirdModel===secondModel))
      return Response.json({error:'Elige tres modelos diferentes.'},{status:400});
    if(!photo||typeof photo==='string'||!photo.size)return Response.json({error:'Sube la foto de la pareja.'},{status:400});
    let discountPercent=0;
    if(offerId){
      const offer=await getExitOffer(offerId);
      if(!offer||!['10','20','30','40','50'].includes(String(offer.discountPercent))||new Date(offer.expiresAt).getTime()<=Date.now())
        return Response.json({error:'La oferta venció. Vuelve al sitio para obtener una nueva.'},{status:400});
      discountPercent=offer.discountPercent;
    }
    const missing=missingEnv();
    if(missing.length)return Response.json({error:'Falta configurar: '+missing.join(', ')},{status:503});

    const id=randomUUID();
    const originalAmount=PLANS[plan].amount;
    const amount=Math.round(originalAmount*(100-discountPercent))/100;
    // 1) Foto al R2 primero
    const uploaded=await uploadPhoto(id,photo);
    // 2) Pedido completo al MongoDB antes de cobrar
    const order={id,plan,method,email,nameEl:nameEl.slice(0,60),nameElla:nameElla.slice(0,60),
      names:(nameEl+' & '+nameElla).slice(0,120),city:city.slice(0,80),startDate:startDate.slice(0,20),
      model:Number(model),...(plan==='completo'?{secondModel:Number(secondModel),thirdModel:Number(thirdModel)}:{}),photoKey:uploaded.key,photoType:uploaded.contentType,photoSize:uploaded.size,
      attribution,amount,originalAmount,...(discountPercent?{discountPercent,offerId}:{}),currency:'MXN',status:'pending',delivery:'automatic',createdAt:new Date().toISOString()};
    await saveOrder(order);
    // 3) Pago in-page (sin redirección a checkout externo)
    const {XPAG_API_BASE,XPAG_CLIENT_ID,XPAG_CLIENT_SECRET,APP_BASE_URL}=process.env;
    const r=await fetch(XPAG_API_BASE.replace(/\/$/,'')+'/cashin',{method:'POST',
      headers:{'Content-Type':'application/json','X-Client-Id':XPAG_CLIENT_ID,'X-Client-Secret':XPAG_CLIENT_SECRET},
      body:JSON.stringify({currency:'MXN',amount,method,external_id:id,description:'Acta de Noviazgo '+PLANS[plan].label+' modelo '+model,webhook_url:APP_BASE_URL.replace(/\/$/,'')+'/api/webhooks/xpag',payerData:{email}})});
    const payment=await r.json().catch(()=>({}));
    if(!r.ok||!payment.ok){
      await updateOrder(id,{status:'payment_error'});
      return Response.json({error:'Guardamos tus datos, pero no se pudo generar el pago. Inténtalo de nuevo.'},{status:502});
    }
    const d=payment.payee_data||{};
    const result={orderId:id,amount,method,plan,discountPercent,
      clabe:payment.clabe||d.clabe||d.key||null,reference:payment.reference||d.reference||null,
      barcode:d.barcode||null,bank:payment.bank_name||d.bankName||null,beneficiary:payment.beneficiary||d.beneficiary||null};
    await updateOrder(id,{status:'awaiting_payment',payment:{clabe:result.clabe,reference:result.reference,bank:result.bank}});
    return Response.json(result);
  }catch(e){
    console.error('Checkout Acta:',e.message);
    return Response.json({error:e.message||'No se pudo generar el pago.'},{status:502});
  }
}
