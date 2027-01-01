'use client';
import {useEffect,useState} from 'react';
import {MapPin} from 'lucide-react';

export default function CityField({mapsEnabled,onCityChange}){
  const [value,setValue]=useState('');
  const [selected,setSelected]=useState('');
  const [suggestions,setSuggestions]=useState([]);
  const [open,setOpen]=useState(false);
  const [highlight,setHighlight]=useState(-1);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    if(!mapsEnabled||unavailable||!open||value.trim().length<3||value===selected){
      setSuggestions([]);setHighlight(-1);return;
    }
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const response=await fetch('/api/cities',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:value}),signal:controller.signal});
        const data=await response.json();
        if(!response.ok||data.unavailable)throw Error('unavailable');
        if(!controller.signal.aborted){setSuggestions(data.suggestions||[]);setHighlight(-1)}
      }catch(error){
        if(error.name!=='AbortError'&&!controller.signal.aborted){setUnavailable(true);setSuggestions([])}
      }
    },300);
    return()=>{clearTimeout(timer);controller.abort()};
  },[mapsEnabled,unavailable,open,value,selected]);
  function choose(city){
    const next=city.slice(0,80);
    setValue(next);setSelected(next);setOpen(false);setSuggestions([]);setHighlight(-1);
    onCityChange?.(next);
  }
  const visible=mapsEnabled&&!unavailable&&open&&suggestions.length>0;
  return <div className="field city-field" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <label htmlFor="city"><MapPin size={16}/> Ciudad</label>
    <input id="city" name="city" required maxLength={80} placeholder="Guadalajara, Jalisco" autoComplete="off"
      value={value} onFocus={()=>setOpen(true)} onChange={e=>{setValue(e.target.value);onCityChange?.(e.target.value);setSelected('');setSuggestions([]);setOpen(true)}}
      role={mapsEnabled&&!unavailable?'combobox':undefined} aria-autocomplete={mapsEnabled&&!unavailable?'list':undefined}
      aria-expanded={mapsEnabled&&!unavailable?visible:undefined} aria-controls={visible?'city-suggestions':undefined}
      aria-activedescendant={visible&&highlight>=0?'city-option-'+highlight:undefined}
      onKeyDown={e=>{
        if(!visible)return;
        if(e.key==='ArrowDown'){e.preventDefault();setHighlight(i=>(i+1)%suggestions.length)}
        if(e.key==='ArrowUp'){e.preventDefault();setHighlight(i=>(i<=0?suggestions.length-1:i-1))}
        if(e.key==='Enter'&&highlight>=0){e.preventDefault();choose(suggestions[highlight])}
        if(e.key==='Escape'){e.preventDefault();setOpen(false)}
      }}/>
    {visible&&<div className="city-dropdown">
      <div id="city-suggestions" role="listbox" aria-label="Ciudades de México">
        {suggestions.map((city,i)=><div key={city} id={'city-option-'+i} role="option" aria-selected={highlight===i}
          className={highlight===i?'highlight':''} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(city)}>{city}</div>)}
      </div>
      <div className="city-attribution">Google Maps</div>
    </div>}
    {mapsEnabled&&<small>{unavailable?'Puedes escribir tu ciudad.':'Busca una ciudad de México o escríbela.'}</small>}
  </div>;
}
