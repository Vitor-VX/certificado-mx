'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Check,ChevronDown,FileDown,Gift,Heart,LifeBuoy,Mail,ShieldCheck,Users} from 'lucide-react';
import {ModelImage,SessionBanner,models,plans,usePixel,useSessionClock} from '../components/offer';
import {buyerScreenshots} from '../components/buyer-screenshots';
import {bonuses} from '../components/bonuses';
import BonusCarousel from '../components/bonus-carousel';
import {captureAttribution} from '../components/attribution';
import SupportForm from '../components/support-form';
import {useFunnelTracking} from '../components/funnel-tracking';
import ExitOffer from '../components/exit-offer';

const proofPoints=Array.from({length:48},(_,i)=>{
  const angle=(Math.PI*2*i)/48-Math.PI/2;
  const radius=i%2===0?48:44;
  return `${60+Math.cos(angle)*radius},${60+Math.sin(angle)*radius}`;
}).join(' ');
const heartParticles=[
  {left:'13%',size:13,duration:17,delay:'-4s'},{left:'51%',size:11,duration:21,delay:'-13s'},
  {left:'87%',size:15,duration:19,delay:'-8s'}
];
function FloatingHearts(){
  return <div className="section-hearts" aria-hidden="true">{heartParticles.map((heart,i)=><Heart key={i} className="floating-heart" style={{left:heart.left,width:heart.size,height:heart.size,animationDuration:heart.duration+'s',animationDelay:heart.delay}}/>)}</div>;
}

