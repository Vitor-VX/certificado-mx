import {ordersCol,mongoConfigured} from './store';

const statuses=['pending','awaiting_payment','payment_error','paid','delivered'];
const generated=['awaiting_payment','paid','delivered'];
const paid=['paid','delivered'];
const countWhen=condition=>({$sum:{$cond:[condition,1,0]}});
const paidCondition={$in:['$status',paid]};
const generatedCondition={$in:['$status',generated]};
function literalPattern(value){
  const special='.*+?^'+'$'+'{}()|[]\\';
  return Array.from(value).map(c=>special.includes(c)?'\\'+c:c).join('');
}

export async function dashboardData({page=1,status='',q=''}={}){
  if(!mongoConfigured&&process.env.NODE_ENV==='development')return {orders:[],total:0,page,size:25,stats:{orders:0,generated:0,paid:0,delivered:0,revenue:0,statuses:[],creatives:[]}};
  const col=await ordersCol();
  const filter={};
  if(statuses.includes(status))filter.status=status;
  if(q){
    const pattern=literalPattern(q.slice(0,100));
    const fields=['names','email','city','id','attribution.utm_content','attribution.utm_campaign','attribution.ad_id','attribution.creative_id'];
    filter.$or=fields.map(field=>({[field]:{$regex:pattern,$options:'i'}}));
  }
  const size=25;
  const [orders,total,facets]=await Promise.all([
    col.find(filter,{projection:{_id:0}}).sort({createdAt:-1}).skip((page-1)*size).limit(size).toArray(),
    col.countDocuments(filter),
    col.aggregate([{$facet:{
      totals:[{$group:{_id:null,orders:{$sum:1},generated:countWhen(generatedCondition),paid:countWhen(paidCondition),
        delivered:countWhen({$eq:['$status','delivered']}),revenue:{$sum:{$cond:[paidCondition,'$amount',0]}}}}],
      statuses:[{$group:{_id:'$status',count:{$sum:1}}}],
      creatives:[{$group:{_id:{
        source:{$ifNull:['$attribution.utm_source',{$ifNull:['$attribution.referrer','Sin identificar']}]},
        campaign:{$ifNull:['$attribution.utm_campaign',{$ifNull:['$attribution.campaign_id','Sin identificar']}]},
        creative:{$ifNull:['$attribution.utm_content',{$ifNull:['$attribution.creative_id',{$ifNull:['$attribution.ad_id','Sin identificar']}]}]}
      },orders:{$sum:1},generated:countWhen(generatedCondition),paid:countWhen(paidCondition),
      revenue:{$sum:{$cond:[paidCondition,'$amount',0]}}}},{$sort:{paid:-1,orders:-1}},{$limit:50}]
    }}]).toArray()
  ]);
  const facet=facets[0]||{};
  return {orders,total,page,size,stats:{...(facet.totals?.[0]||{orders:0,generated:0,paid:0,delivered:0,revenue:0}),
    statuses:facet.statuses||[],creatives:facet.creatives||[]}};
}
