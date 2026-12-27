'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../../barcode.js');
const barcode = globalThis.FitBarcode;

test('EAN-13, EAN-8, UPC-A and leading zero are accepted', () => {
  assert.equal(barcode.normalizeCode('4006381333931'), '4006381333931');
  assert.equal(barcode.normalizeCode('96385074'), '96385074');
  assert.equal(barcode.normalizeCode('036000291452'), '036000291452');
  assert.equal(barcode.sameCode('036000291452', '0036000291452'), true);
});
test('incorrect check digit, nonnumeric and unsupported lengths are rejected', () => {
  for (const input of ['4006381333932', '1234567890123', '1234567', 'foo', '0000000000']) {
    assert.throws(() => barcode.normalizeCode(input));
  }
});
test('Open Food Facts sample maps missing values to unknown rather than zero', () => {
  const product = barcode.parseProduct({
    status: 1,
    product: {
      code: '4006381333931', product_name: 'Beispielprodukt', brands: 'Test',
      nutrition_data_per: '100g',
      nutriments: {'energy-kcal_100g':250, proteins_100g:10,
        fat_100g:12, carbohydrates_100g:20, sugars_100g:0}
    }
  }, '4006381333931');
  assert.equal(product.unit, 'g');
  assert.equal(product.nutrients.kcal, 250);
  assert.equal(product.nutrients.protein, 10);
  assert.equal(product.nutrients.sugar, 0);
  assert.equal(product.nutrients.fiber, null);
  assert.equal(product.nutrients.kcal * 80 / 100, 200);
});
test('no product, wrong barcode and kJ conversion', () => {
  assert.equal(barcode.parseProduct({status:0}, '4006381333931'), null);
  assert.throws(() => barcode.parseProduct({status:1,product:{code:'96385074'}},'4006381333931'));
  const product=barcode.parseProduct({status:1,product:{code:'4006381333931',product_name:'Getränk',product_quantity_unit:'ml',nutriments:{'energy-kj_100g':418.4}}},'4006381333931');
  assert.equal(product.unit,'ml');
  assert.ok(Math.abs(product.nutrients.kcal-100)<1e-8);
});

test('native barcode photo decoding is available with one deliberate scan call', async () => {
  const priorDetector=globalThis.BarcodeDetector, priorBitmap=globalThis.createImageBitmap;
  let calls=0;
  try {
    globalThis.BarcodeDetector=class {
      static async getSupportedFormats(){return ['ean_13','ean_8','upc_a'];}
      async detect(bitmap){calls++;assert.ok(bitmap);return [{rawValue:'4006381333931'}];}
    };
    globalThis.createImageBitmap=async file=>({file,close(){}});
    const result=await barcode.scanPhoto(new Blob(['fixture'],{type:'image/png'}));
    assert.equal(result,'4006381333931');
    assert.equal(calls,1);
  } finally {globalThis.BarcodeDetector=priorDetector;globalThis.createImageBitmap=priorBitmap;}
});
test('Quagga2 fallback decodes a real image-like browser blob via a stubbed reader', async () => {
  const oldDetector=globalThis.BarcodeDetector,oldQuagga=globalThis.Quagga;
  let reads=0;
  try {
    globalThis.BarcodeDetector=undefined;
    globalThis.Quagga={decodeSingle(config,callback){
      reads++;assert.equal(config.numOfWorkers,0);
      assert.ok(config.src.startsWith('blob:'));
      callback({codeResult:{code:'96385074'}});
    }};
    assert.equal(await barcode.scanPhoto(new Blob(['image'],{type:'image/jpeg'})),'96385074');
    assert.equal(reads,1);
  } finally {globalThis.BarcodeDetector=oldDetector;globalThis.Quagga=oldQuagga;}
});
test('mocked online lookup identifies product and preserves unknown nutrients', async () => {
  const priorFetch=globalThis.fetch;
  try {
    globalThis.fetch=async (url,options)=>{
      assert.match(url,/world\.openfoodfacts\.org\/api\/v2\/product\/4006381333931\.json/);
      assert.equal(options.credentials,'omit');
      return {ok:true,status:200,async text(){return JSON.stringify({
        status:1,product:{code:'4006381333931',product_name_de:'Testprodukt',
          ingredients_text_de:'Hafer, Wasser',allergens:'en:gluten',
          nutriments:{'energy-kcal_100g':250,proteins_100g:10,sugars_100g:0}}
      });}};
    };
    const product=await barcode.lookup('4006381333931');
    assert.equal(product.name,'Testprodukt');
    assert.equal(product.ingredients,'Hafer, Wasser');
    assert.equal(product.nutrients.kcal,250);
    assert.equal(product.nutrients.fat,null);
    assert.equal(product.nutrients.sugar,0);
  } finally {globalThis.fetch=priorFetch;}
});

