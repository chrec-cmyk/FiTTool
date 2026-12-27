
/* FiTTool 0.8 – local printed-number and barcode decoding, product lookup, and quantity entry.
 * Photo stays in the browser; requests to Open Food Facts contain only the barcode.
 * OCR and Quagga are pinned, same-origin assets; no photo is sent off-device.
 */
(function(root){
  'use strict';
  const assetBase=typeof document!=='undefined'&&document.currentScript?.src
    ?new URL('./vendor/barcode/',document.currentScript.src):null;
  const asset=name=>{if(!assetBase)throw Error('Lokale Barcode-Bibliothek nicht verfügbar.');return new URL(name,assetBase).href;};
  const NUTRIENTS={kcal:'energy-kcal',protein:'proteins',fat:'fat',carbs:'carbohydrates',fiber:'fiber',sugar:'sugars',saturatedFat:'saturated-fat',salt:'salt'};
  let libraryPromise=null;
  function normalizeCode(value){
    const code=String(value==null?'':value).replace(/[\s-]/g,'');
    if(!/^(?:\d{8}|\d{12}|\d{13})$/.test(code)) throw Error('Bitte eine gültige EAN-8-, UPC-A- oder EAN-13-Nummer eingeben (8, 12 oder 13 Ziffern).');
    const digits=code.length===12?'0'+code:code;
    let sum=0;
    for(let i=0;i<digits.length;i++) sum+=Number(digits[i])*(digits.length===8?(i%2?1:3):(i%2?3:1));
    if(sum%10!==0) throw Error('Prüfziffer des Barcodes stimmt nicht. Bitte Foto oder Nummer kontrollieren.');
    return code;
  }
  function sameCode(a,b){
    const x=normalizeCode(a),y=normalizeCode(b);
    return (x.length===12?'0'+x:x)===(y.length===12?'0'+y:y);
  }
  function number(value){
    if(value===null||value===undefined||value==='')return null;
    const n=Number(String(value).replace(',','.'));
    return Number.isFinite(n)&&n>=0&&n<=100000?n:null;
  }
  function limited(value,max=240){
    return typeof value==='string'?value.trim().slice(0,max):'';
  }
  function parseProduct(payload,lookupCode){
    const code=normalizeCode(lookupCode);
    if(!payload||Number(payload.status)!==1||!payload.product)return null;
    const p=payload.product,n=p.nutriments||{};
    if(p.code&&!sameCode(p.code,code))throw Error('Der Datenbanktreffer gehört zu einem anderen Barcode.');
    const nutrients={};
    for(const [key,field] of Object.entries(NUTRIENTS))nutrients[key]=number(n[field+'_100g']);
    if(nutrients.kcal===null){
      const kj=number(n['energy-kj_100g'])??number(n.energy_100g);
      if(kj!==null)nutrients.kcal=kj/4.184;
    }
    const pack=limited(p.quantity),hint=limited(p.product_quantity_unit).toLowerCase();
    const nutritionHint=limited(p.nutrition_data_per).toLowerCase();
    const unit=hint==='ml'||hint==='l'||nutritionHint==='100ml'||(!['g','kg'].includes(hint)&&/\d\s*(ml|l)\b/i.test(pack))?'ml':'g';
    const name=limited(p.product_name_de)||limited(p.product_name)||'Produkt '+code;
    const hasNutrients=Object.values(nutrients).some(x=>x!==null);
    const allergens=limited(p.allergens_from_ingredients||p.allergens,800);
    return {
      code,name,brand:limited(p.brands),packaging:pack,unit,nutrients,hasNutrients,
      ingredients:limited(p.ingredients_text_de||p.ingredients_text,1600),
      allergens,categories:limited(p.categories,280),serving:limited(p.serving_size,100),
      imageURL:typeof p.image_front_small_url==='string'&&/^https:\/\//.test(p.image_front_small_url)?p.image_front_small_url:'',
      retrievedAt:new Date().toISOString(),
      sourceURL:'https://world.openfoodfacts.org/product/'+encodeURIComponent(code),
      warnings:[
        !hasNutrients?'Keine Nährwertangaben vorhanden. Bitte die Etikettwerte ergänzen.':'',
        'Offene Produktdatenbank: Angaben bitte mit der Verpackung vergleichen.'
      ].filter(Boolean)
    };
  }
  async function lookup(code,signal){
    const normalized=normalizeCode(code);
    const fields='code,product_name,product_name_de,brands,quantity,product_quantity_unit,nutrition_data_per,nutriments,serving_size,ingredients_text_de,ingredients_text,allergens,allergens_from_ingredients,categories,image_front_small_url';
    const attempts=[normalized];
    if(normalized.length===12)attempts.push('0'+normalized);
    const controller=new AbortController();
    const onAbort=()=>controller.abort();
    if(signal){if(signal.aborted)controller.abort();else signal.addEventListener('abort',onAbort,{once:true});}
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      for(const attempt of attempts){
        const url='https://world.openfoodfacts.org/api/v2/product/'+encodeURIComponent(attempt)+'.json?fields='+encodeURIComponent(fields);
        const response=await fetch(url,{mode:'cors',method:'GET',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:{Accept:'application/json'},signal:controller.signal});
        if(response.status===429)throw Error('Zu viele Anfragen an Open Food Facts. Bitte später erneut versuchen.');
        if(!response.ok)throw Error('Produktsuche nicht verfügbar (HTTP '+response.status+').');
        const result=await response.text();
        if(result.length>250000)throw Error('Die Produktantwort ist unerwartet groß.');
        let data;
        try{data=JSON.parse(result);}catch(_){throw Error('Die Produktdaten konnten nicht gelesen werden.');}
        const product=parseProduct(data,normalized);
        if(product)return product;
      }
      return null;
    }catch(error){
      if(controller.signal.aborted)throw Error('Die Produktsuche wurde abgebrochen oder hat zu lange gedauert.');
      if(error instanceof TypeError)throw Error('Keine Verbindung zu Open Food Facts. Bitte Internet prüfen oder Etikettwerte selbst eingeben.');
      throw error;
    }finally{
      clearTimeout(timer);
      if(signal)signal.removeEventListener('abort',onAbort);
    }
  }
  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const el=document.createElement('script');
      const timer=setTimeout(()=>{el.remove();reject(Error('Zeitüberschreitung beim Laden der Barcode-Bibliothek.'));},12000);
      el.src=src;el.async=true;el.referrerPolicy='no-referrer';
      el.onload=()=>{clearTimeout(timer);root.Quagga&&typeof root.Quagga.decodeSingle==='function'?resolve(root.Quagga):reject(Error('Barcode-Bibliothek nicht gestartet.'));};
      el.onerror=()=>{clearTimeout(timer);el.remove();reject(Error('Barcode-Bibliothek konnte nicht geladen werden.'));};
      document.head.appendChild(el);
    });
  }
  async function loadQuagga(){
    if(root.Quagga&&typeof root.Quagga.decodeSingle==='function')return root.Quagga;
    if(!libraryPromise)libraryPromise=(async()=>{
      return loadScript(asset('quagga.min.js'));
    })().catch(error=>{libraryPromise=null;throw error;});
    return libraryPromise;
  }
  async function detectNative(file){
    if(typeof root.BarcodeDetector!=='function')return null;
    try{
      const supported=await root.BarcodeDetector.getSupportedFormats();
      const formats=['ean_13','ean_8','upc_a'].filter(x=>supported.includes(x));
      if(!formats.length)return null;
      const detector=new root.BarcodeDetector({formats});
      let image;
      try{
        image=await createImageBitmap(file);
        const results=await detector.detect(image);
        for(const candidate of results){try{return normalizeCode(candidate.rawValue);}catch(_){}}
      }finally{if(image&&image.close)image.close();}
    }catch(_){}
    return null;
  }
  function decodeQuagga(quagga,src,options){
    return new Promise((resolve,reject)=>{
      let finished=false;
      const timer=setTimeout(()=>finish(null,Error('Die Bilderkennung hat zu lange gedauert.')),9500);
      function finish(code,error){
        if(finished)return;finished=true;clearTimeout(timer);
        error?reject(error):resolve(code);
      }
      try{
        quagga.decodeSingle({
          src,numOfWorkers:0,locate:true,
          inputStream:{size:options.size||1400,singleChannel:!!options.grayscale},
          locator:{patchSize:'medium',halfSample:!!options.halfSample},
          decoder:{readers:['ean_reader','ean_8_reader','upc_reader']}
        },result=>{
          try{finish(result&&result.codeResult?normalizeCode(result.codeResult.code):null);}catch(_){finish(null);}
        });
      }catch(error){finish(null,error);}
    });
  }
  async function highContrastSource(file){
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();
      await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(Error('Das Barcodebild kann nicht geöffnet werden.'));img.src=url;});
      const scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error('Fotoverarbeitung ist auf diesem Gerät nicht verfügbar.');
      ctx.filter='grayscale(100%) contrast(160%)';
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/png');
    }finally{URL.revokeObjectURL(url);}
  }

  // Read the human-readable EAN digits from the photo on every scan.
  let ocrLibraryPromise=null;
  function extractPrintedCodes(input){
    if(typeof input!=='string'||input.length>30000)return [];
    const candidates=[],seen=new Set();
    function add(value){
      const digits=value.replace(/[^0-9]/g,'');
      if(![8,12,13].includes(digits.length))return;
      try{
        const code=normalizeCode(digits);
        if(!seen.has(code)){seen.add(code);candidates.push(code);}
      }catch(_){ /* OCR result did not pass EAN/UPC check digit validation */ }
    }
    const lines=input.normalize('NFKC').split(/\r?\n/);
    for(const line of lines){
      // OCR often reads "4 006381 333931" instead of "4006381333931".
      // Avoid concatenating unrelated numbers separated by words/letters.
      const chunks=line.match(/[0-9][0-9 \t-]{5,32}[0-9]/g)||[];
      for(const chunk of chunks)add(chunk);
      if(/^[\d \t-]+$/.test(line))add(line);
    }
    // Some OCR engines split the three groups of an EAN into separate lines.
    if(!candidates.length&&lines.length<=4&&lines.every(line=>/^[\d \t-]*$/.test(line)))add(lines.join(''));
    return candidates;
  }
  async function loadTesseract(){
    if(root.Tesseract&&typeof root.Tesseract.createWorker==='function')return root.Tesseract;
    if(!ocrLibraryPromise)ocrLibraryPromise=(async()=>{
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        const timeout=setTimeout(()=>{script.remove();reject(Error('OCR-Ladezeit überschritten.'));},15000);
        script.src=asset('tesseract.min.js');script.async=true;script.referrerPolicy='no-referrer';
        script.onload=()=>{clearTimeout(timeout);root.Tesseract?.createWorker?resolve():reject(Error('OCR-Modul nicht gestartet.'));};
        script.onerror=()=>{clearTimeout(timeout);script.remove();reject(Error('OCR-Modul konnte nicht geladen werden.'));};
        document.head.appendChild(script);
      });
      return root.Tesseract;
    })().catch(error=>{ocrLibraryPromise=null;throw error;});
    return ocrLibraryPromise;
  }
  async function barcodeTextCrops(file){
    // Crops from several vertical areas catch numbers printed both above and
    // below a barcode, regardless of the barcode's position in the photo.
    const src=URL.createObjectURL(file);
    try{
      const img=new Image();
      await new Promise((resolve,reject)=>{
        img.onload=resolve;img.onerror=()=>reject(Error('Das Bild konnte nicht geöffnet werden.'));img.src=src;
      });
      const width=img.naturalWidth,height=img.naturalHeight;
      if(!width||!height)throw Error('Das Barcodebild hat keine gültige Größe.');
      const positions=[[0,.35],[.25,.60],[.52,.87],[.70,1]];
      const result=[];
      for(const [top,bottom] of positions){
        const y=Math.floor(height*top),h=Math.max(1,Math.floor(height*bottom)-y);
        const scale=Math.min(2,1800/width,850/h);
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(width*scale));
        canvas.height=Math.max(1,Math.round(h*scale));
        const context=canvas.getContext('2d',{willReadFrequently:true});
        if(!context)continue;
        context.filter='grayscale(100%) contrast(160%)';
        context.drawImage(img,0,y,width,h,0,0,canvas.width,canvas.height);
        result.push(canvas);
      }
      return result;
    }finally{URL.revokeObjectURL(src);}
  }
  async function recognizePrintedNumber(file){
    const tesseract=await loadTesseract();
    let worker, timer,expired=false;
    const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;if(worker)worker.terminate().catch(()=>{});reject(Error('Lokale Texterkennung hat zu lange gedauert.'));},45000);});
    const recognize=async()=>{
      worker=await tesseract.createWorker('eng',1,assetBase?{
        workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.js'),
        langPath:assetBase.href,workerBlobURL:false,cacheMethod:'none'
      }:{});
      if(expired){await worker.terminate();throw Error('Lokale Texterkennung abgebrochen.');}
      await worker.setParameters({
        tessedit_char_whitelist:'0123456789',
        tessedit_pageseg_mode:String(tesseract.PSM?.SPARSE_TEXT||11)
      });
      const full=await worker.recognize(file);
      const fullCodes=uniqueCodes(extractPrintedCodes(full?.data?.text||''));
      if(fullCodes.length===1)return fullCodes[0];
      if(fullCodes.length>1)throw Error('Mehrere gültige Nummern erkannt. Bitte die Barcode-Ziffern auf der Verpackung kontrollieren und manuell auswählen.');
      const crops=await barcodeTextCrops(file);
      const hits=[];
      await worker.setParameters({tessedit_pageseg_mode:String(tesseract.PSM?.SINGLE_LINE||7)});
      for(const crop of crops){
        const result=await worker.recognize(crop);
        for(const code of extractPrintedCodes(result?.data?.text||''))if(!hits.some(hit=>sameCode(hit,code)))hits.push(code);
        if(hits.length>1)break;
      }
      if(hits.length>1)throw Error('Mehrere gültige Nummern erkannt. Bitte die richtige Barcode-Nummer manuell eingeben.');
      return hits[0]||null;
    };
    try{return await Promise.race([recognize(),deadline]);}
    finally{clearTimeout(timer);if(worker&&!expired)await worker.terminate();}
  }
  function uniqueCodes(codes){
    const result=[];
    for(const code of codes)if(!result.some(other=>sameCode(other,code)))result.push(code);
    return result;
  }
  async function detectBars(file){
    const native=await detectNative(file);
    if(native)return native;
    try{
      const quagga=await loadQuagga();
      const url=URL.createObjectURL(file);
      try{
        for(const options of [{size:1800},{size:1100,halfSample:false}]){
          try{const code=await decodeQuagga(quagga,url,options);if(code)return code;}catch(_){}
        }
        try{return await decodeQuagga(quagga,await highContrastSource(file),{size:1600,grayscale:true});}catch(_){}
      }finally{URL.revokeObjectURL(url);}
    }catch(_){}
    return null;
  }
  function selectPhotoCode(printed,bars){
    if(printed&&bars&&!sameCode(printed,bars))throw Error('Aufgedruckte Nummer ('+printed+') und Strichcode ('+bars+') stimmen nicht überein. Bitte die richtige Nummer manuell eingeben.');
    if(printed)return {code:printed,method:bars?'printed-and-bars':'printed'};
    if(bars)return {code:bars,method:'bars'};
    throw Error('Weder die aufgedruckte Nummer noch der Strichcode konnten sicher erkannt werden. Bitte die Ziffern gut lesbar fotografieren oder manuell eingeben.');
  }
  async function scanPhotoDetailed(file){
    if(typeof Blob==='undefined'||!(file instanceof Blob)||!file.size||file.size>20*1024*1024)
      throw Error('Bitte ein Foto des Barcodes mit höchstens 20 MB auswählen.');
    if(file.type&&!/^image\/(?:jpeg|png|webp|heic|heif)$/i.test(file.type))
      throw Error('Unterstützt: JPEG, PNG, WebP oder auf deinem Gerät lesbare HEIC-Fotos.');
    // Always perform local OCR, including when a native barcode reader succeeds.
    // Run bar decoding concurrently; disagreements and ambiguous printed codes
    // must not cause an automatic product lookup.
    const [ocr,bars]=await Promise.allSettled([recognizePrintedNumber(file),detectBars(file)]);
    if(ocr.status==='rejected'&&/Mehrere gültige Nummern/.test(ocr.reason?.message||''))throw ocr.reason;
    return selectPhotoCode(ocr.status==='fulfilled'?ocr.value:null,bars.status==='fulfilled'?bars.value:null);
  }
  async function scanPhoto(file){return (await scanPhotoDetailed(file)).code;}
  root.FitBarcode=Object.freeze({normalizeCode,sameCode,parseProduct,lookup,scanPhoto,scanPhotoDetailed,selectPhotoCode,extractPrintedCodes,recognizePrintedNumber});
})(typeof window!=='undefined'?window:globalThis);
