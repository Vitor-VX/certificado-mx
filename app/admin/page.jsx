'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Check,Download,Image,Mail,RefreshCw,Search,ShoppingBag,Wallet,Clock,Package,Gift,Lock,LifeBuoy} from 'lucide-react';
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
  const [supportRequests,setSupportRequests]=useState([]);
  const [supportError,setSupportError]=useState('');
  const [funnelData,setFunnelData]=useState(null);
  const [funnelError,setFunnelError]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const [status,setStatus]=useState('');
  const [query,setQuery]=useState('');
  const [applied,setApplied]=useState('');
  const [page,setPage]=useState(1);
  const [expanded,setExpanded]=useState('');
  const [working,setWorking]=useState('');
  const [notice,setNotice]=useState('');
  async function load(nextPage=page,nextStatus=status,nextQuery=applied){
    setLoading(true);setError('');
    try{
      const params=new URLSearchParams({page:String(nextPage),status:nextStatus,q:nextQuery});
      const [response,supportResponse,funnelResponse]=await Promise.all([
        fetch('/api/admin/orders?'+params,{headers:{'x-admin-password':pass},cache:'no-store'}),
        fetch('/api/admin/support',{headers:{'x-admin-password':pass},cache:'no-store'}),
        fetch('/api/admin/funnel',{headers:{'x-admin-password':pass},cache:'no-store'})
      ]);
      const [result,supportResult,funnelResult]=await Promise.all([response.json(),supportResponse.json(),funnelResponse.json()]);
      if(!response.ok)throw Error(result.error||'Não foi possível carregar.');
      setData(result);setPage(nextPage);setStatus(nextStatus);setApplied(nextQuery);
      setSupportRequests(supportResponse.ok?supportResult.requests||[]:[]);
      setSupportError(supportResponse.ok?'':supportResult.error||'Não foi possível carregar as solicitações.');
      setFunnelData(funnelResponse.ok?funnelResult:null);
      setFunnelError(funnelResponse.ok?'':funnelResult.error||'Não foi possível carregar o funil.');
    }catch(e){setError(e.message)}finally{setLoading(false)}
  }
  async function action(id,body){
    setWorking(id);setError('');setNotice('');
    try{
      const response=await fetch('/api/admin/orders',{method:'POST',headers:{'Content-Type':'application/json','x-admin-password':pass},body:JSON.stringify({id,...body})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Não foi possível atualizar.');
      if(result.simulated)setNotice(result.delivery?.ok
        ?'Pagamento simulado: pedido marcado como pago e certificado(s) enviado(s) pelo Resend.'
        :(result.error||'Pagamento simulado, mas a entrega falhou.'));
      await load();
    }catch(e){setError(e.message)}finally{setWorking('')}
  }
  function simulatePaid(o){
    const ok=window.confirm('Definir este pedido como pago?\n\nIsso simula o webhook de pagamento confirmado da XPag: o pedido é marcado como pago, o(s) certificado(s) são gerados e enviados agora para '+o.email+' pelo Resend (Completo recebe os 2 certificados + bônus; Básico, 1 sem bônus).\n\nNenhuma métrica é enviada ao Facebook.');
    if(ok)action(o.id,{action:'simulate_paid'});
  }
  const stats=data?.stats;
  const conversion=stats?.generated?Math.round(stats.paid/stats.generated*100):0;
  const funnelCount=(rows,key)=>rows?.find(row=>row._id===key)?.count||0;
  const sectionLabels={hero:'Hero',recibes:'O que recebe',bonos:'Bônus',pruebas:'Provas sociais',planes:'Planos',garantia:'Garantia',disenadora:'Designer',preguntas:'Perguntas frequentes',soporte:'Suporte',checkout:'Checkout'};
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
        {notice&&<p role="status" className="admin-notice"><Check size={18}/> {notice}</p>}
        <div className="admin-metrics">
          {[[ShoppingBag,'Pedidos',stats.orders],[Clock,'Pagamentos gerados',stats.generated],[Check,'Pagos',stats.paid],[Wallet,'Receita paga',money(stats.revenue)],[Package,'Certificados enviados',stats.delivered]].map(([Icon,label,value])=>
            <article className="admin-box" key={label}><Icon size={20}/><span>{label}</span><strong>{value}</strong></article>)}
        </div>
        <p className="admin-note">Conversão de pagamentos gerados em pagos · {conversion}%</p>
        {!data.bonusLinksReady&&<div className="admin-notice"><Gift size={18}/> Os quatro links dos bônus ainda não estão configurados. E-mails do Completo ficarão aguardando os links.</div>}
        <section className="admin-box admin-section"><h2>Funil de visitas · últimos 30 dias</h2><p>Alcance por seção e etapa do checkout. Contagem por sessão anônima; sem nome, e-mail ou foto.</p>
          {funnelError?<p role="alert" className="admin-error">{funnelError}</p>:<>
            <div className="admin-funnel-metrics">{[
              ['Landing',funnelCount(funnelData?.totals,'home')],['Checkout',funnelCount(funnelData?.totals,'checkout')],
              ['Diseño',funnelData?.steps?.find(x=>x._id.type==='checkout_step'&&x._id.step===0)?.count||0],
              ['Datos',funnelData?.steps?.find(x=>x._id.type==='checkout_step'&&x._id.step===1)?.count||0],
              ['Pago',funnelData?.steps?.find(x=>x._id.type==='checkout_step'&&x._id.step===2)?.count||0],
              ['Pago generado',funnelData?.steps?.find(x=>x._id.type==='payment_generated')?.count||0]
            ].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
            <div className="admin-funnel-columns"><div><h3>Alcance por sección</h3><div className="admin-table-wrap"><table><thead><tr><th>Sección</th><th>Sesiones</th></tr></thead><tbody>
              {['hero','recibes','bonos','pruebas','planes','garantia','disenadora','preguntas','soporte'].map(key=><tr key={key}><td>{sectionLabels[key]}</td><td>{funnelCount(funnelData?.sections,key)}</td></tr>)}
            </tbody></table></div></div><div><h3>Última sección vista al salir</h3><div className="admin-table-wrap"><table><thead><tr><th>Ubicación</th><th>Salidas</th></tr></thead><tbody>
              {funnelData?.exits?.length?funnelData.exits.map((exit,i)=><tr key={i}><td>{sectionLabels[exit._id.section]||sectionLabels[exit._id.page]||exit._id.section||exit._id.page}</td><td>{exit.count}</td></tr>):<tr><td colSpan={2}>Todavía no hay datos.</td></tr>}
            </tbody></table></div></div></div>
          </>}
        </section>
        <section className="admin-section"><div className="admin-support-heading"><div><h2>Solicitações de suporte</h2><p>Mensagens recebidas pelo formulário do site.</p></div><span className="admin-support-count"><LifeBuoy size={16}/>{supportRequests.length}</span></div>
          {supportError&&<p role="alert" className="admin-error">{supportError}</p>}
          <div className="admin-support-list">
            {!supportError&&!supportRequests.length&&<div className="admin-box">Nenhuma solicitação de suporte recebida.</div>}
            {supportRequests.map(request=><article className="admin-box admin-support-card" key={request.id}>
              <div className="admin-support-card-head"><div><strong>{request.name}</strong><a href={'mailto:'+request.email}>{request.email}</a></div><time>{date(request.createdAt)}</time></div>
              <p className="admin-support-reason">{request.reason}</p>
              <div className="admin-support-meta"><span>Pedido: {request.orderId||'Não informado'}</span><span className={'admin-mail-status '+(request.notificationStatus==='sent'?'sent':request.notificationStatus==='failed'?'failed':'')}>Aviso por e-mail: {({sent:'Enviado',failed:'Falhou',not_configured:'Não configurado',pending:'Pendente'})[request.notificationStatus]||request.notificationStatus||'—'}</span></div>
            </article>)}
          </div>
        </section>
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
                    <div><dt>Plano</dt><dd>{plans[o.plan]?.label||o.plan}</dd></div><div><dt>Pagamento</dt><dd>{o.method}{o.paymentSimulation?' · definido como pago no painel (simulação)':''}</dd></div>
                    <div><dt>Certificados</dt><dd>{[o.model,o.secondModel,o.thirdModel].filter(Boolean).map(modelName).join(' · ')}</dd></div>
                    <div><dt>Criativo</dt><dd>{o.attribution?.utm_content||o.attribution?.creative_id||o.attribution?.ad_id||'Não identificado'}</dd></div>
                    <div><dt>Campanha</dt><dd>{o.attribution?.utm_campaign||o.attribution?.campaign_id||'—'}</dd></div>
                    <div><dt>Origem</dt><dd>{o.attribution?.utm_source||o.attribution?.referrer||'—'}</dd></div>
                    <div><dt>E-mail de entrega</dt><dd>{{sent:'Enviado ao Resend',failed:'Falhou',waiting_bonuses:'Aguardando links dos bônus'}[o.customerEmailStatus]||'Ainda não enviado'}</dd></div>
                  </dl>
                  <div className="order-models">{[o.model,o.secondModel,o.thirdModel].filter(Boolean).map(id=><img key={id} src={'/modelos/modelo-'+id+'.png'} alt={modelName(id)}/>)}</div>
                  <div className="order-actions">
                    {!['paid','delivered'].includes(o.status)&&<button disabled={working===o.id} onClick={()=>simulatePaid(o)}><Wallet size={15}/> {working===o.id?'Processando…':'Definir como pago (simular webhook)'}</button>}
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
