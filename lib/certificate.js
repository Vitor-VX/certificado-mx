import fs from 'node:fs';
import path from 'node:path';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import sharp from 'sharp';

// Porta fiel da automação local calibrada e aprovada modelo a modelo em
// 01/01/2027 (workspace/certificado-amor-mx/automatizacao-local). Coordenadas
// na base 864x1152; render em escala 3 = 2592x3456 para impressão.
const SCALE=3;
const INK='rgb(43,33,24)';
const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

export const CERTIFICATE_MODELS={
  1:{name:'Granate clásico',file:'modelo-1.png',
    names:[432,545,500],city:[272,648,205],day:[485,648],month:[574,648],year:[678,648],
    dateWidths:{day:38,month:102,year:52},
    photo:{shape:'oval',box:[176,716,306,864],focus:[0.5,0.71],mode:'contain_blur'},
    signEl:[242,982,205],signElla:[622,982,205],sizes:{names:36,city:30,date:29,signs:40}},
  2:{name:'Jardín esmeralda',file:'modelo-2.png',
    names:[431,534,500],city:[268,631,225],day:[488,631],month:[592,631],year:[702,631],
    dateWidths:{day:38,month:108,year:46},
    photo:{shape:'oval',box:[168,714,336,924],zoomOval:1.18,focus:[0.5,0.5],mode:'contain_blur'},
    signEl:[236,1009,205],signElla:[628,1009,205],sizes:{names:33,city:28,date:27,signs:40}},
  3:{name:'Azul ceremonial',file:'modelo-3.png',
    names:[432,514,500],city:[268,612,240],day:[482,612],month:[590,612],year:[702,612],
    dateWidths:{day:36,month:118,year:46},
    photo:{shape:'rect',box:[138,670,399,916],radius:4,focus:[0.5,0.5],mode:'contain_blur'},
    signEl:[238,1004,200],signElla:[626,1004,200],sizes:{names:35,city:28,date:28,signs:40}},
  4:{name:'Herencia ornamental',file:'modelo-4.png',
    names:[432,514,500],city:[264,618,240],day:[490,618],month:[596,618],year:[705,618],
    dateWidths:{day:36,month:112,year:42},
    photo:{shape:'rect',box:[128,683,408,929],radius:2,focus:[0.5,0.46],mode:'contain_blur'},
    signEl:[248,1006,190],signElla:[615,1006,190],sizes:{names:35,city:28,date:28,signs:40}}
};

