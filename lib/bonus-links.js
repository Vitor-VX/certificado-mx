const root='https://pub-4444ff5d5cbd4cf78d2b06626fb0e7eb.r2.dev/acta-noviazgo/bonos/';

const items=[
  ['Tarjeta de dedicatoria','BONUS_DEDICATORIA_URL','tarjeta-dedicatoria.png'],
  ['Fondo romántico Tú y yo','BONUS_FONDO_URL','tu-y-yo.png'],
  ['Feliz aniversario','BONUS_ANIVERSARIO_URL','tarjeta-aniversario.png'],
  ['Kit de acabado (PDF)','BONUS_ACABADO_URL','bonos-acta-noviazgo.pdf']
];

export function getBonusLinks(){
  return items.map(([title,key,file])=>({title,url:process.env[key]?.trim()||root+file}));
}
