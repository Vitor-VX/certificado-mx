'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CalendarDays,Check,Copy,Eye,Gift,ImagePlus,LoaderCircle,LockKeyhole,Mail,Users} from 'lucide-react';
import {ModelImage,models,plans,pixel} from '../../components/offer';
import {bonuses} from '../../components/bonuses';
import {dateToISO,firstName,formatDate} from '../../components/checkout-fields';
import CityField from '../../components/city-field';
import {captureAttribution,getAttribution} from '../../components/attribution';
import SupportForm from '../../components/support-form';
import {trackFunnelEvent,useFunnelTracking} from '../../components/funnel-tracking';

const stages=['Diseño','Datos','Pago'];
function CertificatePreview({ready,loading,error,items,count}){
  return <div className="certificate-preview" aria-live="polite">
    <div className="certificate-preview-head">
      <span><Eye size={18}/></span>
      <div><strong>Vista previa de su certificado</strong><small>La marca de agua desaparece en el archivo final.</small></div>
    </div>
    {items.length>0?<div className={'certificate-preview-grid'+(count>1?' multi':'')}>
      {items.map(item=><figure key={item.model}>
        <img src={item.url} alt={'Vista previa '+models[item.model-1].name}/>
        <figcaption>{models[item.model-1].name}</figcaption>
      </figure>)}
    </div>:<div className="certificate-preview-empty">
      {loading?<><LoaderCircle className="preview-spinner" size={26}/><strong>Creando su vista previa…</strong><span>Estamos colocando sus nombres, ciudad, fecha y foto.</span></>:
      ready?<><LoaderCircle className="preview-spinner" size={26}/><strong>Preparando su vista previa…</strong></>:
      <><Eye size={26}/><strong>Su certificado aparecerá aquí</strong><span>Completen los nombres, la ciudad, la fecha y suban la foto de la pareja.</span></>}
    </div>}
    {loading&&items.length>0&&<p className="certificate-preview-updating"><LoaderCircle className="preview-spinner" size={15}/> Actualizando vista previa…</p>}
    {error&&<p className="certificate-preview-error">{error}</p>}
    <p className="certificate-preview-note">Después de confirmar el pago, recibirán por correo el PDF + JPEG sin marca de agua, listo para imprimir.</p>
  </div>;
}
export default function Checkout({initialPlan,initialOfferId='',mapsEnabled}){
  const plan=plans[initialPlan];
  const [stage,setStage]=useState(0);
  const [chosen,setChosen]=useState(Array(plan.count).fill(null));
  const [slot,setSlot]=useState(0);
  const [method,setMethod]=useState(null);
  const [names,setNames]=useState({nameEl:'',nameElla:''});
  const [dateText,setDateText]=useState('');
  const [email,setEmail]=useState('');
  const [preview,setPreview]=useState('');
  const [photoName,setPhotoName]=useState('');
  const [photoFile,setPhotoFile]=useState(null);
  const [city,setCity]=useState('');
  const [certificatePreviews,setCertificatePreviews]=useState([]);
  const [previewLoading,setPreviewLoading]=useState(false);
  const [previewError,setPreviewError]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const [copied,setCopied]=useState(false);
  const [offerInfo,setOfferInfo]=useState(null);
  const form=useRef(null);
  useFunnelTracking({page:'checkout',step:stage});
  useEffect(()=>{captureAttribution()},[]);
  useEffect(()=>{
    if(!initialOfferId)return;
    let active=true;
    fetch('/api/exit-offer?id='+encodeURIComponent(initialOfferId),{cache:'no-store'}).then(async response=>{
      const info=await response.json();if(!response.ok)throw Error(info.error||'A oferta venceu.');
      if(active)setOfferInfo(info);
    }).catch(()=>{if(active)setOfferInfo({expired:true})});
    return()=>{active=false};
  },[initialOfferId]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
  useEffect(()=>()=>{certificatePreviews.forEach(item=>URL.revokeObjectURL(item.url))},[certificatePreviews]);
  const previewReady=chosen.every(Boolean)&&names.nameEl&&names.nameElla&&city.trim()&&dateToISO(dateText)&&photoFile;
  useEffect(()=>{
    if(stage!==1||!previewReady){
      setCertificatePreviews([]);setPreviewLoading(false);setPreviewError('');
      return;
    }
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      setPreviewLoading(true);setPreviewError('');
      try{
        const items=await Promise.all(chosen.map(async model=>{
          const fd=new FormData();
          fd.set('model',String(model));
          fd.set('nameEl',names.nameEl);
          fd.set('nameElla',names.nameElla);
          fd.set('city',city.trim());
          fd.set('startDate',dateToISO(dateText));
          fd.set('photo',photoFile);
          const response=await fetch('/api/preview',{method:'POST',body:fd,signal:controller.signal});
          if(!response.ok)throw Error('preview');
          const blob=await response.blob();
          return{model,url:URL.createObjectURL(blob)};
        }));
        if(!controller.signal.aborted)setCertificatePreviews(items);
        else items.forEach(item=>URL.revokeObjectURL(item.url));
      }catch(error){
        if(error.name!=='AbortError'&&!controller.signal.aborted){
          setCertificatePreviews([]);
          setPreviewError('No pudimos generar la vista previa ahora. Revisen la foto e inténtenlo de nuevo.');
        }
      }finally{
        if(!controller.signal.aborted)setPreviewLoading(false);
      }
    },700);
    return()=>{clearTimeout(timer);controller.abort()};
  },[stage,previewReady,chosen,names,city,dateText,photoFile]);
  function selectModel(id){
    const existing=chosen.indexOf(id);
    if(existing>=0){setSlot(existing);return}
    const next=[...chosen];next[slot]=id;setChosen(next);
    const empty=next.findIndex(v=>v===null);
    if(empty>=0)setSlot(empty);
    setError('');
  }
  function nextStage(){
    setError('');
    if(stage===0&&chosen.some(v=>v===null)){setError('Elige '+plan.count+' diseño'+(plan.count===1?'':'s')+' diferente'+(plan.count===1?'':'s')+' para continuar.');return}
    if(stage===1){
      const dateField=form.current.elements.startDate;
      dateField.setCustomValidity(dateToISO(dateText)?'':'Escribe una fecha válida en formato DD/MM/AAAA.');
      const fields=form.current.querySelectorAll('[data-details] input');
      for(const field of fields){if(!field.reportValidity())return}
      const photo=form.current.elements.photo.files[0];
      if(photo&&photo.size>10*1024*1024){setError('La foto debe pesar máximo 10 MB.');return}
    }
    if(stage===1)setMethod(null);
    setStage(s=>s+1);
    document.getElementById('checkout-start')?.scrollIntoView({behavior:'smooth'});
  }
  async function submit(e){
    e.preventDefault();
    if(stage!==2||!method||busy)return;
    setError('');setBusy(true);
    pixel('InitiateCheckout',{value:plan.amount,currency:'MXN',content_name:'Acta '+initialPlan});
    try{
      const fd=new FormData(form.current);
      fd.set('plan',initialPlan);fd.set('model',String(chosen[0]));fd.set('method',method);
      if(initialOfferId)fd.set('offerId',initialOfferId);
      fd.set('startDate',dateToISO(dateText));
      fd.set('attribution',JSON.stringify(getAttribution()));
      if(plan.count>1)fd.set('secondModel',String(chosen[1]));
      if(plan.count>2)fd.set('thirdModel',String(chosen[2]));
      const response=await fetch('/api/checkout',{method:'POST',body:fd});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'No se pudo generar el pago.');
      setResult(data);
      trackFunnelEvent('payment_generated',{page:'checkout',plan:initialPlan});
      document.getElementById('checkout-start')?.scrollIntoView({behavior:'smooth'});
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }
  const code=result?.clabe||result?.reference||'';
  return <main className="wizard-page">
    <header className="site-header checkout-header"><div className="header-inner"><Link className="header-cta" href="/#planes"><ArrowLeft size={16}/> Volver a planes</Link></div></header>
    <div className="wizard-shell" id="checkout-start">
      <div className="wizard-intro"><div className="offer-kicker">PERSONALIZACIÓN</div><h1>Creen su acta</h1><p>Plan {plan.label} · {plan.count} {plan.count===1?'certificado':'certificados'}</p></div>
      {!result?<div className="wizard-layout">
        <div className="wizard-main">
          <div className="wizard-progress" aria-label="Progreso del pedido">{stages.map((name,i)=><button key={name} type="button" disabled={i>stage} onClick={()=>{setStage(i);setError('')}} className={i===stage?'current':i<stage?'done':''} aria-current={i===stage?'step':undefined}>
            <span>{i<stage?<Check size={16}/>:i+1}</span>{name}
          </button>)}</div>
          <form ref={form} onSubmit={submit} className="wizard-card">
            <section className="wizard-panel" hidden={stage!==0}>
              <div className="offer-kicker">PASO 01</div><h2>Elijan sus diseños</h2><p>{plan.count===1?'Seleccionen un certificado de la colección.':`Seleccionen ${plan.count} certificados diferentes de la colección.`}</p>
              {plan.count>1&&<div className="slot-tabs">{chosen.map((id,i)=><button type="button" key={i} onClick={()=>setSlot(i)} className={slot===i?'active':''}>Diseño {i+1} {id&&<Check size={14}/>}</button>)}</div>}
              <div className="wizard-models">{models.map(m=><button type="button" key={m.id} className={chosen.includes(m.id)?'picked':''} onClick={()=>selectModel(m.id)} aria-pressed={chosen.includes(m.id)}>
                <ModelImage id={m.id}/><strong>{m.name}</strong>{chosen.includes(m.id)&&<span className="picked-check"><Check size={14}/></span>}
              </button>)}</div>
            </section>
            <section className="wizard-panel" data-details hidden={stage!==1}>
              <div className="offer-kicker">PASO 02</div><h2>Su historia</h2><p>Estos datos aparecerán en el certificado.</p>
              <div className="field-row">
                {[['nameEl','Primer nombre de él','Ej. Diego'],['nameElla','Primer nombre de ella','Ej. Ana']].map(([key,label,placeholder])=><div className="field" key={key}>
                  <label htmlFor={key}><Users size={16}/> {label}</label><input id={key} name={key} required maxLength={60} placeholder={placeholder} value={names[key]} onChange={e=>setNames(n=>({...n,[key]:firstName(e.target.value)}))}/>
                  <small>Solo un nombre, sin espacios.</small>
                </div>)}
              </div>
              <div className="field-row">
                <CityField mapsEnabled={mapsEnabled} onCityChange={setCity}/>
                <div className="field"><label htmlFor="startDate"><CalendarDays size={16}/> Fecha de inicio</label><input id="startDate" name="startDate" type="text" inputMode="numeric" placeholder="DD/MM/AAAA" maxLength={10} required value={dateText} onChange={e=>{e.target.setCustomValidity('');setDateText(formatDate(e.target.value))}}/><small>Ej. 10/02/2027</small></div>
              </div>
              <div className="field"><label htmlFor="photo"><ImagePlus size={16}/> Foto de la pareja</label>
                <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>{const f=e.target.files[0];setPhotoFile(f||null);setPhotoName(f?.name||'');setPreview(f?URL.createObjectURL(f):'')}}/>
                <small>JPG, PNG o WebP. Máximo 10 MB.</small>
                {preview&&<div className="photo-preview"><img src={preview} alt="Vista previa"/><span>{photoName}</span></div>}
              </div>
              <div className="field"><label htmlFor="email"><Mail size={16}/> Correo de entrega</label><input id="email" name="email" type="email" required placeholder="tucorreo@ejemplo.com" value={email} onChange={e=>setEmail(e.target.value)}/></div>
              <CertificatePreview ready={previewReady} loading={previewLoading} error={previewError} items={certificatePreviews} count={plan.count}/>
            </section>
            <section className="wizard-panel" hidden={stage!==2}>
              <div className="offer-kicker">PASO 03</div><h2>Elijan cómo pagar</h2><p>Generen la referencia para completar su pedido.</p>
              <fieldset className="payment-options"><legend>Método de pago</legend><div>{['SPEI','OXXO'].map(m=><button type="button" key={m} className={method===m?'active':''} aria-pressed={method===m} onClick={()=>{setMethod(m);trackFunnelEvent('payment_method',{page:'checkout',method:m})}}>{m==='SPEI'?'SPEI · CLABE':'OXXO · Referencia'}</button>)}</div></fieldset>
              {!method&&<p className="form-note">Selecciona un método antes de generar el pago.</p>}
              <p className="form-note">Recibirán el certificado por correo después de confirmar el pago.</p>
            </section>
            {error&&<p role="alert" className="error-message">{error}</p>}
            {stage===1&&<p className="data-privacy-note"><LockKeyhole size={17}/> Cuidamos la privacidad de sus datos. Se utilizan para personalizar y gestionar su pedido.</p>}
            <div className="wizard-actions">
              {stage>0&&<button type="button" className="back-button" onClick={()=>{setStage(stage-1);setError('')}}><ArrowLeft size={16}/> Atrás</button>}
              {stage<2?<button type="button" className="primary-button" onClick={nextStage}>Continuar <ArrowRight size={18}/></button>:
              <button className="primary-button" disabled={busy||!method}>{busy?'Generando pago…':'Generar pago'} <ArrowRight size={18}/></button>}
            </div>
          </form>
        </div>
        <aside className="wizard-summary"><div className="offer-kicker">SU PEDIDO</div><h3>Plan {plan.label}</h3>
          <div className="summary-models">{chosen.map((id,i)=><div key={i}>{id?<ModelImage id={id}/>:<span className="empty-model">?</span>}<span>{id?models[id-1].name:'Diseño '+(i+1)}</span></div>)}</div>
          <div className="summary-total"><span>{offerInfo?.discountPercent?`Descuento especial · ${offerInfo.discountPercent}%`:offerInfo?.expired?'Oferta vencida':'Total'}</span><strong>{'$'}{offerInfo?.discountPercent?Math.round(plan.amount*(100-offerInfo.discountPercent))/100:plan.amount} MXN</strong></div>
          <p>PDF + JPEG por correo</p>
          <div className="summary-bonuses"><strong><Gift size={16}/> {plan.count>1?bonuses.length:bonuses.filter(b=>b.basic).length} bonos incluidos</strong></div>
          <Link href="/#planes" className="text-button">Cambiar plan <ArrowRight size={15}/></Link>
        </aside>
      </div>:<div className="wizard-card result-card">
        <span className="step-icon"><Check size={24}/></span><h2>Pedido registrado</h2><p>Paguen <b>{'$'}{result.amount} MXN</b> por {result.method} para continuar.</p>
        <div className="payment-code"><small>{result.method==='SPEI'?'CLABE':'Referencia OXXO'}</small><strong>{code}</strong>
          {result.bank&&<span>Banco: {result.bank}{result.beneficiary?' · '+result.beneficiary:''}</span>}
          <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true)}catch{setCopied(false)}}}><Copy size={16}/> {copied?'Copiado':'Copiar'}</button>
        </div>
        {result.barcode&&<img className="barcode" src={result.barcode.startsWith('data:')?result.barcode:'data:image/png;base64,'+result.barcode} alt="Código de barras OXXO"/>}
        {result.discountPercent>0&&<p className="form-note">Descuento especial del {result.discountPercent}% aplicado.</p>}
        <p className="form-note">Guarden su comprobante. El acta llegará por correo tras confirmar el pago.</p>
      </div>}
    </div>
    <section className="minimal-section support-section checkout-support" id="soporte" data-funnel-section="soporte"><div className="minimal-wrap support-layout">
      <div><div className="offer-kicker"><Mail size={16}/> SOPORTE</div><h2>¿Necesitan ayuda?</h2>
        <p>Escriban con el correo de compra y cuéntennos qué necesitan. Nuestro equipo podrá localizar el pedido.</p>
      </div>
      <SupportForm defaultName={[names.nameEl,names.nameElla].filter(Boolean).join(' ')} defaultEmail={email} orderId={result?.orderId||''}/>
    </div></section>
  </main>
}
