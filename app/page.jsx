'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Heart,Flower2,Sparkles,Camera,Mail,Download,ShieldCheck,Clock,Check,Copy,BadgeCheck,CalendarHeart,MapPin,Users,FileHeart,ArrowRight,FileDown} from 'lucide-react';
const HEARTS=[{l:'6%',s:16,d:'11s',dl:'0s'},{l:'18%',s:22,d:'14s',dl:'3s'},{l:'82%',s:18,d:'12s',dl:'1.5s'},{l:'92%',s:26,d:'15s',dl:'5s'},{l:'70%',s:14,d:'10s',dl:'7s'},{l:'34%',s:13,d:'13s',dl:'9s'}];

const MODELS=[1,2,3,4];
const PLANS={esencial:{amount:79,label:'Esencial',items:['1 modelo a elegir','PDF + JPEG en alta calidad','Su foto, nombres, ciudad y fecha','Entrega por correo']},
completo:{amount:99,label:'Completo',items:['2 modelos a elegir','PDF + JPEG en alta calidad','Su foto, nombres, ciudad y fecha','Entrega prioritaria por correo']}};

function useCountdown(){
  const target=useMemo(()=>new Date('2027-02-14T23:59:59-06:00').getTime(),[]);
  const [left,setLeft]=useState(0);
  useEffect(()=>{setLeft(target-Date.now());const t=setInterval(()=>setLeft(target-Date.now()),1000);return()=>clearInterval(t)},[target]);
  const s=Math.max(0,Math.floor(left/1000));
  return {d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};
}
function pixel(event,params={}){if(typeof window!=='undefined'&&window.fbq)window.fbq('track',event,params)}

