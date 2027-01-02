import {supportCol,mongoConfigured} from '../../../../lib/store';

export const runtime='nodejs';
export const dynamic='force-dynamic';

function authorized(request){
  const pass=process.env.ADMIN_PASSWORD;
  return Boolean(pass)&&request.headers.get('x-admin-password')===pass;
}

export async function GET(request){
  if(!authorized(request))return Response.json({error:'No autorizado'},{status:401});
  try{
    if(!mongoConfigured&&process.env.NODE_ENV==='development')return Response.json({requests:[]});
    const requests=await (await supportCol()).find({},{projection:{_id:0}}).sort({createdAt:-1}).limit(200).toArray();
    return Response.json({requests});
  }catch{
    return Response.json({error:'Não foi possível carregar as solicitações de suporte.'},{status:503});
  }
}
