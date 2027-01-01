'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const base=path.resolve(__dirname,'..');

async function makeApp(){
  const handlers={},nodes={},stored=new Map(),urls=[];
  const node=key=>nodes[key]||(nodes[key]={innerHTML:'',textContent:'',value:'',checked:false,style:{},dataset:{},
    focus(){},select(){},appendChild(){},remove(){},setAttribute(){},scrollIntoView(){}});
  const doc={hidden:false,body:node('body'),activeElement:node('active'),querySelector:node,
    querySelectorAll:()=>[],addEventListener:(name,fn)=>handlers[name]=fn,createElement:()=>node('created')};
  const URLMock={createObjectURL:()=>{const v='blob:fixture-'+urls.length;urls.push(v);return v;},revokeObjectURL(){}};
  const sandbox={document:doc,navigator:{standalone:false},console,
    crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,Uint8Array,URL:URLMock,Blob,btoa,atob,
    setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,
    localStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)}};
  sandbox.window=sandbox;sandbox.innerWidth=390;sandbox.matchMedia=()=>({matches:true});sandbox.addEventListener=()=>{};
  const ctx=vm.createContext(sandbox);
  for(const name of ['core.js','vault.js','foods.js','intake.js','../barcode.js'])
    vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),ctx);
  let scanned=0,lookups=0;
  sandbox.FitBarcode={...sandbox.FitBarcode,scanPhotoDetailed:async()=>{scanned++;return {code:'4006381333931',method:'printed-and-bars'};}};
  sandbox.FitBarcode.lookup=async code=>{
    lookups++;assert.equal(code,'4006381333931');
    return {code,name:'Produkt aus Foto',brand:'Testmarke',packaging:'500 g',unit:'g',
      nutrients:{kcal:250,protein:10,carbs:30,fat:12,sugar:0,fiber:null,saturatedFat:null,salt:null},
      warnings:[],sourceURL:'https://world.openfoodfacts.org/product/'+code};
  };
  const src=fs.readFileSync(path.join(base,'app.js'),'utf8')
    .replace('/* __DASHBOARD__ */',fs.readFileSync(path.join(base,'dashboard.part.js'),'utf8'))
    .replace('/* __CAPTURE__ */',fs.readFileSync(path.join(base,'capture.part.js'),'utf8'));
  const anchor='  render();\n  if(storageProblem)';
  assert.ok(src.includes(anchor));
  vm.runInContext(src.replace(anchor,`  globalThis.qa={state:()=>JSON.stringify(S),draft:()=>JSON.stringify(draft),modal:()=>modal?.kind,barcode:()=>barcodeState,render:()=>renderModal()};\n`+anchor),ctx);
  async function click(action,extra={}){await handlers.click({target:{closest:()=>({dataset:{action,...extra}})}});}
  async function change(id,file){const el=node('#'+id);el.id=id;el.files=file?[file]:[];await handlers.change({target:el});}
  async function input(id,value){const el=node('#'+id);el.id=id;el.value=String(value);handlers.input({target:el});}
  const pw=require('node:crypto').randomUUID();
  node('#new-password').value=node('#confirm-password').value=pw;
  await handlers.submit({preventDefault(){},target:{closest:()=>({dataset:{form:'setup'},querySelector:node})}});
  assert.equal(JSON.parse(sandbox.qa.state()).dataset,'personal');
  return {sandbox,node,click,change,input,qa:sandbox.qa,stats:()=>({scanned,lookups}),html:()=>node('#modal-root').innerHTML};
}

test('photo preview requires an explicit process click, lookup shows grams, saves once',async()=>{
  const a=await makeApp();
  const baseline=JSON.parse(a.qa.state()).entries.length;
  await a.click('entry-barcode',{category:'Frühstück'});
  assert.equal(a.qa.modal(),'barcode');
  assert.match(a.html(),/Foto verarbeiten/);
  const photo=new Blob(['fixture-image'],{type:'image/jpeg'});
  await a.change('barcode-camera',photo);
  assert.equal(a.stats().scanned,0);
  assert.equal(a.stats().lookups,0);
  assert.match(a.html(),/blob:fixture-/);
  assert.match(a.html(),/Foto verarbeiten/);
  await a.click('barcode-process');
  assert.equal(a.stats().scanned,1);
  assert.equal(a.stats().lookups,1);
  assert.match(a.html(),/Produkt aus Foto/);
  assert.match(a.html(),/Aufdruck und Strichcode stimmen überein/);
  assert.match(a.html(),/Verzehrte Menge \(g\)/);
  // The headless DOM mock does not parse input markup into nodes, unlike a browser.
  a.node('#barcode-code').value='4006381333931';
  await a.input('barcode-quantity','80');
  assert.match(a.node('#barcode-portion-preview').innerHTML,/200/);
  a.node('#barcode-confirm').checked=true;
  await a.click('barcode-save');
  const state=JSON.parse(a.qa.state());
  assert.equal(state.entries.length,baseline+1);
  const added=state.entries.find(e=>e.title==='Produkt aus Foto');
  assert.ok(added);
  assert.equal(added.category,'Frühstück');
  assert.equal(added.items[0].nutrients.kcal,200);
  assert.equal(added.items[0].nutrients.protein,8);
  assert.equal(added.items[0].nutrients.sugar,0);
  assert.equal(added.items[0].nutrients.fiber,null);
  assert.equal(a.qa.modal(),undefined);
});
