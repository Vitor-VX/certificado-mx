'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Gift,RotateCw,X} from 'lucide-react';
import {plans} from './offer';

const money=value=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:2}).format(value);
function point(angle,radius){const radians=(angle-90)*Math.PI/180;return[100+radius*Math.cos(radians),100+radius*Math.sin(radians)]}
const wheelSectors=[30,10,20,40,50].map((discount,index)=>({discount,start:index*72,end:(index+1)*72,center:index*72+36}));
function sectorPath(sector){const[x1,y1]=point(sector.start,94),[x2,y2]=point(sector.end,94),largeArc=sector.end-sector.start>180?1:0;return`M100 100 L${x1} ${y1} A94 94 0 ${largeArc} 1 ${x2} ${y2} Z`}

export default function ExitOffer(){
  const [open,setOpen]=useState(false);
  const [spinning,setSpinning]=useState(false);
  const [offer,setOffer]=useState(null);
  const [rotation,setRotation]=useState(0);
  const [error,setError]=useState('');
  const shown=useRef(false);
  useEffect(()=>{
    try{if(sessionStorage.getItem('acta-exit-offer-shown'))shown.current=true}catch{}
    let guardActive=Boolean(window.history.state?.actaExitOfferGuard)&&!shown.current;
    let allowBack=false;
    let ignoreBackUntil=0;
    const pushGuard=()=>{if(guardActive||shown.current)return;window.history.pushState({...window.history.state,actaExitOfferGuard:true},'',window.location.href);guardActive=true};
    const show=()=>{
      if(shown.current)return;
      shown.current=true;
      try{sessionStorage.setItem('acta-exit-offer-shown','1')}catch{}
      setOpen(true);
    };
    const dwellTimer=shown.current?null:window.setTimeout(show,50000);
    const markInternalHashClick=e=>{if(e.target instanceof Element&&e.target.closest('a[href^="#"]'))ignoreBackUntil=Date.now()+900};
    const armBackAfterScroll=()=>{if(window.scrollY>140)pushGuard()};
    const back=event=>{
      if(allowBack){allowBack=false;return}
      if(Date.now()<ignoreBackUntil)return;
      const arrivedAtGuard=Boolean(event.state?.actaExitOfferGuard);
      if(!guardActive&&!arrivedAtGuard)return;
      guardActive=false;
      if(shown.current){if(window.history.length>1){allowBack=true;window.history.back()}return}
      show();
    };
    document.addEventListener('click',markInternalHashClick,true);
    window.addEventListener('scroll',armBackAfterScroll,{passive:true});
    armBackAfterScroll();
    window.addEventListener('popstate',back);
    return()=>{if(dwellTimer)clearTimeout(dwellTimer);document.removeEventListener('click',markInternalHashClick,true);window.removeEventListener('scroll',armBackAfterScroll);window.removeEventListener('popstate',back)};
  },[]);
  useEffect(()=>{if(!open)return;const onKey=e=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[open]);
  async function spin(){
    if(spinning||offer)return;
    setError('');setSpinning(true);
    try{
      const response=await fetch('/api/exit-offer',{method:'POST'});const result=await response.json();
      if(!response.ok)throw Error(result.error||'No pudimos girar ahora. Inténtalo de nuevo.');
      setOffer(result);
      const center=result.sectorIndex*72+36;
      requestAnimationFrame(()=>requestAnimationFrame(()=>setRotation(360*7-center)));
      window.setTimeout(()=>setSpinning(false),3400);
    }catch(e){setError(e.message);setSpinning(false)}
  }
  if(!open)return null;
  const amount=offer?Math.round(plans.esencial.amount*(100-offer.discountPercent))/100:0;
  const complete=offer?Math.round(plans.completo.amount*(100-offer.discountPercent))/100:0;
  return <div className="exit-offer-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setOpen(false)}}>
    <section className="exit-offer-dialog" role="dialog" aria-modal="true" aria-labelledby="exit-offer-title">
      <button className="exit-offer-close" type="button" onClick={()=>setOpen(false)} aria-label="Cerrar promoción"><X size={19}/></button>
      <span className="exit-offer-kicker"><Gift size={15}/> PROMOCIÓN ESPECIAL</span>
      <h2 id="exit-offer-title">¡Espera! Gira y gana tu descuento</h2>
      <p className="exit-offer-copy">Gira la ruleta y descubre tu descuento especial.</p>
      <p className="exit-offer-prizes">10% · 20% · 30% · 40% · 50% OFF</p>
      <div className="exit-offer-wheel-wrap"><span className="exit-offer-pointer" aria-hidden="true"/><svg className={'exit-offer-wheel'+(spinning||offer?' spinning':'')} style={{'--wheel-rotation':rotation+'deg'}} viewBox="0 0 200 200" role="img" aria-label="Ruleta de descuento con cinco opciones">
        {wheelSectors.map((sector,i)=>{const[x,y]=point(sector.center,64);return <g key={sector.discount}><path d={sectorPath(sector)} fill={['#e76f51','#2a9d8f','#e9a23b','#4361a6','#8f4660'][i]} stroke="#fff8ea" strokeWidth="2.5"/><text x={x} y={y+3} transform={'rotate('+sector.center+' '+x+' '+y+')'} textAnchor="middle" className="exit-wheel-label">{sector.discount}%</text><title>{sector.discount}% de descuento</title></g>})}
        <circle cx="100" cy="100" r="97" fill="none" stroke="#5e241f" strokeWidth="7"/><circle cx="100" cy="100" r="91" fill="none" stroke="#fff1d7" strokeWidth="2"/>
      </svg><span className="exit-offer-hub">{offer&&!spinning?offer.discountPercent+'%':'GIRA'}</span></div>
      {offer&&!spinning?<div className="exit-offer-result" role="status"><strong>¡Ganaste {offer.discountPercent}% OFF!</strong><span>Básico: <del>{money(plans.esencial.amount)}</del> {money(amount)} · Completo: <del>{money(plans.completo.amount)}</del> {money(complete)}</span>
        <div><Link className="primary-button" href={'/crear?plan=esencial&offer='+offer.id}>Elegir Básico</Link><Link className="primary-button exit-offer-complete" href={'/crear?plan=completo&offer='+offer.id}>Elegir Completo</Link></div>
      </div>:<><button className="primary-button exit-offer-spin" type="button" disabled={spinning} onClick={spin}><RotateCw size={17}/> {spinning?'Girando…':'Girar la ruleta'}</button>{error&&<p role="alert" className="exit-offer-error">{error}</p>}</>}
      <small className="exit-offer-terms">Una oferta por sesión, válida durante 30 minutos. Los precios se muestran en MXN.</small>
    </section>
  </div>;
}
