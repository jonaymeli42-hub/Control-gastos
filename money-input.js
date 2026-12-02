export function parseMoneyCents(value){
 const raw=String(value??'').trim();
 if(!/^\d+(?:[,.]\d{1,2})?$/.test(raw))return null;
 const [whole,fraction='']=raw.replace(',','.').split('.');
 const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return Number.isSafeInteger(cents)&&cents>0?cents:null;
}
