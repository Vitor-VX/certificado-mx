'use client';
import {useEffect,useRef} from 'react';

const endpoint='/api/analytics/funnel';
let queue=[];
let timer;
let sessionId;
let last={page:'home',section:'',step:0};
function getSessionId(){
  if(sessionId)return sessionId;
  try{sessionId=sessionStorage.getItem('funnel-session-id')||crypto.randomUUID();sessionStorage.setItem('funnel-session-id',sessionId)}
  catch{sessionId=crypto.randomUUID()}
  return sessionId;
}
function flush(){
  if(!queue.length||typeof window==='undefined')return;
  const events=queue.splice(0,40);const body=JSON.stringify({events});
  if(navigator.sendBeacon){navigator.sendBeacon(endpoint,new Blob([body],{type:'application/json'}));return}
  fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
}
export function trackFunnelEvent(type,details={}){
  if(typeof window==='undefined')return;
  const event={type,page:details.page||last.page,sessionId:getSessionId(),...details};
  delete event.pageForContext;
  queue.push(event);
  if(type==='page_view'){last.page=event.page;last.section=event.page==='checkout'?'checkout':'hero'}
  if(type==='section_view'){last.page=event.page;last.section=event.section}
  if(type==='checkout_step'){last.page='checkout';last.section='checkout';last.step=event.step}
  if(!timer)timer=setTimeout(()=>{timer=undefined;flush()},6000);
}
if(typeof window!=='undefined'&&!window.__funnelExitBound){
  window.__funnelExitBound=true;
  window.addEventListener('pagehide',()=>{queue.push({type:'session_exit',page:last.page,section:last.page==='checkout'?'checkout-step-'+last.step:last.section,sessionId:getSessionId()});flush()});
}
export function useFunnelTracking({page,step}){
  const seen=useRef(new Set());
  useEffect(()=>{trackFunnelEvent('page_view',{page})},[page]);
  useEffect(()=>{
    if(page!=='home'||!('IntersectionObserver'in window))return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){const section=entry.target.dataset.funnelSection;if(section&&!seen.current.has(section)){seen.current.add(section);trackFunnelEvent('section_view',{page,section})}}
    }),{threshold:.25,rootMargin:'0px 0px -8% 0px'});
    document.querySelectorAll('[data-funnel-section]').forEach(node=>observer.observe(node));
    return()=>observer.disconnect();
  },[page]);
  useEffect(()=>{if(page==='checkout')trackFunnelEvent('checkout_step',{step})},[page,step]);
  useEffect(()=>()=>{if(timer){clearTimeout(timer);timer=undefined}flush()},[]);
}