export default function Page(){
  const c=useCountdown();
  const [model,setModel]=useState(1);
  const [plan,setPlan]=useState('completo');
  const [method,setMethod]=useState('SPEI');
  const [photoName,setPhotoName]=useState('');
  const [photoPreview,setPhotoPreview]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [result,setResult]=useState(null);
  const [copied,setCopied]=useState(false);
  const formRef=useRef(null);

  useEffect(()=>{
    const id=process.env.NEXT_PUBLIC_META_PIXEL_ID;
    if(id&&!window.fbq){
      const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s);
      window.fbq=function(){window.fbq.callMethod?window.fbq.callMethod.apply(window.fbq,arguments):window.fbq.queue.push(arguments)};
      window.fbq.queue=[];window.fbq('init',id);window.fbq('track','PageView');window.fbq('track','ViewContent',{content_name:'Acta de Noviazgo',value:99,currency:'MXN'});
    }
  },[]);

  async function submit(e){
    e.preventDefault();setError('');setBusy(true);
    pixel('InitiateCheckout',{value:PLANS[plan].amount,currency:'MXN',content_name:'Acta '+plan});
    try{
      const fd=new FormData(formRef.current);
      fd.set('model',String(model));fd.set('plan',plan);fd.set('method',method);
      const r=await fetch('/api/checkout',{method:'POST',body:fd});
      const data=await r.json();
      if(!r.ok)throw Error(data.error||'No se pudo generar el pago.');
      setResult(data);
      setTimeout(()=>document.getElementById('pago')?.scrollIntoView({behavior:'smooth'}),50);
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }
  const payCode=result?.clabe||result?.reference||'';
  return <main className="min-h-screen">
    <div className="bg-wine-dark text-cream text-center text-sm sm:text-base py-2.5 px-3 font-semibold">
      Esta oferta termina en {c.d} días
    </div>

    <section className="roses relative px-4 pt-10 pb-8 text-center overflow-hidden">
      <div className="hearts" aria-hidden="true">{HEARTS.map((h,i)=><span key={i} style={{left:h.l,fontSize:h.s,animationDuration:h.d,animationDelay:h.dl}}>♥</span>)}</div>
      <div className="max-w-3xl mx-auto relative">
        <p className="tracking-[.25em] text-xs font-bold text-wine uppercase flex items-center justify-center gap-2"><Heart className="w-4 h-4 fill-rose text-rose"/> Registro Civil del Amor <Heart className="w-4 h-4 fill-rose text-rose"/></p>
        <h1 className="font-serif text-5xl sm:text-6xl font-bold text-wine-dark leading-[1.02] mt-3">Haz oficial tu historia de amor</h1>
        <h2 className="text-lg sm:text-xl text-ink/80 mt-4 max-w-xl mx-auto">Tu <b>Acta de Noviazgo</b> personalizada con su foto, sus nombres, su ciudad y la fecha en que todo empezó. Elige entre <b>4 modelos</b> y recíbela en <b>PDF</b> por correo, lista para imprimir y enmarcar.</h2>
        <div className="flex justify-center items-start mt-9 px-1">
          {MODELS.map((n,i)=>(
            <button key={n} onClick={()=>{setModel(n);document.getElementById('crear')?.scrollIntoView({behavior:'smooth'})}}
              className="floaty w-[27%] shrink-0 -mx-2 sm:-mx-3 first:ml-0 last:mr-0 hover:z-20 relative"
              style={{'--r':`${[-4,-1.5,1.5,4][i]}deg`,animationDelay:`${i*0.9}s`,zIndex:i===1||i===2?10:1}}
              aria-label={`Elegir modelo ${n}`}>
              <img src={`/modelos/ejemplo-${n}.jpg`} alt={`Modelo ${n} de Acta de Noviazgo ya personalizado`} className="w-full rounded-md gold-frame bg-white"/>
            </button>))}
        </div>
        <p className="mt-5 inline-flex items-center gap-2 bg-wine-dark text-cream font-bold px-4 py-2 rounded-full text-sm shadow-lg shadow-wine/30"><FileDown className="w-4 h-4 text-rose-soft"/> La recibes en PDF + JPEG en alta calidad</p>
        <div><a href="#crear" className="btn-love inline-flex items-center gap-2 text-cream font-bold text-lg px-8 py-4 rounded-full mt-5 shadow-xl shadow-wine/30 transition"><FileHeart className="w-5 h-5"/> Quiero mi Acta en PDF</a></div>
        <p className="text-sm text-ink/60 mt-3 flex items-center justify-center gap-4 flex-wrap">
          <span className="inline-flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-wine"/> Pago seguro SPEI u OXXO</span>
          <span className="inline-flex items-center gap-1"><Mail className="w-4 h-4 text-wine"/> PDF por correo</span>
          <span className="inline-flex items-center gap-1"><Clock className="w-4 h-4 text-wine"/> En minutos la pides</span>
        </p>
      </div>
    </section>

    <section className="px-4 py-10 max-w-4xl mx-auto">
      <h3 className="font-serif text-3xl sm:text-4xl font-bold text-center text-wine-dark">Así de fácil se oficializa el amor</h3>
      <div className="flex flex-col sm:flex-row items-stretch justify-center gap-2 sm:gap-1 mt-8">
        {[[Sparkles,'Elige tu modelo','4 diseños de Acta, del clásico vino al verde esmeralda.'],
          [Camera,'Sube su foto','Sus nombres, ciudad y fecha. Nosotros la editamos bonita.'],
          [FileDown,'Recíbela en PDF','PDF + JPEG en alta calidad por correo, lista para imprimir y enmarcar.']].map(([Icon,t,d],i)=>(
          <div key={t} className="contents">
            {i>0&&<div className="flex sm:flex-col items-center justify-center gap-1 py-1 sm:py-0 sm:px-1" aria-hidden="true">
              <Heart className="w-4 h-4 fill-rose text-rose"/>
              <ArrowRight className="w-6 h-6 text-wine rotate-90 sm:rotate-0"/>
            </div>}
            <div className="relative flex-1 bg-white rounded-3xl p-5 pt-7 gold-frame text-center">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-wine text-cream text-xs font-bold w-7 h-7 rounded-full flex items-center justify-center shadow">{i+1}</span>
              <Icon className="w-9 h-9 mx-auto text-wine"/><h4 className="font-serif text-xl font-bold text-wine-dark mt-2">{t}</h4><p className="text-sm text-ink/70 mt-1">{d}</p>
            </div>
          </div>))}
      </div>
      <p className="text-center mt-10 font-serif text-2xl font-bold text-wine-dark">Toca el modelo que te enamore</p>
      <p className="text-center text-sm text-ink/60 mt-1">Así se ve ya personalizado, con foto y nombres de la pareja.</p>
    </section>
    <div className="marquee max-w-6xl mx-auto">
      <div className="marquee-track">
        {[...MODELS,...MODELS].map((n,i)=>(
          <button key={i} onClick={()=>{setModel(n);document.getElementById('crear')?.scrollIntoView({behavior:'smooth'})}}
            className={`w-44 sm:w-56 shrink-0 rounded-xl overflow-hidden gold-frame bg-white text-left ${model===n?'ring-4 ring-rose':''}`}
            aria-label={`Elegir modelo ${n}`}>
            <img src={`/modelos/ejemplo-${n}.jpg`} alt={`Modelo ${n} de Acta de Noviazgo ya personalizado`} className="w-full" draggable="false"/>
            <span className="flex items-center justify-center gap-1.5 py-2.5 text-sm font-bold text-wine"><Heart className="w-4 h-4 fill-rose text-rose"/> Modelo {n}{model===n?' · elegido':''}</span>
          </button>))}
      </div>
    </div>
    <section className="px-4 max-w-4xl mx-auto">
    </section>

    <section className="roses px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <h3 className="font-serif text-3xl sm:text-4xl font-bold text-center text-wine-dark">Elige tu plan</h3>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 mt-7 items-stretch">
          {Object.entries(PLANS).map(([key,p])=>(
            <button key={key} onClick={()=>setPlan(key)} className={`relative text-left bg-white rounded-3xl p-4 sm:p-6 gold-frame transition ${plan===key?'ring-4 ring-rose scale-[1.02]':''}`}>
              {key==='completo'&&<span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-wine text-cream text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">EL FAVORITO</span>}
              <p className="font-serif text-xl sm:text-2xl font-bold text-wine-dark">{p.label}</p>
              <p className="mt-1"><span className="text-3xl sm:text-4xl font-bold text-wine">${p.amount}</span> <span className="text-sm text-ink/60">MXN único</span></p>
              <ul className="mt-3 space-y-1.5 text-[13px] sm:text-sm text-ink/80">
                {p.items.map(i=><li key={i} className="flex gap-1.5"><Check className="w-4 h-4 shrink-0 text-rose mt-0.5"/>{i}</li>)}
              </ul>
            </button>))}
        </div>
        <p className="text-center text-sm text-ink/70 mt-5 flex items-center justify-center gap-2"><BadgeCheck className="w-5 h-5 text-wine"/> Garantía de 7 días: si no te enamora, te devolvemos tu dinero.</p>
      </div>
    </section>

    <section id="crear" className="px-4 py-12 max-w-2xl mx-auto">
      <h3 className="font-serif text-3xl sm:text-4xl font-bold text-center text-wine-dark flex items-center justify-center gap-2"><Flower2 className="w-7 h-7 text-rose"/> Crea tu Acta</h3>
      <p className="text-center text-ink/70 mt-2">Llena los datos de la pareja y genera tu pago aquí mismo, sin salir de la página.</p>

      {!result&&<form ref={formRef} onSubmit={submit} className="checkout-card relative overflow-hidden rounded-[2rem] p-5 sm:p-8 mt-7 space-y-4 shadow-2xl shadow-wine/25">
        <Flower2 className="absolute -top-3 -left-3 w-16 h-16 text-rose/25 rotate-[-20deg]" aria-hidden="true"/>
        <Flower2 className="absolute -top-3 -right-3 w-16 h-16 text-rose/25 rotate-[20deg]" aria-hidden="true"/>
        <div className="relative text-center pb-1">
          <Heart className="w-8 h-8 mx-auto fill-rose text-rose"/>
          <p className="font-serif text-2xl font-bold text-wine-dark mt-1">Su Acta en PDF, a un paso</p>
          <p className="text-sm text-ink/65">Plan {PLANS[plan].label} · <b className="text-wine">${PLANS[plan].amount} MXN</b> · PDF + JPEG por correo</p>
        </div>
        <div className="relative">
          <label className="font-bold text-sm text-wine-dark">Modelo de Acta</label>
          <div className="grid grid-cols-4 gap-2 mt-2">
            {MODELS.map(n=><button type="button" key={n} onClick={()=>setModel(n)} className={`rounded-lg overflow-hidden bg-white transition ${model===n?'ring-4 ring-wine scale-[1.03]':'ring-1 ring-gold/50'}`}>
              <img src={`/modelos/ejemplo-${n}.jpg`} alt={`Modelo ${n}`} className="w-full"/><span className="flex items-center justify-center gap-1 text-xs font-bold py-1 text-wine">{model===n&&<Heart className="w-3 h-3 fill-rose text-rose"/>}{n}</span></button>)}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><Users className="w-4 h-4"/> Nombre de él</span>
            <input name="nameEl" required maxLength={60} placeholder="Ej. Diego" className="mt-1 w-full rounded-xl border border-gold/60 bg-white px-4 py-3"/></label>
          <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><Users className="w-4 h-4"/> Nombre de ella</span>
            <input name="nameElla" required maxLength={60} placeholder="Ej. Ana" className="mt-1 w-full rounded-xl border border-gold/60 bg-white px-4 py-3"/></label>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><MapPin className="w-4 h-4"/> Ciudad donde viven</span>
            <input name="city" required maxLength={80} placeholder="Ej. Guadalajara, Jalisco" className="mt-1 w-full rounded-xl border border-gold/60 bg-white px-4 py-3"/></label>
          <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><CalendarHeart className="w-4 h-4"/> Inicio del noviazgo</span>
            <input name="startDate" type="date" required className="mt-1 w-full rounded-xl border border-gold/60 bg-white px-4 py-3"/></label>
        </div>
        <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><Camera className="w-4 h-4"/> Foto de la pareja</span>
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required
            onChange={e=>{const f=e.target.files?.[0];setPhotoName(f?.name||'');if(f)setPhotoPreview(URL.createObjectURL(f))}}
            className="mt-1 w-full rounded-xl border border-dashed border-rose bg-white/80 px-4 py-3 text-sm"/>
          {photoPreview&&<img src={photoPreview} alt="Su foto" className="mt-3 w-36 h-36 object-cover rounded-2xl gold-frame mx-auto"/>}
          {photoName&&<span className="block text-center text-xs text-ink/60 mt-1">{photoName}</span>}
        </label>
        <label className="block"><span className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><Mail className="w-4 h-4"/> Tu correo (ahí llega tu Acta)</span>
          <input name="email" type="email" required placeholder="tucorreo@ejemplo.com" className="mt-1 w-full rounded-xl border border-gold/60 bg-white px-4 py-3"/></label>
        <div>
          <span className="font-bold text-sm text-wine-dark">Método de pago</span>
          <div className="grid grid-cols-2 gap-3 mt-2">
            {['SPEI','OXXO'].map(m=><button type="button" key={m} onClick={()=>setMethod(m)}
              className={`rounded-2xl py-3.5 font-bold border ${method===m?'bg-wine text-cream border-wine':'bg-white text-wine border-gold/60'}`}>{m==='SPEI'?'SPEI · CLABE':'OXXO · Referencia'}</button>)}
          </div>
        </div>
        {error&&<p className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-sm">{error}</p>}
        <button disabled={busy} className="btn-love relative w-full disabled:opacity-60 text-cream font-bold text-lg py-4 rounded-full shadow-xl shadow-wine/40 inline-flex items-center justify-center gap-2">
          <Heart className="w-5 h-5 fill-cream"/> {busy?'Guardando sus datos…':`Generar pago ${method} · $${PLANS[plan].amount} MXN`}
        </button>
        <p className="relative text-xs text-center text-ink/60 flex items-center justify-center gap-1.5 flex-wrap"><ShieldCheck className="w-4 h-4 text-wine"/> Primero guardamos sus datos y su foto de forma segura; solo entonces se genera tu {method==='SPEI'?'CLABE':'referencia'}. Recibes tu Acta en <b>PDF</b> por correo. Documento simbólico del amor, sin validez civil o legal.</p>
      </form>}

      {result&&<div id="pago" className="checkout-card relative overflow-hidden rounded-[2rem] p-6 sm:p-8 mt-7 text-center shadow-2xl shadow-wine/25">
        <Flower2 className="absolute -top-3 -left-3 w-16 h-16 text-rose/25 rotate-[-20deg]" aria-hidden="true"/>
        <Flower2 className="absolute -top-3 -right-3 w-16 h-16 text-rose/25 rotate-[20deg]" aria-hidden="true"/>
        <Heart className="w-12 h-12 mx-auto text-wine fill-rose"/>
        <h4 className="font-serif text-3xl font-bold text-wine-dark mt-2">¡Su historia ya quedó registrada!</h4>
        <p className="text-ink/75 mt-2">Paga <b>${result.amount} MXN</b> por {result.method} y en cuanto se confirme editamos tu Acta y te la enviamos por correo.</p>
        <div className="bg-wine-dark text-cream rounded-2xl p-5 mt-5">
          <p className="text-xs tracking-widest uppercase text-rose-soft">{result.method==='SPEI'?'CLABE exclusiva':'Referencia OXXO'}</p>
          <p className="font-mono text-xl sm:text-2xl font-bold break-all mt-1">{payCode}</p>
          {result.bank&&<p className="text-sm text-cream/80 mt-2">Banco: {result.bank}{result.beneficiary?' · '+result.beneficiary:''}</p>}
          <button onClick={()=>{navigator.clipboard?.writeText(payCode);setCopied(true)}} className="mt-4 inline-flex items-center gap-2 bg-cream text-wine-dark font-bold px-5 py-2.5 rounded-full">
            <Copy className="w-4 h-4"/> {copied?'¡Copiada!':'Copiar'}</button>
        </div>
        {result.barcode&&<img src={result.barcode.startsWith('data:')?result.barcode:'data:image/png;base64,'+result.barcode} alt="Código de barras OXXO" className="mx-auto mt-5 bg-white p-3 rounded-xl max-w-xs w-full"/>}
        <p className="text-sm text-ink/65 mt-5">Guarda tu comprobante. Tu Acta llega a tu correo tras la confirmación del pago.</p>
      </div>}
    </section>

    <section className="px-4 pb-12 max-w-2xl mx-auto space-y-3">
      <h3 className="font-serif text-3xl font-bold text-center text-wine-dark">Preguntas frecuentes</h3>
      {[['¿Cómo recibo mi Acta?','Por correo, en PDF + JPEG en alta calidad, lista para imprimir y enmarcar o enviar por WhatsApp.'],
        ['¿Qué foto debo subir?','Una foto bonita de la pareja, de frente. La editamos dentro del modelo que elegiste.'],
        ['¿Tiene validez legal?','No: es un documento simbólico del amor, un recuerdo para regalar y guardar. Sin validez civil o legal.'],
        ['¿Cómo pago?','Aquí mismo en la página, por SPEI (CLABE) u OXXO (referencia). Sin redirecciones raras.'],
        ['¿Y si no me gusta?','Tienes 7 días de garantía: si no te enamora, te devolvemos tu dinero.']].map(([q,a])=>(
        <details key={q} className="bg-white gold-frame rounded-2xl px-5 py-4"><summary className="font-bold text-wine-dark cursor-pointer">{q}</summary><p className="text-sm text-ink/75 mt-2">{a}</p></details>))}
    </section>
    <footer className="bg-wine-dark text-cream/85 text-center text-sm py-8 px-4">
      <Flower2 className="w-6 h-6 mx-auto text-rose-soft"/>
      <p className="mt-2 font-serif text-lg text-cream">Acta de Noviazgo</p>
      <p className="mt-1">Documento simbólico del amor, sin validez civil o legal. Hecho con amor.</p>
    </footer>
  </main>;
}
