'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,CalendarDays,Check,Copy,Gift,ImagePlus,Mail,Users} from 'lucide-react';
import {ModelImage,models,plans,pixel} from '../../components/offer';
import {bonuses} from '../../components/bonuses';
import {dateToISO,firstName,formatDate} from '../../components/checkout-fields';
import CityField from '../../components/city-field';
import {captureAttribution,getAttribution} from '../../components/attribution';

const stages=['Diseño','Datos','Pago'];
export default function Checkout({initialPlan,mapsEnabled}){
  const plan=plans[initialPlan];
  const [stage,setStage]=useState(0);
  const [chosen,setChosen]=useState(Array(plan.count).fill(null));
  const [slot,setSlot]=useState(0);
  const [method,setMethod]=useState(null);
  const [names,setNames]=useState({nameEl:'',nameElla:''});
  const [dateText,setDateText]=useState('');
  const [preview,setPreview]=useState('');
  const [photoName,setPhotoName]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const [copied,setCopied]=useState(false);
  const form=useRef(null);
  useEffect(()=>{captureAttribution()},[]);
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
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
    if(stage===0&&chosen.some(v=>v===null)){setError('Elige '+(plan.count===2?'dos diseños diferentes.':'un diseño para continuar.'));return}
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
      fd.set('startDate',dateToISO(dateText));
      fd.set('attribution',JSON.stringify(getAttribution()));
      if(plan.count===2)fd.set('secondModel',String(chosen[1]));
      const response=await fetch('/api/checkout',{method:'POST',body:fd});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'No se pudo generar el pago.');
      setResult(data);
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
              <div className="offer-kicker">PASO 01</div><h2>Elijan sus diseños</h2><p>{plan.count===2?'Seleccionen dos certificados diferentes.':'Seleccionen un certificado de la colección.'}</p>
              {plan.count===2&&<div className="slot-tabs">{chosen.map((id,i)=><button type="button" key={i} onClick={()=>setSlot(i)} className={slot===i?'active':''}>Diseño {i+1} {id&&<Check size={14}/>}</button>)}</div>}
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
                <CityField mapsEnabled={mapsEnabled}/>
                <div className="field"><label htmlFor="startDate"><CalendarDays size={16}/> Fecha de inicio</label><input id="startDate" name="startDate" type="text" inputMode="numeric" placeholder="DD/MM/AAAA" maxLength={10} required value={dateText} onChange={e=>{e.target.setCustomValidity('');setDateText(formatDate(e.target.value))}}/><small>Ej. 10/02/2027</small></div>
              </div>
              <div className="field"><label htmlFor="photo"><ImagePlus size={16}/> Foto de la pareja</label>
                <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>{const f=e.target.files[0];setPhotoName(f?.name||'');setPreview(f?URL.createObjectURL(f):'')}}/>
                <small>JPG, PNG o WebP. Máximo 10 MB.</small>
                {preview&&<div className="photo-preview"><img src={preview} alt="Vista previa"/><span>{photoName}</span></div>}
              </div>
              <div className="field"><label htmlFor="email"><Mail size={16}/> Correo de entrega</label><input id="email" name="email" type="email" required placeholder="tucorreo@ejemplo.com"/></div>
            </section>
            <section className="wizard-panel" hidden={stage!==2}>
              <div className="offer-kicker">PASO 03</div><h2>Elijan cómo pagar</h2><p>Generen la referencia para completar su pedido.</p>
              <fieldset className="payment-options"><legend>Método de pago</legend><div>{['SPEI','OXXO'].map(m=><button type="button" key={m} className={method===m?'active':''} aria-pressed={method===m} onClick={()=>setMethod(m)}>{m==='SPEI'?'SPEI · CLABE':'OXXO · Referencia'}</button>)}</div></fieldset>
              {!method&&<p className="form-note">Selecciona un método antes de generar el pago.</p>}
              <p className="form-note">Recibirán el certificado por correo después de confirmar el pago.</p>
            </section>
            {error&&<p role="alert" className="error-message">{error}</p>}
            <div className="wizard-actions">
              {stage>0&&<button type="button" className="back-button" onClick={()=>{setStage(stage-1);setError('')}}><ArrowLeft size={16}/> Atrás</button>}
              {stage<2?<button type="button" className="primary-button" onClick={nextStage}>Continuar <ArrowRight size={18}/></button>:
              <button className="primary-button" disabled={busy||!method}>{busy?'Generando pago…':'Generar pago'} <ArrowRight size={18}/></button>}
            </div>
          </form>
        </div>
        <aside className="wizard-summary"><div className="offer-kicker">SU PEDIDO</div><h3>Plan {plan.label}</h3>
          <div className="summary-models">{chosen.map((id,i)=><div key={i}>{id?<ModelImage id={id}/>:<span className="empty-model">?</span>}<span>{id?models[id-1].name:'Diseño '+(i+1)}</span></div>)}</div>
          <div className="summary-total"><span>Total</span><strong>{'$'}{plan.amount} MXN</strong></div>
          <p>PDF + JPEG por correo</p>
          {plan.count===2&&<div className="summary-bonuses"><strong><Gift size={16}/> {bonuses.length} bonos incluidos</strong></div>}
          <Link href="/#planes" className="text-button">Cambiar plan <ArrowRight size={15}/></Link>
        </aside>
      </div>:<div className="wizard-card result-card">
        <span className="step-icon"><Check size={24}/></span><h2>Pedido registrado</h2><p>Paguen <b>{'$'}{result.amount} MXN</b> por {result.method} para continuar.</p>
        <div className="payment-code"><small>{result.method==='SPEI'?'CLABE':'Referencia OXXO'}</small><strong>{code}</strong>
          {result.bank&&<span>Banco: {result.bank}{result.beneficiary?' · '+result.beneficiary:''}</span>}
          <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true)}catch{setCopied(false)}}}><Copy size={16}/> {copied?'Copiado':'Copiar'}</button>
        </div>
        {result.barcode&&<img className="barcode" src={result.barcode.startsWith('data:')?result.barcode:'data:image/png;base64,'+result.barcode} alt="Código de barras OXXO"/>}
        <p className="form-note">Guarden su comprobante. El acta llegará por correo tras confirmar el pago.</p>
      </div>}
    </div>
  </main>
}
