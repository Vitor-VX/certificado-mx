'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';

export default function BuyerCarousel({items}){
  const viewport=useRef(null);
  const activeRef=useRef(0);
  const resumeTimer=useRef(null);
  const [active,setActive]=useState(0);
  const [paused,setPaused]=useState(false);

  function goTo(index){
    const next=(index+items.length)%items.length;
    activeRef.current=next;
    setActive(next);
    const panel=viewport.current?.children[next];
    if(panel)viewport.current.scrollTo({left:panel.offsetLeft-(viewport.current.clientWidth-panel.clientWidth)/2,behavior:'smooth'});
  }
  function noteTouch(){
    setPaused(true);
    clearTimeout(resumeTimer.current);
    resumeTimer.current=setTimeout(()=>setPaused(false),6500);
  }
  useEffect(()=>{
    if(paused||items.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=setInterval(()=>goTo(activeRef.current+1),5200);
    return()=>clearInterval(timer);
  },[items.length,paused]);
  useEffect(()=>()=>clearTimeout(resumeTimer.current),[]);
  if(!items.length)return null;
  function updateActive(){
    if(!viewport.current)return;
    const center=viewport.current.getBoundingClientRect().left+viewport.current.clientWidth/2;
    let nearest=0,delta=Infinity;
    Array.from(viewport.current.children).forEach((panel,index)=>{
      const bounds=panel.getBoundingClientRect();
      const distance=Math.abs(bounds.left+bounds.width/2-center);
      if(distance<delta){delta=distance;nearest=index}
    });
    activeRef.current=nearest;setActive(nearest);
  }
  return <div className="buyer-carousel" role="region" aria-roledescription="carrusel" aria-label="Opiniones de compradores" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocusCapture={()=>setPaused(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setPaused(false)}} onTouchStart={noteTouch}>
    <div className="buyer-carousel-viewport" ref={viewport} onScroll={updateActive}>
      {items.map((review,index)=><figure className="buyer-carousel-card" key={review.src} aria-label={`Opinión ${index+1} de ${items.length}`}>
        <a href={review.src} target="_blank" rel="noopener noreferrer" aria-label={'Ampliar: '+review.alt}><img src={review.src} alt={review.alt}/></a>
      </figure>)}
    </div>
    {items.length>1&&<div className="buyer-carousel-controls">
      <button type="button" onClick={()=>goTo(active-1)} aria-label="Opinión anterior"><ChevronLeft size={18}/></button>
      <div className="buyer-carousel-dots" aria-label={`Opinión ${active+1} de ${items.length}`}>
        {items.map((review,index)=><button type="button" key={review.src} className={index===active?'active':''} aria-label={`Ver opinión ${index+1}`} aria-current={index===active?'true':undefined} onClick={()=>goTo(index)}/>)}</div>
      <button type="button" onClick={()=>goTo(active+1)} aria-label="Siguiente opinión"><ChevronRight size={18}/></button>
    </div>}
  </div>;
}
