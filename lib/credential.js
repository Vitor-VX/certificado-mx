import fs from 'node:fs';
import path from 'node:path';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import sharp from 'sharp';

// Credencial de Pareja / ID de Enamorados — mesmo motor Node dos
// certificados (lib/certificate.js). Bases frente/verso recortadas da arte
// aprovada (690x425 cada); render em escala 3 = 2070x1275 para impressão.
// Foto em cover encaixada nas bordas da caixa (aprovado), nomes/data/assinaturas em
// Great Vibes com autoajuste pela largura real da tinta.
const SCALE=3;
const INK='rgb(43,33,24)';
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

// Coordenadas na base 690x425 de cada lado.
export const CREDENTIAL_CONFIG={
  // Caixa interna tracejada "COLOCAR FOTO AQUÍ" da frente.
  photo:{box:[47,176,211,374],radius:3,focus:[0.42,0.58],mode:'cover',zoom:1.08},
  // Linhas dos campos da frente: nomes [xInicial, baseline, larguraMáx]
  // alinhados à esquerda logo após o rótulo, como preenchimento manual.
  nameEl:[374,241,264],
  nameElla:[388,278,250],
  day:[428,315,40],month:[514,315,70],year:[608,315,56],
  // Linhas de assinatura do verso.
  signEl:[297,288,205],signElla:[542,288,205],
  sizes:{names:44,nameElla:40,date:34,signs:48}
};

let fontReady=false;
function ensureFont(){
  if(fontReady)return;
  const fontB64=fs.readFileSync(path.join(process.cwd(),'assets','fontes','GreatVibes-Regular.ttf.b64'),'utf8');
  if(!GlobalFonts.has('Great Vibes'))GlobalFonts.register(Buffer.from(fontB64,'base64'),'Great Vibes');
  fontReady=true;
}

function parseDate(value){
  const s=String(value||'').trim();
  let day,month,year;
  if(s.includes('/'))[day,month,year]=s.split('/').map(Number);
  else[year,month,day]=s.split('-').map(Number);
  if(!day||!month||!year||month<1||month>12)throw Error('Fecha de inicio inválida: '+s);
  return{day,month,year};
}

// Medir com textAlign 'center' (o mesmo do desenho) — ver nota em
// lib/certificate.js sobre o bug do nome deslocado.
function inkBox(ctx,text,size){
  ctx.textAlign='center';
  ctx.font=`${size*SCALE}px "Great Vibes"`;
  const m=ctx.measureText(text);
  const left=m.actualBoundingBoxLeft??m.width/2;
  const right=m.actualBoundingBoxRight??m.width/2;
  return{width:(left+right)/SCALE,dx:(left-right)/2/SCALE};
}

function fitSize(ctx,text,size,maxWidth,min=10){
  while(size>min&&inkBox(ctx,text,size).width>maxWidth)size-=0.5;
  return size;
}

function drawCentered(ctx,[cx,baseline,maxWidth],text,size){
  const fitted=fitSize(ctx,text,size,maxWidth);
  const{dx}=inkBox(ctx,text,fitted);
  ctx.font=`${fitted*SCALE}px "Great Vibes"`;
  ctx.fillStyle=INK;
  ctx.textAlign='center';
  ctx.textBaseline='alphabetic';
  ctx.fillText(text,(cx+dx)*SCALE,baseline*SCALE);
  return fitted;
}

function drawLeft(ctx,[x,baseline,maxWidth],text,size){
  const fitted=fitSize(ctx,text,size,maxWidth);
  const{width,dx}=inkBox(ctx,text,fitted);
  ctx.font=`${fitted*SCALE}px "Great Vibes"`;
  ctx.fillStyle=INK;
  ctx.textAlign='center';
  ctx.textBaseline='alphabetic';
  // inkBox mede em torno do centro: deslocar para a tinta começar em x.
  ctx.fillText(text,(x+width/2+dx)*SCALE,baseline*SCALE);
  return fitted;
}

function drawCover(ctx,img,w,h,focus,zoom=1){
  const scale=Math.max(w/img.width,h/img.height)*zoom;
  const dw=img.width*scale,dh=img.height*scale;
  const left=Math.min(Math.max(dw*focus[0]-w/2,0),Math.max(dw-w,0));
  const top=Math.min(Math.max(dh*focus[1]-h/2,0),Math.max(dh-h,0));
  ctx.drawImage(img,-left,-top,dw,dh);
}

