import {MongoClient} from 'mongodb';
import {S3Client,PutObjectCommand,GetObjectCommand} from '@aws-sdk/client-s3';
import {getSignedUrl} from '@aws-sdk/s3-request-presigner';

// Arquitetura (mesma regra da Miradas): MongoDB = dados/pedidos. R2 = só arquivos (foto do casal).
export const PLANS={esencial:{amount:79,label:'Básico'},completo:{amount:140,label:'Completo'}};
export const mongoConfigured=Boolean(process.env.MONGODB_URI);
export const r2Configured=Boolean(process.env.R2_ACCOUNT_ID&&process.env.R2_BUCKET&&process.env.R2_ACCESS_KEY_ID&&process.env.R2_SECRET_ACCESS_KEY);
export function missingEnv(){
  const need=['MONGODB_URI','R2_ACCOUNT_ID','R2_BUCKET','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','XPAG_API_BASE','XPAG_CLIENT_ID','XPAG_CLIENT_SECRET','RESEND_API_KEY','RESEND_FROM','APP_BASE_URL','ADMIN_PASSWORD'];
  return need.filter(k=>!process.env[k]);
}
let clientPromise;
export async function db(){
  if(!mongoConfigured)throw Error('MONGODB_URI no configurada.');
  clientPromise??=new MongoClient(process.env.MONGODB_URI).connect();
  const client=await clientPromise;
  return client.db(process.env.MONGODB_DB||'acta_noviazgo');
}
export async function ordersCol(){return (await db()).collection('orders')}
export async function supportCol(){return (await db()).collection('support_requests')}
export async function funnelEventsCol(){return (await db()).collection('funnel_events')}
export async function exitOffersCol(){return (await db()).collection('exit_offers')}
export async function saveFunnelEvents(events){
  if(!events.length)return;
  if(!mongoConfigured&&process.env.NODE_ENV==='development'){
    globalThis.__mxLocalFunnelEvents??=[];
    globalThis.__mxLocalFunnelEvents.push(...events);
    if(globalThis.__mxLocalFunnelEvents.length>5000)globalThis.__mxLocalFunnelEvents.splice(0,1000);
    return;
  }
  await (await funnelEventsCol()).insertMany(events,{ordered:false});
}
export async function listLocalFunnelEvents(since){
  if(process.env.NODE_ENV==='development'&&!mongoConfigured)return (globalThis.__mxLocalFunnelEvents||[]).filter(event=>event.createdAt>=since);
  return (await funnelEventsCol()).find({createdAt:{$gte:since}},{projection:{_id:0}}).toArray();
}
export async function createExitOffer(offer){
  if(!mongoConfigured&&process.env.NODE_ENV==='development'){globalThis.__mxLocalExitOffers??=new Map();globalThis.__mxLocalExitOffers.set(offer.id,offer);return}
  await (await exitOffersCol()).insertOne(offer);
}
export async function getExitOffer(id){
  if(!mongoConfigured&&process.env.NODE_ENV==='development')return globalThis.__mxLocalExitOffers?.get(id)||null;
  return (await exitOffersCol()).findOne({id},{projection:{_id:0}});
}
export async function createSupportRequest(request){
  await (await supportCol()).insertOne(request);
}
let s3client;
function s3(){
  if(!r2Configured)throw Error('R2 no configurado.');
  return s3client??=new S3Client({region:'auto',requestChecksumCalculation:'WHEN_REQUIRED',responseChecksumValidation:'WHEN_REQUIRED',endpoint:'https://'+process.env.R2_ACCOUNT_ID+'.r2.cloudflarestorage.com',credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}});
}
export async function uploadPhoto(orderId,file){
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
  if(!ext)throw Error('La foto debe ser JPG, PNG o WEBP.');
  if(file.size<1||file.size>10*1024*1024)throw Error('La foto debe pesar máximo 10 MB.');
  const key='acta-noviazgo/'+orderId+'/foto-pareja.'+ext;
  const body=Buffer.from(await file.arrayBuffer());
  await s3().send(new PutObjectCommand({Bucket:process.env.R2_BUCKET,Key:key,Body:body,ContentType:file.type}));
  return {key,contentType:file.type,size:file.size};
}
export async function photoUrl(key,download=false){
  if(!key||!r2Configured)return null;
  const extension=key.split('.').pop()||'jpg';
  return getSignedUrl(s3(),new GetObjectCommand({Bucket:process.env.R2_BUCKET,Key:key,
    ...(download?{ResponseContentDisposition:'attachment; filename="foto-pareja.'+extension+'"'}:{})}),{expiresIn:3600});
}
export async function saveOrder(order){
  const col=await ordersCol();
  await col.updateOne({id:order.id},{$set:order},{upsert:true});
}
export async function getOrder(id){
  const col=await ordersCol();
  return col.findOne({id},{projection:{_id:0}});
}
export async function listOrders(){
  const col=await ordersCol();
  return col.find({},{projection:{_id:0}}).sort({createdAt:-1}).limit(200).toArray();
}
export async function updateOrder(id,patch){
  const col=await ordersCol();
  await col.updateOne({id},{$set:{...patch,updatedAt:new Date().toISOString()}});
}
export async function downloadPhoto(key){
  if(!key)throw Error('Pedido sem foto.');
  const result=await s3().send(new GetObjectCommand({Bucket:process.env.R2_BUCKET,Key:key}));
  const chunks=[];
  for await(const chunk of result.Body)chunks.push(chunk);
  return Buffer.concat(chunks);
}
