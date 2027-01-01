import sharp from 'sharp';
import {generateCertificate} from '../../../lib/certificate';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const MAX_PHOTO=10*1024*1024;
const TYPES=new Set(['image/jpeg','image/png','image/webp']);

function clean(value,max){
  return String(value||'').trim().replace(/\s+/g,' ').slice(0,max);
}

function watermarkSvg(width,height){
  const rows=[];
  for(let y=-height;y<height*2;y+=150){
    for(let x=-width;x<width*2;x+=360){
      rows.push(`<text x="${x}" y="${y}" transform="rotate(-28 ${x} ${y})">VISTA PREVIA</text>`);
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <style>
      text{font-family:Arial,Helvetica,sans-serif;font-size:54px;font-weight:800;letter-spacing:6px;fill:rgba(113,38,56,.34);stroke:rgba(255,250,242,.42);stroke-width:1.4px}
    </style>
    ${rows.join('')}
  </svg>`);
}

export async function POST(request){
  try{
    const form=await request.formData();
    const model=Number(form.get('model'));
    const nameEl=clean(form.get('nameEl'),60);
    const nameElla=clean(form.get('nameElla'),60);
    const city=clean(form.get('city'),80);
    const startDate=clean(form.get('startDate'),10);
    const photo=form.get('photo');

    if(![1,2,3,4].includes(model)||!nameEl||!nameElla||!city||!/^\d{4}-\d{2}-\d{2}$/.test(startDate)){
      return Response.json({error:'Datos incompletos para la vista previa.'},{status:400});
    }
    if(!photo||typeof photo.arrayBuffer!=='function'||!TYPES.has(photo.type)||photo.size>MAX_PHOTO){
      return Response.json({error:'Foto inválida para la vista previa.'},{status:400});
    }

    const photoBuffer=Buffer.from(await photo.arrayBuffer());
    const certificate=await generateCertificate({model,nameEl,nameElla,city,startDate,photoBuffer});
    const width=720;
    const height=960;
    const preview=await sharp(certificate.jpeg)
      .resize(width,height,{fit:'fill'})
      .composite([{input:watermarkSvg(width,height),top:0,left:0}])
      .jpeg({quality:72,mozjpeg:true})
      .toBuffer();

    return new Response(preview,{
      headers:{
        'Content-Type':'image/jpeg',
        'Cache-Control':'no-store, max-age=0',
        'Content-Disposition':'inline; filename="vista-previa.jpg"'
      }
    });
  }catch(error){
    console.error('preview_error',error);
    return Response.json({error:'No se pudo generar la vista previa.'},{status:500});
  }
}