async function fitPhoto(ctx,photoBuffer,cfg){
  const[x0,y0,x1,y1]=cfg.box.map(v=>v*SCALE);
  const w=x1-x0,h=y1-y0;
  const normalized=await sharp(photoBuffer).rotate().jpeg({quality:95}).toBuffer();
  const photo=await loadImage(normalized);
  const focus=cfg.focus||[0.5,0.5];

  const layer=createCanvas(w,h);
  const lctx=layer.getContext('2d');
  if(cfg.mode==='cover'){drawCover(lctx,photo,w,h,focus,cfg.zoom||1);ctx.save();ctx.beginPath();ctx.roundRect(x0,y0,w,h,(cfg.radius||3)*SCALE);ctx.clip();ctx.drawImage(layer,x0,y0);ctx.restore();return;}
  // Foto inteira sobre fundo desfocado dela mesma (contain+blur).
  lctx.save();
  lctx.filter=`blur(${7*SCALE}px) brightness(0.95)`;
  const pad=24*SCALE;
  const bg=createCanvas(w+pad*2,h+pad*2);
  drawCover(bg.getContext('2d'),photo,w+pad*2,h+pad*2,focus);
  lctx.drawImage(bg,-pad,-pad);
  lctx.restore();

  const contain=Math.min(w/photo.width,h/photo.height);
  const fw=Math.round(photo.width*contain),fh=Math.round(photo.height*contain);
  const fg=createCanvas(Math.min(w,fw),Math.min(h,fh));
  const fctx=fg.getContext('2d');
  fctx.drawImage(photo,0,0,fw,fh);
  const mask=createCanvas(fg.width,fg.height);
  const mctx=mask.getContext('2d');
  mctx.filter=`blur(${2*SCALE}px)`;
  mctx.fillStyle='#fff';
  mctx.fillRect(2*SCALE,2*SCALE,fg.width-4*SCALE,fg.height-4*SCALE);
  fctx.globalCompositeOperation='destination-in';
  fctx.drawImage(mask,0,0);
  lctx.drawImage(fg,Math.round((w-fg.width)/2),Math.round((h-fg.height)/2));

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0,y0,w,h,(cfg.radius||3)*SCALE);
  ctx.clip();
  ctx.drawImage(layer,x0,y0);
  ctx.restore();
}

async function loadBase(name){
  const b64=fs.readFileSync(path.join(process.cwd(),'assets','credencial',name+'.png.b64'),'utf8');
  return loadImage(Buffer.from(b64,'base64'));
}

function newSide(base){
  const canvas=createCanvas(base.width*SCALE,base.height*SCALE);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(base,0,0,canvas.width,canvas.height);
  return{canvas,ctx};
}

// PDF de 2 páginas (frente e verso), página paisagem na proporção do cartão.
function jpegsToPdf(pages){
  const pageW=612,pageH=Math.round(612*425/690);
  const objects=[];
  const kids=pages.map((_,i)=>`${3+i*2} 0 R`).join(' ');
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  pages.forEach((page,i)=>{
    const imgId=4+i*2,contentId=3+pages.length*2+i;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im${i} ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push({image:page});
  });
  pages.forEach((_,i)=>{
    objects.push({content:`q ${pageW} 0 0 ${pageH} 0 0 cm /Im${i} Do Q`});
  });
  const chunks=[];const offsets=[];let length=0;
  const push=buf=>{chunks.push(buf);length+=buf.length;};
  push(Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n','binary'));
  objects.forEach((body,i)=>{
    offsets[i]=length;
    push(Buffer.from(`${i+1} 0 obj\n`));
    if(body&&body.image){
      const{ jpeg,width,height }=body.image;
      push(Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`));
      push(jpeg);
      push(Buffer.from('\nendstream'));
    }else if(body&&body.content){
      push(Buffer.from(`<< /Length ${body.content.length} >>\nstream\n${body.content}\nendstream`));
    }else push(Buffer.from(body));
    push(Buffer.from('\nendobj\n'));
  });
  const xref=length;
  let tail=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(const off of offsets)tail+=String(off).padStart(10,'0')+' 00000 n \n';
  tail+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  push(Buffer.from(tail));
  return Buffer.concat(chunks);
}

export async function generateCredential({nameEl,nameElla,startDate,photoBuffer}){
  ensureFont();
  const cfg=CREDENTIAL_CONFIG;
  const{day,month,year}=parseDate(startDate);

  const frontBase=await loadBase('frente');
  const front=newSide(frontBase);
  if(photoBuffer?.length)await fitPhoto(front.ctx,photoBuffer,cfg.photo);
  drawLeft(front.ctx,cfg.nameEl,nameEl,cfg.sizes.names);
  drawLeft(front.ctx,cfg.nameElla,nameElla,cfg.sizes.nameElla);
  const parts=[[cfg.day,String(day)],[cfg.month,MESES[month-1]],[cfg.year,String(year)]];
  let dateSize=cfg.sizes.date;
  for(const[field,value]of parts)dateSize=Math.min(dateSize,fitSize(front.ctx,value,dateSize,field[2]));
  for(const[field,value]of parts)drawCentered(front.ctx,field,value,dateSize);

  const backBase=await loadBase('verso');
  const back=newSide(backBase);
  drawCentered(back.ctx,cfg.signEl,nameEl,cfg.sizes.signs);
  drawCentered(back.ctx,cfg.signElla,nameElla,cfg.sizes.signs);

  const frontJpeg=await front.canvas.encode('jpeg',92);
  const backJpeg=await back.canvas.encode('jpeg',92);
  const width=front.canvas.width,height=front.canvas.height;
  const pdf=jpegsToPdf([
    {jpeg:frontJpeg,width,height},
    {jpeg:backJpeg,width,height}
  ]);
  return{frontJpeg,backJpeg,pdf,width,height};
}
