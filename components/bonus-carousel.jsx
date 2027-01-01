'use client';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
import {bonuses} from './bonuses';

const showcaseBonuses=[bonuses[3],bonuses[4],bonuses[0],bonuses[2],bonuses[1]];
const showcaseSequence=[...showcaseBonuses,...showcaseBonuses];

function BonusShowcase(){
  return <div className="bonus-showcase" role="region" aria-roledescription="carrusel" aria-label="Bonos que pueden recibir junto con su certificado">
    <div className="bonus-showcase-track">
      {[0,1].map(copy=><div className="bonus-showcase-set" key={copy} aria-hidden={copy===1 || undefined}>
        {showcaseSequence.map((bonus,index)=><figure className={'bonus-showcase-item bonus-showcase-item-'+((index%showcaseBonuses.length)+1)} key={copy+'-'+index+'-'+bonus.file}>
          <img src={bonus.file} alt={copy===0&&index<showcaseBonuses.length?bonus.title:''} loading={index<5?'eager':'lazy'} draggable="false"/>
        </figure>)}
      </div>)}
    </div>
  </div>;
}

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
  if(!compact)return <BonusShowcase/>;
  function move(n){setIndex(i=>(i+n+bonuses.length)%bonuses.length)}
  const bonus=bonuses[index];
  return <div className="bonus-carousel compact" role="region" aria-roledescription="carrusel" aria-label="Bonos para hacer el momento aún más especial"
    onMouseEnter={()=>setHovered(true)} onMouseLeave={()=>setHovered(false)}
    onFocus={()=>setFocused(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}>
    <div className="bonus-slide" key={bonus.file}>
      <div className="bonus-slide-image"><img src={bonus.file} alt={bonus.title}/></div>
      <div className="bonus-slide-copy"><strong>{bonus.title}</strong></div>
    </div>
    {bonuses.length>1&&<div className="bonus-nav">
      <button type="button" onClick={()=>move(-1)} aria-label="Bono anterior"><ChevronLeft size={17}/></button>
      <div className="bonus-dots">{bonuses.map((b,i)=><button type="button" key={b.file} onClick={()=>setIndex(i)} aria-label={'Ver '+b.title} aria-pressed={index===i} className={index===i?'active':''}/>)}</div>
      <button type="button" onClick={()=>move(1)} aria-label="Bono siguiente"><ChevronRight size={17}/></button>
      {!reduced&&<button type="button" onClick={()=>setPaused(p=>!p)} aria-label={paused?'Reproducir carrusel':'Pausar carrusel'}>{paused?<Play size={14}/>:<Pause size={14}/>}</button>}
    </div>}
  </div>
}
