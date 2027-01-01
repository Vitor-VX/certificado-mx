export function firstName(value){
  return value.trimStart().split(/\s/u)[0].replace(/[^\p{L}\p{M}'’\-]/gu,'');
}
export function formatDate(value){
  const digits=value.replace(/\D/g,'').slice(0,8);
  return [digits.slice(0,2),digits.slice(2,4),digits.slice(4,8)].filter(Boolean).join('/');
}
export function dateToISO(value){
  const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if(!match)return '';
  const [,dd,mm,yyyy]=match;
  const day=Number(dd),month=Number(mm),year=Number(yyyy);
  if(year<1000||month<1||month>12||day<1||day>31)return '';
  const date=new Date(Date.UTC(year,month-1,day));
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return '';
  return yyyy+'-'+mm+'-'+dd;
}
