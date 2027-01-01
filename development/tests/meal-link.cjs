'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto');
const C=require('../core.js');
const base='https://example.test/FiTTool/';
const link='#fit1=2027-03-15T12:15~M~test-id-123~K%C3%BCrbis+und+Tee~Suppe,250g,143,4,7,16,-,-,-,0.2,Karte,Portion+gesch%C3%A4tzt~Tee,200ml,0~143';

test('date, optional time, kcal, units and unknown values survive a meal link',()=>{
  const {date,category,time,analysis}=C.parseMealLink(link);
  assert.equal(date,'2027-03-15');assert.equal(category,'Mittagessen');assert.equal(time,'12:15');
  assert.equal(analysis.title,'Kürbis und Tee');assert.equal(analysis.analysisId,'test-id-123');
  assert.deepEqual(analysis.assumptions,['Portion geschätzt']);
  const [soup,tea]=analysis.items;
  assert.equal(soup.nutrients.fiber,null);assert.equal(soup.nutrients.salt,.2);
  assert.equal(soup.source.name,'Karte');assert.equal(soup.source.url,'');
  assert.equal(C.rescaleItem(soup,125).nutrients.kcal,71.5);
  assert.equal(tea.grams,null);assert.deepEqual(tea.consumedQuantity,{quantity:200,unit:'ml'});
  assert.equal(C.itemsTotals(analysis.items).kcal,143);
  for (const [i,c] of [...'FMASG'].entries()){
    const m=C.parseMealLink(link.replace('T12:15~M~','~'+c+'~'));
    assert.equal(m.category,C.CATEGORIES[i]);assert.equal(m.time,'');
  }
});
test('refuses incomplete links, incorrect totals and invalid fields',()=>{
  for(const [a,b] of [['03-15','02-30'],['12:15','24:01'],['~M~','~B~'],['test-id-123','!'],['250g','-1g'],
    ['250g','0g'],['250g','1oz'],['143,4','NaN,4'],['Tee,200ml,0~143','Tee,200ml,0'],['~143','~12'],
    ['K%C3%BCrbis','%xx'],['Suppe','%0A'],['Suppe','S'.repeat(201)],['#fit1=','#fit2=']]){
    assert.throws(()=>C.parseMealLink(link.replace(a,b)),a);
  }
  assert.throws(()=>C.parseMealLink(link+'a'.repeat(12000)));
});