export default function Home(){
  const clock=useSessionClock();
  const [active,setActive]=useState(0);
  usePixel();
  useFunnelTracking({page:'home'});
  useEffect(()=>{captureAttribution()},[]);
  const change=dir=>setActive(i=>(i+dir+models.length)%models.length);
  return <main className="minimal-page">
    <SessionBanner {...clock}/>
    <section className="minimal-hero" id="inicio" data-funnel-section="hero"><FloatingHearts/>
      <div className="minimal-hero-inner">
        <div className="minimal-head">
          <p className="minimal-brand-line">Registro del Amor</p>
          <h1>Acta de Noviazgo personalizada</h1>
          <h2>Un recuerdo especial de su historia de amor.</h2>
          <p className="hero-bonus-note"><Gift size={16}/><span>Todos los planes incluyen <strong>bonos exclusivos</strong></span></p>
        </div>
        <div className="minimal-gallery">
          <div className="certificate-stack" aria-label="Galería de certificados">
            {[0,1,2,3].map(offset=>{
              const index=(active+offset)%4;
              return <button key={models[index].id} type="button" className={'stack-sheet sheet-'+offset} onClick={()=>setActive(index)} aria-label={'Ver '+models[index].name} aria-pressed={offset===0}><ModelImage id={models[index].id}/></button>
            })}
          </div>
          <div className="stack-controls">
            <button type="button" onClick={()=>change(-1)} aria-label="Modelo anterior"><ArrowLeft size={16}/></button>
            <span><b>{models[active].name}</b><small>{active+1} de 4</small></span>
            <button type="button" onClick={()=>change(1)} aria-label="Modelo siguiente"><ArrowRight size={16}/></button>
          </div>
        </div>
        <div className="minimal-intro">
          <p>Elijan un diseño, añadan su foto, nombres y fecha. Reciban su acta simbólica en formato digital, lista para imprimir.</p>
          <a className="primary-button hero-buy" href="#recibes">Descubre lo que recibes <ArrowRight size={18}/></a>
          <p className="delivery-note"><Mail size={16}/> Entrega automática por correo electrónico</p>
        </div>
      </div>
    </section>

    <section className="minimal-section" id="recibes" data-funnel-section="recibes"><FloatingHearts/><div className="minimal-wrap">
      <h2>¿Qué reciben?</h2>
      <div className="minimal-items">
        {[[FileDown,'PDF y JPEG','Archivos digitales listos para imprimir.'],[Heart,'Acta personalizada','Con su foto, nombres, ciudad y fecha.'],[Mail,'Entrega por correo','Después de confirmar el pago.']].map(([Icon,title,desc])=><article key={title}><Icon size={22}/><h3>{title}</h3><p>{desc}</p></article>)}
      </div>
    </div></section>

    <section className="minimal-section tint" id="bonos" data-funnel-section="bonos"><FloatingHearts/><div className="minimal-wrap">
      <h2>Todos los planes incluyen bonos</h2><p className="minimal-subtitle">El plan Básico incluye 2 bonos y el Completo incluye los 5.</p>
      <BonusCarousel/>
    </div></section>

    <section className="minimal-section" id="pruebas" data-funnel-section="pruebas"><FloatingHearts/><div className="minimal-wrap">
      <div className="review-heading-row"><h2>Opiniones de compradores</h2>
      <div className="review-proof-badge" role="img" aria-label="Más de 53 certificados enviados">
        <svg viewBox="0 0 120 120" aria-hidden="true"><polygon points={proofPoints}/></svg>
        <span><strong>Más de 53</strong><small>certificados</small><small>enviados</small></span>
      </div></div>
      {buyerScreenshots.length?<div className="review-grid">{buyerScreenshots.map(review=><figure key={review.src}><a href={review.src} target="_blank" rel="noopener noreferrer" aria-label={'Ampliar: '+review.alt}><img src={review.src} alt={review.alt}/></a></figure>)}</div>:
        <p className="minimal-subtitle">Aún no hay opiniones publicadas.</p>}
    </div></section>

    <section className="minimal-section tint" id="planes" data-funnel-section="planes"><FloatingHearts/><div className="minimal-wrap">
      <h2>Todo lo que se llevan, por un precio especial</h2><p className="minimal-subtitle">Descubran qué plan va mejor con su historia. El precio les espera justo aquí abajo.</p>
      <div className="offer-plans">{Object.entries(plans).map(([key,p])=><article className={'offer-plan '+(key==='completo'?'featured':'')} key={key}>
        {key==='completo'&&<div className="plan-highlight"><Gift size={14}/> 3 certificados + todos los bonos</div>}
        <h3>{p.label}</h3><div className="offer-price"><del>{p.reference} MXN</del><span>{'$'}{p.amount} <small>MXN</small></span></div>
        {key==='completo'&&<p className="plan-saving">Por $61 MXN más que el Básico, llévate tres certificados. Ahorras $97 MXN frente a tres planes Básicos.</p>}
        <ul><li><Check size={16}/> {p.count} {p.count===1?'certificado':'certificados'} a elegir</li><li><Check size={16}/> Foto y datos personalizados</li><li><Check size={16}/> PDF + JPEG por correo</li><li><Check size={16}/> {key==='completo'?'Soporte prioritario':'Soporte comercial'}</li>
        </ul>
        <div className="plan-gifts">
          <span className="bonus-exclusion-label">{key==='esencial'?'Bonos de este plan':'Todos los bonos incluidos'}</span>
          {bonuses.map(b=>{const included=key==='completo'||b.basic;return <p className={'plan-gift '+(included?'included':'excluded')} key={b.file}><Gift size={17}/><span>Bono · {b.title==='Tú y yo'?'Fondo romántico «Tú y yo»':b.title}</span></p>})}
        </div>
        <Link className="primary-button" href={'/crear?plan='+key}>Elegir {p.label} <ArrowRight size={17}/></Link>
      </article>)}</div>
    </div></section>

    <section className="minimal-section" id="garantia" data-funnel-section="garantia"><FloatingHearts/><div className="minimal-wrap minimal-inline">
      <div className="minimal-section-icon"><ShieldCheck size={25}/></div>
      <div><h2>Garantía de 7 días</h2><p>Si su acta no les gusta, pueden solicitar la devolución de su dinero dentro de los 7 días.</p></div>
    </div></section>

    <section className="minimal-section tint designer-section" id="disenadora" data-funnel-section="disenadora"><FloatingHearts/><div className="minimal-wrap designer-layout">
      <img className="designer-photo" src="/kendy-rosto.png" alt="Kendy Minena, diseñadora profesional de los certificados"/>
      <div className="designer-copy"><div className="offer-kicker">DISEÑADO CON CARIÑO</div>
        <h2>Conoce a Kendy Minena</h2>
        <p>Kendy tiene 24 años y es diseñadora profesional. Ella creó estos certificados y prepara cada pedido con cuidado para celebrar la historia de cada pareja.</p>
        <p className="designer-community"><Users size={17}/> Una comunidad de más de 12 mil seguidores en Facebook.</p>
      </div>
    </div></section>

    <section className="minimal-section tint" id="preguntas" data-funnel-section="preguntas"><FloatingHearts/><div className="minimal-wrap">
      <h2>Preguntas frecuentes</h2>
      <div className="faq-list">{[
        ['¿Cómo recibimos el acta?','Por correo en PDF y JPEG después de confirmar el pago.'],
        ['¿Qué foto podemos usar?','Una foto de la pareja en JPG, PNG o WebP de hasta 10 MB.'],
        ['¿Tiene validez legal?','Es un recuerdo simbólico del amor, sin validez civil o legal.'],
        ['¿Cómo podemos pagar?','Desde el checkout pueden generar una CLABE SPEI o una referencia OXXO.'],
        ['¿Podemos elegir dos diseños?','Sí, el plan Completo incluye dos certificados diferentes.']
      ].map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>)}</div>
      <p className="minimal-disclaimer">Documento simbólico del amor, sin validez civil o legal.</p>
    </div></section>

    <section className="minimal-section support-section" id="soporte" data-funnel-section="soporte"><FloatingHearts/><div className="minimal-wrap support-layout">
      <div><div className="offer-kicker"><LifeBuoy size={16}/> ESTAMOS PARA AYUDAR</div><h2>¿Necesitas soporte?</h2>
        <p>Cuéntanos qué pasó con tu compra. Usa el correo que ingresaste al hacer el pedido para que podamos ubicarlo.</p>
      </div>
      <SupportForm/>
    </div></section>
    <ExitOffer/>
  </main>
}
