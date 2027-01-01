'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Check,Download,Image,Mail,RefreshCw,Search,ShoppingBag,Wallet,Clock,Package,Gift,Lock} from 'lucide-react';
import {models,plans} from '../../components/offer';
import './admin.css';

const statusLabels={
  pending:'Pedido iniciado',awaiting_payment:'Aguardando pagamento',payment_error:'Falha no pagamento',
  paid:'Pagamento confirmado',delivered:'Certificado enviado'
};
const money=n=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:2}).format(n||0);
const date=value=>value?new Date(value).toLocaleString('pt-BR',{timeZone:'America/Mexico_City',dateStyle:'short',timeStyle:'short'}):'—';
const startDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')?value.split('-').reverse().join('/'):value||'—';
const modelName=id=>models.find(m=>m.id===Number(id))?.name||'Modelo '+id;

export default function Admin(){
  const [pass,setPass]=useState('');
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [status,setStatus]=useState('');
  const [query,setQuery]=useState('');
  const [applied,setApplied]=useState('');
  const [page,setPage]=useState(1);
  const [expanded,setExpanded]=useState('');
  const [working,setWorking]=useState('');
  async function load(nextPage=page,nextStatus=status,nextQuery=applied){
    setLoading(true);setError('');
    try{
      const params=new URLSearchParams({page:String(nextPage),status:nextStatus,q:nextQuery});
      const response=await fetch('/api/admin/orders?'+params,{headers:{'x-admin-password':pass},cache:'no-store'});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Não foi possível carregar.');
      setData(result);setPage(nextPage);setStatus(nextStatus);setApplied(nextQuery);
    }catch(e){setError(e.message)}finally{setLoading(false)}
  }
  async function action(id,body){
    setWorking(id);setError('');
    try{
      const response=await fetch('/api/admin/orders',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pass},body:JSON.stringify({id,...body})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Não foi possível atualizar.');
      await load();
    }catch(e){setError(e.message)}finally{setWorking('')}
  }
  const stats=data?.stats;
  const conversion=stats?.generated?Math.round(stats.paid/stats.generated*100):0;
  return <main className="admin-page">
    <div className="admin-container">
      <div className="admin-heading"><div><span className="admin-eyebrow">REGISTRO DEL AMOR</span><h1>Painel de vendas</h1><p>Pedidos, pagamentos e entregas manuais.</p></div>
        <Link href="/" className="admin-link"><ArrowLeft size={16}/> Site</Link></div>
      {!data?<form className="admin-box admin-login" onSubmit={e=>{e.preventDefault();load(1,'','')}}>
        <Lock size={22}/><h2>Acessar painel</h2><label htmlFor="admin-pass">Senha de acesso</label>
        <input id="admin-pass" type="password" required value={pass} onChange={e=>setPass(e.target.value)}/>
        {error&&<p role="alert" className="admin-error">{error}</p>}
        <button className="admin-primary" disabled={loading}>{loading?'Carregando…':'Entrar'}</button>
      </form>:<>
        <div className="admin-toolbar"><span>Visão geral de todos os pedidos</span><button onClick={()=>load()} disabled={loading}><RefreshCw size={16}/> Atualizar</button></div>
        {error&&<p role="alert" className="admin-error">{error}</p>}
        <div className="admin-metrics">
          {[[ShoppingBag,'Pedidos',stats.orders],[Clock,'Pagamentos gerados',stats.generated],[Check,'Pagos',stats.paid],[Wallet,'Receita paga',money(stats.revenue)],[Package,'Certificados enviados',stats.delivered]].map(([Icon,label,value])=>
            <article className="admin-box" key={label}><Icon size={20}/><span>{label}</span><strong>{value}</strong></article>)}
        </div>
        <p className="admin-note">Conversão de pagamentos gerados em pagos · {conversion}%</p>
        {!data.bonusLinksReady&&<div className="admin-notice"><Gift size={18}/> Os quatro links dos bônus ainda não estão configurados. E-mails do Completo ficarão aguardando os links.</div>}
        <section className="admin-box admin-section"><h2>Origem dos criativos</h2><p>Resultados agrupados por origem, campanha e criativo identificados na visita.</p>
          <div className="admin-table-wrap"><table><thead><tr><th>Origem</th><th>Campanha</th><th>Criativo</th><th>Pedidos</th><th>Gerados</th><th>Pagos</th><th>Receita</th></tr></thead>
            <tbody>{stats.creatives.length?stats.creatives.map((c,i)=><tr key={i}><td>{c._id.source}</td><td>{c._id.campaign}</td><td>{c._id.creative}</td><td>{c.orders}</td><td>{c.generated}</td><td>{c.paid}</td><td>{money(c.revenue)}</td></tr>):<tr><td colSpan={7}>Ainda não há dados.</td></tr>}</tbody></table></div>
        </section>
        <section className="admin-section"><h2>Pedidos</h2>
          <form className="admin-filters" onSubmit={e=>{e.preventDefault();load(1,status,query)}}>
            <div><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nome, e-mail, cidade ou criativo" aria-label="Buscar pedidos"/></div>
            <select value={status} onChange={e=>load(1,e.target.value,query)} aria-label="Filtrar status"><option value="">Todos os status</option>
              {Object.entries(statusLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
            <button className="admin-primary" disabled={loading}>Buscar</button>
          </form>
          <div className="admin-orders">
            {!data.orders.length&&<div className="admin-box">Nenhum pedido encontrado.</div>}
            {data.orders.map(o=><article className="admin-box admin-order" key={o.id}>
              <button className="order-heading" onClick={()=>setExpanded(expanded===o.id?'':o.id)} aria-expanded={expanded===o.id}>
                <span><strong>{o.names}</strong><small>{o.email} · {date(o.createdAt)}</small></span>
                <span className={'order-status status-'+o.status}>{statusLabels[o.status]||o.status}</span>
                <b>{money(o.amount)}</b><ArrowRight size={17}/>
              </button>
              {expanded===o.id&&<div className="order-detail">
                <div className="order-photo">{o.photoUrl?<img src={o.photoUrl} alt={'Foto de '+o.names}/>:<Image size={26}/>}
                  {o.photoDownloadUrl&&<a href={o.photoDownloadUrl} download className="admin-link"><Download size={15}/> Baixar foto</a>}</div>
                <div className="order-info">
                  <dl><div><dt>Casal</dt><dd>{o.names}</dd></div><div><dt>E-mail</dt><dd><a href={'mailto:'+o.email}>{o.email}</a></dd></div>
                    <div><dt>Cidade</dt><dd>{o.city}</dd></div><div><dt>Início do namoro</dt><dd>{startDate(o.startDate)}</dd></div>
                    <div><dt>Plano</dt><dd>{plans[o.plan]?.label||o.plan}</dd></div><div><dt>Pagamento</dt><dd>{o.method}</dd></div>
                    <div><dt>Certificados</dt><dd>{[o.model,o.secondModel].filter(Boolean).map(modelName).join(' · ')}</dd></div>
                    <div><dt>Criativo</dt><dd>{o.attribution?.utm_content||o.attribution?.creative_id||o.attribution?.ad_id||'Não identificado'}</dd></div>
                    <div><dt>Campanha</dt><dd>{o.attribution?.utm_campaign||o.attribution?.campaign_id||'—'}</dd></div>
                    <div><dt>Origem</dt><dd>{o.attribution?.utm_source||o.attribution?.referrer||'—'}</dd></div>
                    <div><dt>E-mail de entrega</dt><dd>{{sent:'Enviado ao Resend',failed:'Falhou',waiting_bonuses:'Aguardando links dos bônus'}[o.customerEmailStatus]||'Ainda não enviado'}</dd></div>
                  </dl>
                  <div className="order-models">{[o.model,o.secondModel].filter(Boolean).map(id=><img key={id} src={'/modelos/modelo-'+id+'.png'} alt={modelName(id)}/>)}</div>
                  <div className="order-actions">
                    {['paid','delivered'].includes(o.status)&&o.customerEmailStatus!=='sent'&&<button disabled={working===o.id} onClick={()=>action(o.id,{action:'retry_customer_email'})}><Mail size={15}/> Enviar certificado(s) agora</button>}
                    {o.status==='paid'&&<button disabled={working===o.id} onClick={()=>action(o.id,{status:'delivered'})}><Check size={15}/> Marcar como entregue (manual)</button>}
                  </div>
                </div>
              </div>}
            </article>)}
          </div>
          <div className="admin-pagination"><button disabled={page<=1||loading} onClick={()=>load(page-1)}><ArrowLeft size={15}/> Anterior</button>
            <span>Página {page} de {Math.max(1,Math.ceil(data.total/data.size))} · {data.total} pedidos</span>
            <button disabled={page*data.size>=data.total||loading} onClick={()=>load(page+1)}>Próxima <ArrowRight size={15}/></button></div>
        </section>
      </>}
    </div>
  </main>
}
