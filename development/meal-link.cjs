'use strict';
// Local converter for a single analysis. Read from stdin so food is not a CLI argument.
const C=require('./core.js');
const encode=s=>encodeURIComponent(s).replace(/~/g,'%7E').replace(/%20/g,'+')
  .replace(/[!'()*]/g, c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const decimal=n=>n==null?'-':String(Number(n.toFixed(6)));
function makeLink(json,date,category,time=''){
  const meal=C.parseAnalysis(json);
  const code='FMASG'[C.CATEGORIES.indexOf(category)];
  if(!code||!C.validDate(date))throw Error('Gültiges Datum und Mahlzeitenart erforderlich.');
  const fields=[date+(time?'T'+time:''),code,meal.analysisId,encode(meal.title)];
  for(const item of meal.items){
    const q=item.consumedQuantity??(item.grams?{quantity:item.grams,unit:'g'}:{quantity:1,unit:'portion'});
    if(item.nutrients.kcal===null)throw Error('Jede Position braucht einen Kalorienwert.');
    const values=C.NUTRIENTS.map(k=>decimal(item.nutrients[k]));
    if(item.source.name||item.assumptions.length){
      values.push(encode(item.source.name));
      if(item.assumptions.length)values.push(encode(item.assumptions.join(' ')));
    }else{
      while(values.at(-1)==='-')values.pop();
    }
    fields.push([encode(item.name),decimal(q.quantity)+(q.unit==='portion'?'p':q.unit),...values].join(','));
  }
  fields.push(Math.round(C.itemsTotals(meal.items).kcal));
  const hash='#fit1='+fields.join('~');
  const decoded=C.parseMealLink(hash);
  if(decoded.analysis.items.length!==meal.items.length||decoded.analysis.analysisId!==meal.analysisId||
      decoded.date!==date||decoded.category!==category||decoded.time!==time)throw Error('Übernahmelink konnte nicht geprüft werden.');
  return 'https://chrec-cmyk.github.io/FiTTool/'+hash;
}
module.exports={makeLink};
if(require.main===module){
  const [date,category,time]=process.argv.slice(2);
  try {console.log(makeLink(require('node:fs').readFileSync(0,'utf8'),date,category,time));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
