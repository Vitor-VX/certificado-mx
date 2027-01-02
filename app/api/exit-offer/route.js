import {randomInt,randomUUID} from 'node:crypto';
import {createExitOffer,getExitOffer} from '../../../lib/store';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET(request){
  try{
    const id=new URL(request.url).searchParams.get('id')||'';
    const offer=await getExitOffer(id);
    if(!offer||new Date(offer.expiresAt).getTime()<=Date.now())return Response.json({error:'A oferta venceu.'},{status:404});
    return Response.json({id:offer.id,discountPercent:offer.discountPercent,expiresAt:offer.expiresAt});
  }catch{return Response.json({error:'Não conseguimos carregar a oferta.'},{status:503})}
}

export async function POST(){
  try{
    const draw=randomInt(10000);
    const sectorIndex=draw<9500?0:1+Math.floor((draw-9500)/125);
    const discountPercent=[30,10,20,40,50][sectorIndex];
    const createdAt=new Date();
    const offer={id:randomUUID(),discountPercent,sectorIndex,createdAt:createdAt.toISOString(),expiresAt:new Date(createdAt.getTime()+30*60*1000).toISOString()};
    await createExitOffer(offer);
    return Response.json({id:offer.id,discountPercent,sectorIndex,expiresAt:offer.expiresAt});
  }catch{return Response.json({error:'Não conseguimos sortear sua oferta agora.'},{status:503})}
}
