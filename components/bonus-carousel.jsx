'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
import {bonuses} from './bonuses';

export default function BonusCarousel({compact=false}){
  const [index,setIndex]=useState(0);
  const [paused,setPaused]=useState(false);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [reduced,setReduced]=useState(false);
  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduced(query.matches);
    update();query.addEventListener('change',update);
    return()=>query.removeEventListener('change',update);
  },[]);
  const playing=!paused&&!hovered&&!focused&&!reduced&&bonuses.length>1;
  useEffect(()=>{
    if(!playing)return;
    const timer=setInterval(()=>setIndex(i=>(i+1)%bonuses.length),5500);
    return()=>clearInterval(timer);
  },[playing]);
  function move(n){setIndex(i=>(i+n+bonuses.length)%bonuses.length)}
  const bonus=bonuses[index];
  return <div className={'bonus-carousel '+(compact?'compact':'')} role="region" aria-roledescription="carrusel" aria-label="Bonos del plan Completo"
    onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
    onFocus={()=>setFocused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
    <div className="bonus-slide" key={bonus.file}>
      <div className="bonus-slide-image"><img src={bonus.file} alt={bonus.title}/></div>
      <div className="bonus-slide-copy"><strong>{bonus.title}</strong>{!compact&&<p>{bonus.description}</p>}</div>
    </div>
    {bonuses.length>1&&<div className="bonus-nav">
      <button type="button" onClick={()=>move(-1)} aria-label="Bono anterior"><ChevronLeft size={17}/></button>
      <div className="bonus-dots">{bonuses.map((b,i)=><button type="button" key={b.file} onClick={()=>setIndex(i)} aria-label={'Ver '+b.title} aria-pressed={index===i} className={index===i?'active':''}/>)}</div>
      <button type="button" onClick={()=>move(1)} aria-label="Bono siguiente"><ChevronRight size={17}/></button>
      {!reduced&&<button type="button" onClick={()=>setPaused(p=>!p)} aria-label={paused?'Reproducir carrusel':'Pausar carrusel'}>{paused?<Play size={14}/>:<Pause size={14}/>}</button>}
    </div>}
  </div>
}