let fontReady=false;
function ensureFont(){
  if(fontReady)return;
  // Assets binários vão em base64 no repo (push via conector é só texto).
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

function titleCaseCity(city){
  const value=String(city||'').trim();
  if(value!==value.toUpperCase())return value;
  return value.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
}

// Largura real da tinta (floreios da Great Vibes passam do avanço nominal).
// actualBoundingBoxLeft/Right são relativos ao ponto de alinhamento: medir
// com textAlign 'center' (o mesmo do desenho), senão o dx sai deslocado de
// meia largura do texto — foi o bug do nome ~81px à esquerda no 1º campo,
// medido ainda com o 'start' padrão do canvas.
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

function drawCentered(ctx,cx,baseline,text,size,maxWidth){
  const fitted=fitSize(ctx,text,size,maxWidth);
  const{dx}=inkBox(ctx,text,fitted);
  ctx.font=`${fitted*SCALE}px "Great Vibes"`;
  ctx.fillStyle=INK;
  ctx.textAlign='center';
  ctx.textBaseline='alphabetic';
  ctx.fillText(text,(cx+dx)*SCALE,baseline*SCALE);
  return fitted;
}

function drawCover(ctx,img,w,h,focus){
  const scale=Math.max(w/img.width,h/img.height);
  const dw=img.width*scale,dh=img.height*scale;
  const left=Math.min(Math.max(dw*focus[0]-w/2,0),Math.max(dw-w,0));
  const top=Math.min(Math.max(dh*focus[1]-h/2,0),Math.max(dh-h,0));
  ctx.drawImage(img,-left,-top,dw,dh);
}

async function fitPhoto(ctx,photoBuffer,cfg){
  const[x0,y0,x1,y1]=cfg.box.map(v=>v*SCALE);
  const w=x1-x0,h=y1-y0;
  // sharp aplica a orientação EXIF (foto de celular) antes do canvas.
  const normalized=await sharp(photoBuffer).rotate().jpeg({quality:95}).toBuffer();
  const photo=await loadImage(normalized);
  const focus=cfg.focus||[0.5,0.5];

  const layer=createCanvas(w,h);
  const lctx=layer.getContext('2d');
  if(cfg.shape==='oval'||cfg.mode==='contain_blur'){
    // Foto inteira (nenhum rosto cortado) sobre fundo desfocado dela mesma.
    lctx.save();
    lctx.filter=`blur(${7*SCALE}px) brightness(0.95)`;
    const pad=24*SCALE;
    const bg=createCanvas(w+pad*2,h+pad*2);
    drawCover(bg.getContext('2d'),photo,w+pad*2,h+pad*2,focus);
    lctx.drawImage(bg,-pad,-pad);
    lctx.restore();

    const contain=Math.min(w/photo.width,h/photo.height);
    const cover=Math.max(w/photo.width,h/photo.height);
    let scale=contain;
    if(cfg.shape==='oval'){
      let zoom=cfg.zoomOval||1;
      if(photo.width/photo.height<w/h)zoom=Math.min(zoom,1.06);
      scale=Math.min(contain*zoom,cover);
    }
    const fw=Math.round(photo.width*scale),fh=Math.round(photo.height*scale);
    const fg=createCanvas(Math.min(w,fw),Math.min(h,fh));
    const fctx=fg.getContext('2d');
    const cx=fw*focus[0],cy=fh*focus[1];
    const left=Math.min(Math.max(Math.round(cx-w/2),0),Math.max(fw-w,0));
    const top=Math.min(Math.max(Math.round(cy-h/2),0),Math.max(fh-h,0));
    fctx.drawImage(photo,-left,-top,fw,fh);
    // Borda do primeiro plano suavizada, como na lógica aprovada.
    const mask=createCanvas(fg.width,fg.height);
    const mctx=mask.getContext('2d');
    mctx.filter=`blur(${2*SCALE}px)`;
    mctx.fillStyle='#fff';
    mctx.fillRect(2*SCALE,2*SCALE,fg.width-4*SCALE,fg.height-4*SCALE);
    fctx.globalCompositeOperation='destination-in';
    fctx.drawImage(mask,0,0);
    lctx.drawImage(fg,Math.round((w-fg.width)/2),Math.round((h-fg.height)/2));
  }else{
    drawCover(lctx,photo,w,h,focus);
  }

  ctx.save();
  ctx.beginPath();
  if(cfg.shape==='oval')ctx.ellipse(x0+w/2,y0+h/2,w/2,h/2,0,0,Math.PI*2);
  else ctx.roundRect(x0,y0,w,h,(cfg.radius||4)*SCALE);
  ctx.clip();
  ctx.drawImage(layer,x0,y0);
  ctx.restore();
}

// PDF de uma página com o JPEG do certificado em página cheia (612x816pt,
// mesma proporção 3:4 do certificado).
export function jpegToPdf(jpeg,width,height){
  const pageW=612,pageH=816;
  const content=`q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
    null, // imagem
    null  // conteúdo
  ];
  const chunks=[];const offsets=[];let length=0;
  const push=buf=>{chunks.push(buf);length+=buf.length;};
  push(Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n','binary'));
  objects.forEach((body,i)=>{
    offsets[i]=length;
    push(Buffer.from(`${i+1} 0 obj\n`));
    if(i===3){
      push(Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`));
      push(jpeg);
      push(Buffer.from('\nendstream'));
    }else if(i===4){
      push(Buffer.from(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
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

export async function generateCertificate({model,nameEl,nameElla,city,startDate,photoBuffer}){
  const cfg=CERTIFICATE_MODELS[Number(model)];
  if(!cfg)throw Error('Modelo inválido: '+model);
  ensureFont();
  const baseB64=fs.readFileSync(path.join(process.cwd(),'assets','certificados',cfg.file+'.b64'),'utf8');
  const base=await loadImage(Buffer.from(baseB64,'base64'));
  const canvas=createCanvas(base.width*SCALE,base.height*SCALE);
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(base,0,0,canvas.width,canvas.height);
  if(photoBuffer?.length)await fitPhoto(ctx,photoBuffer,cfg.photo);

  const sizes=cfg.sizes;
  drawCentered(ctx,cfg.names[0],cfg.names[1],`${nameEl} & ${nameElla}`,sizes.names,cfg.names[2]);
  drawCentered(ctx,cfg.city[0],cfg.city[1],titleCaseCity(city),sizes.city,cfg.city[2]);
  const{day,month,year}=parseDate(startDate);
  const parts=[['day',String(day)],['month',MESES[month-1]],['year',String(year)]];
  let dateSize=sizes.date;
  for(const[key,value]of parts)dateSize=Math.min(dateSize,fitSize(ctx,value,dateSize,cfg.dateWidths[key]));
  for(const[key,value]of parts)drawCentered(ctx,cfg[key][0],cfg[key][1],value,dateSize,cfg.dateWidths[key]);
  drawCentered(ctx,cfg.signEl[0],cfg.signEl[1],nameEl,sizes.signs,cfg.signEl[2]);
  drawCentered(ctx,cfg.signElla[0],cfg.signElla[1],nameElla,sizes.signs,cfg.signElla[2]);

  const jpeg=await canvas.encode('jpeg',92);
  return{model:Number(model),modelName:cfg.name,jpeg,pdf:jpegToPdf(jpeg,canvas.width,canvas.height),width:canvas.width,height:canvas.height};
}
