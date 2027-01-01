'use client';
import {useState} from 'react';
import {bonuses} from '../../components/bonuses';
import {Heart,Lock,RefreshCw,Download,Mail,Check} from 'lucide-react';
export default function Admin(){
  const [pass,setPass]=useState('');const [orders,setOrders]=useState(null);const [error,setError]=useState('');
  async function load(p=pass){
    setError('');
    const r=await fetch('/api/admin/orders',{headers:{'x-admin-password':p}});
    const d=await r.json();
    if(!r.ok){setError(d.error||'Error');return}
    setOrders(d.orders);
  }
  async function setStatus(id,status){
    await fetch('/api/admin/orders',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pass},body:JSON.stringify({id,status})});
    load();
  }
  const badge=s=>({paid:'bg-green-100 text-green-800',delivered:'bg-blue-100 text-blue-800',awaiting_payment:'bg-amber-100 text-amber-800',pending:'bg-gray-100 text-gray-700',payment_error:'bg-red-100 text-red-800'}[s]||'bg-gray-100');
  return <main className="min-h-screen roses px-4 py-10">
    <div className="max-w-4xl mx-auto">
      <h1 className="font-serif text-4xl font-bold text-wine-dark flex items-center gap-2"><Heart className="w-8 h-8 fill-rose text-wine"/> Pedidos Acta de Noviazgo</h1>
      <p className="text-ink/70 mt-1">Entrega manual: edita el certificado con la foto/datos y envíalo al correo del cliente.</p>
      {!orders&&<form onSubmit={e=>{e.preventDefault();load()}} className="bg-white gold-frame rounded-3xl p-6 mt-7 max-w-md">
        <label className="font-bold text-sm text-wine-dark inline-flex items-center gap-1"><Lock className="w-4 h-4"/> Contraseña admin</label>
        <input type="password" value={pass} onChange={e=>setPass(e.target.value)} className="mt-2 w-full rounded-xl border border-gold/60 px-4 py-3"/>
        {error&&<p className="text-red-700 text-sm mt-2">{error}</p>}
        <button className="mt-4 w-full bg-wine text-cream font-bold py-3 rounded-full">Ver pedidos</button>
      </form>}
      {orders&&<>
        <button onClick={()=>load()} className="mt-5 inline-flex items-center gap-2 bg-wine text-cream font-bold px-4 py-2 rounded-full text-sm"><RefreshCw className="w-4 h-4"/> Actualizar</button>
        <div className="space-y-4 mt-5">
          {orders.length===0&&<p className="bg-white rounded-2xl p-6 gold-frame">Sin pedidos todavía.</p>}
          {orders.map(o=><article key={o.id} className="bg-white gold-frame rounded-3xl p-5 flex gap-4 flex-wrap">
            {o.photoUrl&&<img src={o.photoUrl} alt={o.names} className="w-28 h-28 object-cover rounded-2xl"/>}
            <div className="flex-1 min-w-[240px]">
              <p className="font-serif text-2xl font-bold text-wine-dark">{o.names} <span className={`align-middle text-xs font-sans font-bold px-2 py-1 rounded-full ${badge(o.status)}`}>{o.status}</span></p>
              <p className="text-sm text-ink/75 mt-1">Modelo {o.model}{o.secondModel?' y '+o.secondModel:''} · Plan {o.plan} · ${o.amount} MXN · {o.method}<br/>
              Ciudad: {o.city} · Inicio: {o.startDate}<br/>
              <a className="text-wine font-bold inline-flex items-center gap-1" href={'mailto:'+o.email}><Mail className="w-4 h-4"/>{o.email}</a><br/>
              <span className="text-xs text-ink/50">{o.createdAt} · {o.id}</span></p>
              <div className="flex gap-2 mt-3 flex-wrap">
                {o.photoUrl&&<a href={o.photoUrl} download className="inline-flex items-center gap-1 bg-rose-soft text-wine-dark font-bold px-3 py-2 rounded-full text-sm"><Download className="w-4 h-4"/> Foto</a>}
                <img src={`/modelos/modelo-${o.model}.png`} alt="" className="w-10 rounded"/>
                {o.secondModel&&<img src={`/modelos/modelo-${o.secondModel}.png`} alt="" className="w-10 rounded"/>}
                {o.status==='paid'&&<button onClick={()=>setStatus(o.id,'delivered')} className="inline-flex items-center gap-1 bg-wine text-cream font-bold px-3 py-2 rounded-full text-sm"><Check className="w-4 h-4"/> Marcar entregado</button>}
              </div>
              {o.plan==='completo'&&<div className="mt-3 text-sm text-ink/75">
                <strong>Bonos incluidos</strong>
                <div className="flex gap-3 flex-wrap mt-1">
                  {bonuses.filter(b=>!b.siteOnly).map(b=><a key={b.file} href={b.file} download className="text-wine font-bold">{b.title}</a>)}
                </div>
              </div>}
            </div>
          </article>)}
        </div></>}
    </div>
  </main>;
}
