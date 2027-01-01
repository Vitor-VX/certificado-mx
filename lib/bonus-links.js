const root='https://pub-4444ff5d5cbd4cf78d2b06626fb0e7eb.r2.dev/acta-noviazgo/bonos/';

// basic=true: bônus incluído também no plano Básico (Kit de acabado +
// Credencial de pareja). Completo recebe todos os cinco.
const items=[
  ['Tarjeta de dedicatoria','BONUS_DEDICATORIA_URL','tarjeta-dedicatoria.png',false],
  ['Fondo romántico Tú y yo','BONUS_FONDO_URL','tu-y-yo.png',false],
  ['Feliz aniversario','BONUS_ANIVERSARIO_URL','tarjeta-aniversario.png',false],
  ['Kit de acabado (PDF)','BONUS_ACABADO_URL','bonos-acta-noviazgo.pdf',true],
  ['Credencial de pareja / ID de enamorados','BONUS_CREDENCIAL_URL','credencial-pareja.jpg',true]
];

export function getBonusLinks(plan){
  const selected=plan==='completo'?items:items.filter(([, , ,basic])=>basic);
  return selected.map(([title,key,file])=>({title,url:process.env[key]?.trim()||root+file}));
}
