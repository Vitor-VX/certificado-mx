'use client';
import {useState} from 'react';
import {LifeBuoy,Send,CheckCircle2} from 'lucide-react';

export default function SupportForm({defaultName='',defaultEmail='',orderId=''}){
  const [name,setName]=useState(defaultName);
  const [email,setEmail]=useState(defaultEmail);
  const [reason,setReason]=useState('');
  const [website,setWebsite]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [sent,setSent]=useState(false);
  async function submit(event){
    event.preventDefault();setBusy(true);setError('');
    try{
      const response=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name,email,reason,orderId,website})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'No se pudo enviar la solicitud.');
      setSent(true);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  if(sent)return <div className="support-success" role="status"><CheckCircle2 size={22}/><div><strong>Solicitud recibida</strong><p>Revisaremos su mensaje y responderemos al correo indicado.</p></div></div>;
  return <form className="support-form" onSubmit={submit}>
    <label>Su nombre<input required maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Correo de compra<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>¿En qué podemos ayudar?<textarea required minLength={8} maxLength={2000} rows={4} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Cuéntenos qué ocurrió con su pedido."/></label>
    <label className="support-honeypot" aria-hidden="true">Sitio web<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label>
    {error&&<p className="support-error" role="alert">{error}</p>}
    <button className="primary-button" disabled={busy}>{busy?'Enviando…':'Enviar solicitud'} <Send size={16}/></button>
  </form>;
}
