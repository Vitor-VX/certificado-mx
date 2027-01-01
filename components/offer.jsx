'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Clock,Heart} from 'lucide-react';

export const models=[
  {id:1,name:'Granate clásico',color:'#792536'},
  {id:2,name:'Jardín esmeralda',color:'#365d50'},
  {id:3,name:'Azul ceremonial',color:'#344d64'},
  {id:4,name:'Herencia ornamental',color:'#735039'}
];
export const plans={
  esencial:{amount:79,reference:100,label:'Básico',count:1},
  completo:{amount:140,reference:158,label:'Completo',count:2}
};
const duration=15*60*1000;
const storageKey='acta-personalization-deadline';
let reloadHandled=false;
export function useSessionClock(){
  const [seconds,setSeconds]=useState(null);
  useEffect(()=>{
    let deadline;
    try{
      const reload=!reloadHandled&&performance.getEntriesByType('navigation')[0]?.type==='reload';
      reloadHandled=true;
      const saved=Number(sessionStorage.getItem(storageKey));
      deadline=reload||!saved||saved<=Date.now()?Date.now()+duration:saved;
      sessionStorage.setItem(storageKey,String(deadline));
    }catch{deadline=Date.now()+duration}
    const tick=()=>{
      const now=Date.now();
      if(now>=deadline){
        deadline=now+duration;
        try{sessionStorage.setItem(storageKey,String(deadline))}catch{}
      }
      setSeconds(Math.ceil((deadline-now)/1000));
    };
    tick();const timer=setInterval(tick,1000);
    return()=>clearInterval(timer);
  },[]);
  return {seconds};
}
export function SessionBanner({seconds}){
  const s=seconds??900;
  const pad=n=>String(n).padStart(2,'0');
  return <div className="announcement"><div className="announcement-inner">
    <span className="announcement-label"><Clock size={15}/> Promoción · Tiempo de sesión</span>
    <span className="session-time" aria-label="Tiempo restante">{pad(Math.floor(s/60))}:{pad(s%60)}</span>
  </div></div>;
}
export function Brand(){
  return <Link className="brand" href="/" aria-label="Acta de Noviazgo, inicio">
    <span className="brand-mark"><Heart size={23} strokeWidth={1.6}/></span>
    <span><strong>Acta de Noviazgo</strong><small>ACTAS PERSONALIZADAS</small></span>
  </Link>;
}
export function ModelImage({id,className=''}){
  return <img className={className} src={'/modelos/modelo-'+id+'.png'} alt={'Certificado '+models[id-1].name}/>;
}
export function pixel(event,params={}){if(typeof window!=='undefined'&&window.fbq)window.fbq('track',event,params)}
export function usePixel(){
  useEffect(()=>{
    const id=process.env.NEXT_PUBLIC_META_PIXEL_ID;
    if(id&&!window.fbq){
      const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s);
      window.fbq=function(){window.fbq.callMethod?window.fbq.callMethod.apply(window.fbq,arguments):window.fbq.queue.push(arguments)};
      window.fbq.queue=[];window.fbq('init',id);window.fbq('track','PageView');window.fbq('track','ViewContent',{content_name:'Acta de Noviazgo',value:79,currency:'MXN'});
    }
  },[]);
}