test('printed numbers above and below barcode are accepted only with valid checksums',()=>{
  assert.deepEqual(barcode.extractPrintedCodes('EAN 4006381333931'),['4006381333931']);
  assert.deepEqual(barcode.extractPrintedCodes('4 006381 333931'),['4006381333931']);
  assert.deepEqual(barcode.extractPrintedCodes('9638 5074'),['96385074']);
  assert.deepEqual(barcode.extractPrintedCodes('0 36000 29145 2'),['036000291452']);
  assert.deepEqual(barcode.extractPrintedCodes('4 006381 333932'),[]);
  assert.deepEqual(barcode.extractPrintedCodes('Zutaten: 100g 3.5g 2026'),[]);
});
test('local OCR fallback reads printed EAN from photo when line detection fails',async()=>{
  const previous={BarcodeDetector:globalThis.BarcodeDetector,Quagga:globalThis.Quagga,Tesseract:globalThis.Tesseract};
  let calls=0;
  try{
    globalThis.BarcodeDetector=undefined;
    globalThis.Quagga={decodeSingle(_settings,cb){cb(null);}};
    globalThis.Tesseract={
      PSM:{SPARSE_TEXT:11,SINGLE_LINE:7},
      async createWorker(){
        return {
          async setParameters(params){assert.match(params.tessedit_char_whitelist,/0123456789/);},
          async recognize(){calls++;return {data:{text:'4 006381 333931'}};},
          async terminate(){}
        };
      }
    };
    const result=await barcode.scanPhoto(new Blob(['photo'],{type:'image/jpeg'}));
    assert.equal(result,'4006381333931');
    assert.equal(calls,1);
  }finally{Object.assign(globalThis,previous);}
});
test('printed-code OCR does not silently pick between two valid different numbers',async()=>{
  const before=globalThis.Tesseract;
  try{
    globalThis.Tesseract={PSM:{SPARSE_TEXT:11},async createWorker(){
      return {async setParameters(){},async recognize(){return {data:{text:'4006381333931\n96385074'}};},async terminate(){}};
    }};
    await assert.rejects(()=>barcode.recognizePrintedNumber(new Blob(['photo'],{type:'image/jpeg'})),/Mehrere gültige Nummern/);
  }finally{globalThis.Tesseract=before;}
});


test('printed digits are always read even when the native scanner succeeds', async () => {
  const previous={BarcodeDetector:globalThis.BarcodeDetector,createImageBitmap:globalThis.createImageBitmap,Tesseract:globalThis.Tesseract};
  let calls=0;
  try {
    globalThis.BarcodeDetector=class {static async getSupportedFormats(){return ['ean_13'];} async detect(){return [{rawValue:'4006381333931'}];}};
    globalThis.createImageBitmap=async()=>({close(){}});
    globalThis.Tesseract={async createWorker(){return {async setParameters(){},async recognize(){calls++;return {data:{text:'4 006381 333931'}};},async terminate(){}};}};
    assert.deepEqual(await barcode.scanPhotoDetailed(new Blob(['photo'],{type:'image/png'})),{code:'4006381333931',method:'printed-and-bars'});
    assert.equal(calls,1);
    globalThis.Tesseract={async createWorker(){return {async setParameters(){},async recognize(){return {data:{text:'96385074'}};},async terminate(){}};}};
    await assert.rejects(()=>barcode.scanPhotoDetailed(new Blob(['photo'],{type:'image/png'})),/stimmen nicht überein/);
  }finally{Object.assign(globalThis,previous);}
});
test('code resolution labels fallback and refuses mismatches',()=>{
  assert.deepEqual(barcode.selectPhotoCode('036000291452','0036000291452'),{code:'036000291452',method:'printed-and-bars'});
  assert.deepEqual(barcode.selectPhotoCode('96385074',null),{code:'96385074',method:'printed'});
  assert.deepEqual(barcode.selectPhotoCode(null,'96385074'),{code:'96385074',method:'bars'});
  assert.throws(()=>barcode.selectPhotoCode('96385074','4006381333931'),/stimmen nicht überein/);
  assert.throws(()=>barcode.selectPhotoCode(null,null),/sicher erkannt/);
  assert.deepEqual(barcode.extractPrintedCodes('Charge 1000 Packung 123456789'),[]);
});

test('published CSP allows local scanner resources and only the intended external product endpoint',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const base=path.resolve(__dirname,'../..');
  const shell=fs.readFileSync(path.join(base,'development/shell.html'),'utf8');
  assert.match(shell,/connect-src 'self' blob: https:\/\/world\.openfoodfacts\.org\/api\/v2\/product\/;/);
  assert.match(shell,/script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; worker-src 'self';/);
  const script=fs.readFileSync(path.join(base,'barcode.js'),'utf8');
  assert.doesNotMatch(script,/cdn\.jsdelivr\.net|unpkg\.com/);
  for(const name of ['quagga.min.js','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata.gz'])
    assert.ok(fs.statSync(path.join(base,'vendor/barcode',name)).size>1000,name);
});