// Run the actual built page's app script with an isolated, in-memory encrypted diary.
function app(hash='',store=new Map(),clipboard={}){
  const events={},nodes={},messages=[];
  const node=key=>nodes[key]||(nodes[key]={innerHTML:'',textContent:'',value:'',checked:false,style:{},dataset:{},
    focus(){},select(){},appendChild(el){messages.push(el.textContent);},remove(){},setAttribute(){},scrollIntoView(){},querySelector:node});
  const loc=new URL(base+hash);
  const doc={hidden:false,body:node('body'),activeElement:node('active'),querySelector:node,
    querySelectorAll:()=>[],addEventListener:(name,fn)=>events[name]=fn,createElement:()=>node('created')};
  const fixed=Date.parse('2027-03-15T11:00:00Z');
  class Clock extends Date{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}}
  const env={document:doc,navigator:{clipboard},console,crypto:crypto.webcrypto,
    TextEncoder,TextDecoder,Uint8Array,URL,Blob,btoa,atob,Date:Clock,
    location:loc,history:{state:null,replaceState(_,__,url){loc.href=new URL(url,loc).href;}},
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,innerWidth:390,matchMedia:()=>({matches:true}),
    addEventListener:(name,fn)=>events[name]=fn};
  env.window=env;
  const html=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
  const src=html.split('<script>')[1].split('</script>')[0];
  const anchor='  render();\n  if(storageProblem)';
  assert.ok(src.includes(anchor));
  const trace='  globalThis.testRead = () => JSON.stringify({mode,draft,kind:modal?.kind,entries:S?.entries,pending:!!pendingChat});\n';
  vm.runInNewContext(src.replace(anchor,trace+anchor),env);
  const state=()=>JSON.parse(env.testRead());
  const click=(action,extra={})=>events.click({target:{closest:()=>({dataset:{action,...extra}})}});
  async function submit(form,data){
    for(const [id,value] of Object.entries(data))node('#'+id).value=value;
    await events.submit({preventDefault(){},target:{closest:()=>({dataset:{form},querySelector:node})}});
  }
  async function save(){
    const d=state().draft;
    await submit('entry',{'entry-title':d.title,'entry-date':d.date,'entry-time':d.time,
      'entry-category':d.category,'entry-factor':String(d.portionFactor*100),
      'entry-notes':d.notes,'entry-assumptions':d.assumptions.join('\n')});
  }
  async function start(value){
    await submit('setup',{'new-password':value,'confirm-password':value});
    assert.equal(state().mode,'personal',messages.join(' / '));
  }
  const receive=value=>{loc.hash=value;events.hashchange();};
  const change=(id,value,files=[])=>events.change({target:{id,value,files,dataset:{}}});
  return {state,click,change,submit,start,save,receive,node,store,loc,messages,clipboard};
}
test('setup → copy → own diary → review → save → unlock, duplicate link is rejected',async()=>{
  const pass=crypto.randomUUID();
  let copy='';
  const a=app(link,new Map(),{writeText:async v=>{copy=v;}});
  assert.equal(a.loc.hash,'');assert.equal(a.store.size,0);
  assert.equal(a.state().mode,'setup');assert.equal(a.state().draft,null);
  assert.match(a.node('#chat-status').innerHTML,/Link kopieren/);
  assert.doesNotMatch(a.node('#chat-status').innerHTML,/Suppe|test-id-123/);
  await a.click('chat-copy');assert.equal(copy,base+link);
  await a.start(pass);
  assert.equal(a.state().kind,'editor');assert.equal(a.state().entries.length,0);
  assert.equal(a.state().draft.category,'Mittagessen');
  assert.match(a.node('#modal-root').innerHTML,/143 kcal/);
  assert.match(a.node('#modal-root').innerHTML,/Mahlzeit speichern/);
  await a.save();
  assert.equal(a.state().entries.length,1);assert.equal(a.state().draft,null);
  assert.equal(a.store.size,1);assert.doesNotMatch([...a.store.values()][0],/Suppe|test-id-123/);
  const b=app(link,a.store);
  assert.equal(b.loc.hash,'');assert.equal(b.state().mode,'locked');assert.ok(b.state().pending);
  assert.doesNotMatch(b.node('#app').innerHTML,/Suppe|test-id-123/);
  await b.submit('unlock',{'unlock-password':pass});
  assert.equal(b.state().entries.length,1);assert.equal(b.state().draft,null);
  assert.match(b.messages.at(-1),/schon in deinem Tagebuch/);
  const e=b.state().entries[0];assert.equal(e.date,'2027-03-15');assert.equal(e.category,'Mittagessen');
  assert.equal(e.items[1].consumedQuantity.unit,'ml');assert.equal(C.entryTotals(e).kcal,143);
});
test('locked launch retains a new link until unlock and does not overwrite a draft or enable the retired test area',async()=>{
  const pass=crypto.randomUUID(),a=app();
  await a.start(pass);const before=[...a.store.values()][0];
  const b=app(link,a.store);assert.ok(b.state().pending);
  await b.submit('unlock',{'unlock-password':pass});
  assert.equal(b.state().draft.title,'Kürbis und Tee');
  assert.equal(b.state().entries.length,0);assert.equal(before,[...a.store.values()][0]);
  b.receive(link.replace('test-id-123','other-test').replace('K%C3%BCrbis','Kohl'));
  assert.ok(b.state().pending);assert.equal(b.state().draft.title,'Kürbis und Tee');
  await b.click('close-modal');await b.click('discard-draft');
  await b.click('chat-review');assert.equal(b.state().draft.title,'Kohl und Tee');
  await b.click('close-modal');await b.click('discard-draft');
  await b.click('workspace',{workspace:'test'});b.receive(link);
  assert.equal(b.state().kind,'editor');assert.equal(b.state().pending,false);
  assert.equal(b.state().draft.category,'Mittagessen');
  assert.equal(before,[...a.store.values()][0]);
});
test('clipboard needs a tap, rejects other origins, supports manual paste and escapes text',async()=>{
  let reads=0;
  const a=app('',new Map(),{readText:async()=>{reads++;throw Error('denied');}});
  await a.start(crypto.randomUUID());
  assert.equal(reads,0);assert.match(a.node('#app').innerHTML,/Chat-Link einfügen/);
  await a.click('chat-paste');assert.equal(reads,1);assert.equal(a.state().kind,'chat-input');
  a.node('#chat-input').value='https://other.invalid/'+link;
  await a.click('chat-confirm');assert.equal(a.state().draft,null);
  a.node('#chat-input').value=base+link.replace('Suppe','%3Cb%3ESuppe%3C%2Fb%3E');
  await a.click('chat-confirm');assert.equal(a.state().kind,'editor');
  assert.match(a.node('#modal-root').innerHTML,/&lt;b&gt;Suppe/);
  assert.doesNotMatch(a.node('#modal-root').innerHTML,/<b>Suppe/);
  await a.click('close-modal');await a.click('discard-draft');
  a.node('#chat-input').value='';a.clipboard.readText=async()=>base+link;
  await a.click('chat-paste');assert.equal(a.state().draft.items.length,2);
  assert.equal(a.state().entries.length,0);
  await a.save();
  assert.equal(a.state().entries.length,1);
  a.clipboard.readText=async()=>JSON.stringify(C.parseMealLink(link).analysis);
  await a.click('chat-paste');assert.equal(a.state().draft,null);
  assert.match(a.node('#modal-root .dialog-error').textContent,/schon in deinem Tagebuch/);
});
test('private converter keeps nutrition data, escapes separators and omits photos, free notes and external addresses',()=>{
  const {makeLink}=require('../meal-link.cjs');
  const analysis=C.parseMealLink(link).analysis;
  analysis.items[0].name='Heiß + kalt, ~ 75% (groß)';
  analysis.items[0].source.url='https://example.test/secret';
  analysis.notes='PrivateMessage';
  const url=makeLink(JSON.stringify(analysis),'2027-03-16','Snack');
  assert.doesNotMatch(url,/secret|PrivateMessage|[()]/);
  const decoded=C.parseMealLink(new URL(url).hash);
  assert.equal(decoded.analysis.items[0].name,analysis.items[0].name);
  assert.deepEqual(C.itemsTotals(decoded.analysis.items),C.itemsTotals(analysis.items));
  assert.equal(decoded.date,'2027-03-16');
  assert.equal(decoded.category,'Snack');
});

function readStart(a){
  const html=a.node('#modal-root').innerHTML;
  const href=html.match(/data-action="chat-open" href="([^"]+)"/)?.[1];
  assert.ok(href&&href.length<2000,'A short web link should open the chat');
  const url=new URL(href);
  assert.equal(url.origin,'https://chatgpt.com');
  assert.equal(url.pathname,'/');
  assert.equal(url.hash,'');
  assert.match(html,/target="_blank" rel="noopener noreferrer"/);
  const prompt=url.searchParams.get('q');
  const prefix=prompt.match(/https:\/\/chrec-cmyk\.github\.io\/FiTTool\/#fit1=[^\s]+~/)?.[0];
  assert.ok(prefix);assert.match(prompt,/Fertig/);assert.match(prompt,/In FiTTool übernehmen/);
  return {prompt,prefix};
}

test('start from any slot, pass only slot metadata, paste a full Markdown response and confirm once',async()=>{
  let copied='',reads=0;
  const a=app('',new Map(),{writeText:async text=>{copied=text;},readText:async()=>{reads++;return copied;}});
  const password=crypto.randomUUID();
  await a.start(password);
  const initial=[...a.store.values()][0];
  for(const [i,category] of C.CATEGORIES.entries()){
    await a.click('add-category',{category});
    assert.equal(a.state().kind,'choose-entry');
    const {prompt,prefix}=readStart(a);
    assert.ok(prompt.includes(category));
    assert.ok(prefix.endsWith('2027-03-15T12:00~'+'FMASG'[i]+'~'+a.state().draft.id+'~'));
    await a.click('chat-open');
    assert.equal(copied,prompt);
    assert.equal(reads,0);
    assert.equal([...a.store.values()][0],initial);
    await a.click('close-modal');
  }
  await a.click('open-day',{date:'2027-03-13'});
  await a.click('add-category',{category:'Snack'});
  const before=readStart(a);
  await a.change('chat-category','Abendessen');
  const {prompt,prefix}=readStart(a);
  assert.ok(prefix.includes('#fit1=2027-03-13~A~'));
  assert.notEqual(before.prefix,prefix);
  await a.click('chat-start-copy');assert.equal(copied,prompt);
  assert.equal(readStart(a).prefix,prefix);
  const receipt=prefix+'Testessen~Testbrot,100g,265,8,2,54,-,-,-,1.2~Testsaft,125ml,55,-,-,12,-,-,-,-~320';
  copied='Ergebnis mit zwei Positionen\n\n[In FiTTool übernehmen]('+receipt+')';
  await a.click('chat-paste');
  assert.equal(a.state().kind,'editor');
  assert.equal(a.state().entries.length,0);
  assert.equal(a.state().draft.date,'2027-03-13');
  assert.equal(a.state().draft.time,'');
  assert.equal(a.state().draft.category,'Abendessen');
  assert.equal(C.itemsTotals(a.state().draft.items).kcal,320);
  assert.equal([...a.store.values()][0],initial);
  await a.save();
  assert.equal(a.state().entries.length,1);
  assert.match(a.node('#app').innerHTML,/320 kcal/);
  assert.match(a.node('#app').innerHTML,/Noch 1[.\s]680 kcal/);
  await a.click('add-category',{category:'Getränk'});
  const next=readStart(a);
  assert.doesNotMatch(next.prompt,/Testbrot|Testsaft|Testessen|password|localStorage|data:image/i);
  assert.ok(!next.prompt.includes(password));
  assert.ok(!next.prompt.includes(a.state().entries[0].analysisId));
  await a.click('chat-paste');
  assert.equal(a.state().entries.length,1);
  assert.match(a.node('#modal-root .dialog-error').textContent,/schon in deinem Tagebuch/);
});
test('a fresh diary keeps the category, denied clipboard permits manual copy, same-tab link opens preview',async()=>{
  const a=app();
  assert.equal(a.state().mode,'setup');
  assert.doesNotMatch(a.node('#app').innerHTML,/Beispielansicht|data-action="example"/);
  await a.start(crypto.randomUUID());
  await a.click('add-category',{category:'Getränk'});
  assert.equal(a.state().kind,'choose-entry');
  const {prefix}=readStart(a);
  assert.match(prefix,/~G~/);
  await a.click('chat-open');
  assert.equal(a.node('#chat-text-help').hidden,false);
  a.receive(new URL(prefix+'Wasser~Wasser,220ml,0~0').hash);
  assert.equal(a.loc.hash,'');assert.equal(a.state().kind,'editor');
  assert.equal(a.state().draft.category,'Getränk');
  assert.equal(a.state().entries.length,0);
  await a.click('close-modal');await a.click('discard-draft');
  assert.equal(a.state().entries.length,0);
  a.receive(link.replace('2027-03-15','2026-12-31'));
  assert.equal(a.state().draft,null);assert.match(a.messages.at(-1),/vor deinem Trackingstart/);
  assert.equal(a.state().entries.length,0);
});
test('direct file import uses the selected slot and ignores a file that finishes after lock',async()=>{
  const a=app();
  await a.start(crypto.randomUUID());
  await a.click('open-day',{date:'2027-03-05'});
  await a.click('add-category',{category:'Snack'});
  await a.click('chat-paste');
  const json=JSON.stringify(C.parseMealLink(link).analysis);
  await a.change('chat-json-file','',[{size:json.length,text:async()=>json}]);
  assert.equal(a.state().draft.date,'2027-03-05');
  assert.equal(a.state().draft.category,'Snack');
  assert.equal(a.state().entries.length,0);
  await a.click('close-modal');await a.click('discard-draft');
  await a.click('chat-paste');
  let done;
  const loading=a.change('chat-json-file','',[{size:json.length,text:()=>new Promise(resolve=>{done=resolve;})}]);
  await a.click('lock');done(json);await loading;
  assert.equal(a.state().mode,'locked');assert.equal(a.state().draft,null);
  assert.doesNotMatch(a.node('#app').innerHTML,/Suppe|test-id-123/);
});
test('only one complete and valid return link may be imported from a reply',async()=>{
  const a=app();await a.start(crypto.randomUUID());
  await a.click('chat-paste');
  for(const raw of ['[extern](https://other.invalid/'+link+')','A '+base+link+' B '+base+link,'[defekt]('+base+link.slice(0,-2)+')', 'https://bad.test@chrec-cmyk.github.io/FiTTool/'+link]){
    a.node('#chat-input').value=raw;
    await a.click('chat-confirm');
    assert.equal(a.state().draft,null);assert.equal(a.state().entries.length,0);
  }
  a.node('#chat-input').value='Hier ist dein Ergebnis:\n'+base+link;
  await a.click('chat-confirm');assert.equal(a.state().kind,'editor');
});
test('time filter, grouped meals and ordinary capture remain available',async()=>{
  const a=app();
  await a.start(crypto.randomUUID());a.receive(link);await a.save();
  assert.match(a.node('#app').innerHTML,/Kürbis und Tee/);
  await a.click('diary-view',{view:'timeline'});
  assert.match(a.node('#app').innerHTML,/12:15/);
  await a.change('timeline-category','Snack');
  assert.doesNotMatch(a.node('#app').innerHTML,/Kürbis und Tee/);
  await a.click('diary-view',{view:'meals'});
  assert.match(a.node('#app').innerHTML,/Kürbis und Tee/);
  for(const [action,kind] of [['entry-barcode','barcode'],['entry-text','capture-text'],['entry-label','capture-label'],['photo','photo'],['manual','editor']]){
    await a.click('add-category',{category:'Abendessen'});
    await a.click(action,{category:'Abendessen'});
    assert.equal(a.state().kind,kind);
    assert.equal(a.state().draft.category,'Abendessen');
    await a.click('close-modal');
    assert.equal(a.state().entries.length,1);
  }
});

test('a fresh photo can use the chat path, preserving its slot without sending an attachment',async()=>{
  const a=app();await a.start(crypto.randomUUID());
  await a.click('photo',{category:'Frühstück'});
  assert.match(a.node('#modal-root').innerHTML,/data-action="photo-chat"/);
  await a.click('photo-chat');
  const {prompt,prefix}=readStart(a);
  assert.match(prefix,/~F~/);assert.doesNotMatch(prompt,/data:image/);
  const receipt=prefix+'Obst~Apfel,130g,70~70';
  a.clipboard.readText=async()=>'```text\n'+receipt+'\n```';
  await a.click('chat-paste');
  assert.equal(a.state().draft.title,'Obst');assert.equal(a.state().entries.length,0);
});
