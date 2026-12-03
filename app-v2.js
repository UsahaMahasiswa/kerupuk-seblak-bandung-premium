(() => {
  'use strict';

  const STORE = 'ksb-site-v2';
  const GUEST_HISTORY = 'ksb-guest-order-history-v1';
  const OWNER_STORE = 'ksb-owner-account-v2';
  const OWNER_SESSION = 'ksb-owner-session-v2';
  const CUSTOMER_SESSION = 'ksb-customer-phone-v2';
  const WEIGHT_OPTIONS = [200];
  const PRODUCTS = [
    {id:'obor',name:'Kerupuk Pangsit',desc:'Lembaran pangsit goreng yang tipis dan renyah untuk racikan seblak.',art:'pangsit'},
    {id:'rante',name:'Kerupuk Rante',desc:'Bentuk bertaut yang kriuk dan seru dicampur.',art:'rante'},
    {id:'mawarputih',name:'Kerupuk Mawar Putih (Rafael)',desc:'Bentuk bunga berwarna putih, cocok untuk seblak.',art:'mawarputih'},
    {id:'mawarwarna',name:'Kerupuk Mawar Warna',desc:'Kerupuk warna-warni dengan bentuk bunga.',art:'mawarwarna'},
    {id:'bintang',name:'Kerupuk Bintang',desc:'Bentuk bintang kecil dengan tekstur renyah.',art:'bintang'},
    {id:'spiral',name:'Makaroni Spiral',desc:'Makaroni berpilin yang menyerap bumbu.',art:'spiral'},
    {id:'bawangwarna',name:'Kerupuk Bawang Warna',desc:'Cita rasa bawang dengan warna yang ceria.',art:'bawangwarna'},
    {id:'jengkol',name:'Kerupuk Jengkol Asbes',desc:'Aroma jengkol khas untuk campuran yang berani.',art:'jengkol'},
    {id:'pipa',name:'Makaroni Bantat / Pipa',desc:'Bentuk pipa yang padat dan kriuk berbumbu.',art:'pipa'}
  ];
  const INGREDIENTS = [
    {id:'atom',name:'Bumbu Atom Bulan',mark:'✦',color:'#9a682e'},
    {id:'kencur',name:'Kencur bubuk',mark:'✿',color:'#71804d'},
    {id:'aida',name:'Cabai bubuk Aida',mark:'♨',color:'#ad3828'},
    {id:'rawit',name:'Cabai rawit kering giling',mark:'🌶',color:'#bd3d2d'},
    {id:'bawang-goreng',name:'Bawang putih goreng halus',mark:'✷',color:'#ad8650'},
    {id:'daun-jeruk',name:'Bumbu daun jeruk',mark:'❋',color:'#54784b'},
    {id:'bbq',name:'Bumbu BBQ',mark:'✹',color:'#81523b'},
    {id:'jagung-bakar',name:'Bumbu Jagung Bakar',mark:'✹',color:'#b17a26'},
    {id:'balado',name:'Bumbu Balado Pedas Manis',mark:'●',color:'#9b292d'},
    {id:'keju',name:'Bumbu keju',mark:'✧',color:'#d2a33e'}
  ];
  const SIGNATURES = [
    {id:'original',name:'Bandung Original',mark:'✦',color:'#9a682e',recipe:[{id:'atom',min:1.5,max:1.5},{id:'kencur',min:1,max:1},{id:'aida',min:1,max:1},{id:'bawang-goreng',min:.5,max:.5}]},
    {id:'pedas',name:'Cikur Jeletot',mark:'♨',color:'#ad3828',recipe:[{id:'atom',min:1,max:1},{id:'kencur',min:1.5,max:1.5},{id:'aida',min:1.5,max:1.5},{id:'rawit',min:.5,max:.5},{id:'bawang-goreng',min:.25,max:.25}]},
    {id:'jeruk',name:'Bandung Jeruk',mark:'✿',color:'#54784b',recipe:[{id:'atom',min:1,max:1},{id:'kencur',min:1,max:1},{id:'aida',min:.5,max:.5},{id:'daun-jeruk',min:1,max:1},{id:'bawang-goreng',min:.5,max:.5}]},
    {id:'bbq',name:'BBQ Bandung Fusion',mark:'✷',color:'#81523b',recipe:[{id:'bbq',min:1,max:1,unit:'sdm'},{id:'kencur',min:.25,max:.25},{id:'bawang-goreng',min:.25,max:.25},{id:'aida',min:.25,max:.25}]},
    {id:'jagung',name:'Jagung Bakar Bandung',mark:'✹',color:'#b17a26',recipe:[{id:'jagung-bakar',min:1,max:1,unit:'sdm'},{id:'kencur',min:.125,max:.125},{id:'aida',min:.25,max:.25},{id:'bawang-goreng',min:.125,max:.125}]},
    {id:'balado',name:'Balado Daun Jeruk',mark:'●',color:'#9b292d',recipe:[{id:'balado',min:1,max:1,unit:'sdm'},{id:'daun-jeruk',min:.5,max:.5},{id:'kencur',min:.125,max:.125},{id:'rawit',min:.25,max:.25}]},
    {id:'cheese',name:'Cheese Cikur',mark:'✧',color:'#d2a33e',recipe:[{id:'keju',min:1,max:1,unit:'sdm'},{id:'kencur',min:.125,max:.125},{id:'bawang-goreng',min:.25,max:.25},{id:'aida',min:.125,max:.125}]}
  ];
  const DEFAULT_SIGNATURE_RECIPES=Object.fromEntries(SIGNATURES.map(signature=>[signature.id,signature.recipe.map(row=>({...row}))]));
  function applySignatureSettings(settings){
    const saved=settings?.signatureRecipes||{};
    SIGNATURES.forEach(signature=>{
      const defaults=DEFAULT_SIGNATURE_RECIPES[signature.id],configured=Array.isArray(saved[signature.id])?new Map(saved[signature.id].map(row=>[row.id,Number(row.amount)])):null;
      const recipe=defaults.map(row=>{const amount=configured?.has(row.id)?configured.get(row.id):(Number(row.min)+Number(row.max))/2;return {...row,min:Number.isFinite(amount)?Math.max(0,Math.min(10,amount)):row.min,max:Number.isFinite(amount)?Math.max(0,Math.min(10,amount)):row.max};}).filter(row=>row.min>0);
      signature.recipe=recipe.length?recipe:defaults.map(row=>({...row}));
    });
  }
  const LEGACY_SIGNATURES = {
    original:[['atom',1,1],['kencur',.5,.5],['aida',.5,.75],['bawang-goreng',.25,1/3]],
    pedas:[['atom',1,1],['kencur',.75,.75],['aida',1,1],['rawit',.75,1]],
    jeruk:[['atom',1,1],['kencur',.5,.5],['aida',.5,.75],['daun-jeruk',.75,1]],
    bbq:[['atom',.5,.75],['kencur',.25,1/3],['aida',.5,.5],['bbq',.5,.5]],
    jagung:[['atom',.5,.75],['kencur',.25,1/3],['aida',.25,1/3],['jagung-bakar',1.5,1.5]],
    balado:[['atom',.5,.75],['kencur',.125,.125],['aida',.25,1/3],['balado',1.25,1.25],['daun-jeruk',.5,.75]]
  };
  const LEGACY_INGREDIENT_IDS={original:'atom',pedas:'aida',jeruk:'daun-jeruk',bbq:'bbq',jagung:'jagung-bakar',balado:'balado'};
  const SPOONS = [
    {value:.125,label:'1/8 sdt · sejumput'},
    {value:.25,label:'1/4 sdt'},
    {value:1/3,label:'1/3 sdt'},
    {value:.5,label:'1/2 sdt'},
    {value:2/3,label:'2/3 sdt'},
    {value:.75,label:'3/4 sdt'},
    {value:1,label:'1 sdt'},
    {value:1.25,label:'1 1/4 sdt'},
    {value:1.5,label:'1 1/2 sdt'},
    {value:2,label:'2 sdt'}
  ];
  const BASE = {
    settings:{pricePerPouch:23800,hppPerPouch:0,pouchCost:0,shippingFee:7000,freeShippingSubtotal:70000,maxPackagesDay:30,initialCash:0,payee:'Trio Seblak',whatsapp:'',qrisImage:'',heroImage:'',brandLogo:'',storyImage:'',flavorImages:{},ingredientImages:{},productImages:{},paymentNote:'Scan QRIS dan unggah bukti pembayaran. Pesanan menunggu verifikasi pemilik.'},
    stock:Object.fromEntries(PRODUCTS.map(item=>[item.id,50000])),orders:[],customers:[],ledger:[],cart:[],
    builder:{selected:[],weight:200,mode:'signature',flavor:'original',spoons:1,seasonings:{},quantity:1},appSchemaVersion:2
  };
  function clone(value){return JSON.parse(JSON.stringify(value));}
  function readState(){
    const base=clone(BASE);
    try{
      const saved=JSON.parse(localStorage.getItem(STORE)||'null');if(!saved)return base;
      const builder={...base.builder,...(saved.builder||{}),weight:200};
      if(!builder.mode)builder.mode='signature';
      if(!SIGNATURES.some(item=>item.id===builder.flavor))builder.flavor='original';
      const previousSeasonings=builder.seasonings||{};builder.seasonings={};
      const migrating=Number(saved.appSchemaVersion||0)<2;
      Object.entries(previousSeasonings).forEach(([id,amount])=>{const ingredientId=LEGACY_INGREDIENT_IDS[id]||id;if(INGREDIENTS.some(item=>item.id===ingredientId)&&Number(amount)>0)builder.seasonings[ingredientId]=Number(amount)*(migrating?2:1);});
      const oldSettings=saved.settings||{},savedShippingFee=Number(oldSettings.shippingFee??base.settings.shippingFee),settings={...base.settings,...oldSettings,shippingFee:Math.max(0,savedShippingFee),freeShippingSubtotal:Math.max(0,Number(oldSettings.freeShippingSubtotal??70000)),pricePerPouch:oldSettings.pricePerPouch!=null?Number(oldSettings.pricePerPouch):Math.max(0,Number(oldSettings.pricePer100g)||11900)*2,hppPerPouch:oldSettings.hppPerPouch!=null?Number(oldSettings.hppPerPouch):Math.max(0,Number(oldSettings.hppPer100g)||0)*2,brandLogo:oldSettings.brandLogo||'',flavorImages:{...base.settings.flavorImages,...(oldSettings.flavorImages||{})},ingredientImages:{...base.settings.ingredientImages,...(oldSettings.ingredientImages||{})},productImages:{...base.settings.productImages,...(oldSettings.productImages||{})}};delete settings.pricePer100g;delete settings.hppPer100g;
      delete settings.minSubtotal;delete settings.shippingTiers;delete settings.distanceLabels;delete settings.origin;
      const orders=Array.isArray(saved.orders)?saved.orders:[],cart=Array.isArray(saved.cart)?saved.cart:[];
      [...orders,...cart].forEach(record=>(record.items||[]).forEach(item=>(item.mix||[]).forEach(part=>{if(part.id==='obor')part.name='Kerupuk Pangsit';})));
      cart.forEach(item=>{item.weight=200;item.price=settings.pricePerPouch;(item.mix||[]).forEach(part=>{if(part.id==='obor')part.name='Kerupuk Pangsit';part.grams=200/Math.max(1,item.mix.length);});if(migrating){item.seasoningVersion=2;if(item.seasoningMode==='custom'){item.seasonings=(item.seasonings||[]).map(row=>({...row,spoons:Number(row.spoons||0)*2}));}else{const signature=SIGNATURES.find(row=>row.id===(item.signatureId||item.flavor))||SIGNATURES[0];item.signatureId=signature.id;item.flavor=signature.id;item.signatureVersion=2;item.signatureName=signature.name;item.signatureRecipe=signature.recipe.map(row=>({id:row.id,amount:(Number(row.min)+Number(row.max))/2,unit:row.unit||'sdt',note:row.note||''}));item.seasonings=signature.recipe.map(row=>({id:row.id,spoons:(Number(row.min)+Number(row.max))/2*(row.unit==='sdm'?3:1)}));}}});
      return {...base,...saved,appSchemaVersion:2,settings,stock:{...base.stock,...(saved.stock||{})},builder,orders,customers:Array.isArray(saved.customers)?saved.customers:[],ledger:Array.isArray(saved.ledger)?saved.ledger:[],cart};
    }catch(_){return base;}
  }
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
  const money=value=>'Rp'+Math.max(0,Math.round(Number(value)||0)).toLocaleString('id-ID');
  const fmtNumber=value=>new Intl.NumberFormat('id-ID',{maximumFractionDigits:1}).format(Number(value)||0);
  const escapeHTML=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localDate=value=>{const d=value instanceof Date?value:new Date(value);if(isNaN(d))return todayISO();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const todayISO=()=>localDate(new Date());
  const monthStart=()=>todayISO().slice(0,7)+'-01';
  const dateLabel=value=>new Date(String(value).slice(0,10)+'T12:00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const CLOUD=window.KSBCloud;
  let state=readState(),toastTimer=null,activeStep='login',activeAdminTab='orders',activeLedgerTab='operational',dateStart=monthStart(),dateEnd=todayISO();
  applySignatureSettings(state.settings);
  let cloudMode=false,cloudReady=false,cloudRole=null,cloudUser=null,cloudOwnerExists=false;
  let ownerDirectory={accounts:[],activities:[],blockedPhones:[]},ownerDirectoryLoaded=false,ownerDirectoryLoading=false;
  function persist(){
    try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){toast('Penyimpanan browser penuh.');return false;}
    return true;
  }
  function applyCloudData(user,ownerData=null){
    cloudMode=true;cloudReady=true;cloudRole=user?.role||null;cloudUser=user||null;cloudOwnerExists=CLOUD.ownerExists;
    if(ownerData){
      state.settings={...BASE.settings,...ownerData.settings};state.stock={...BASE.stock,...ownerData.stock};state.orders=ownerData.orders||[];state.ledger=ownerData.ledger||[];state.owner=ownerData.owner;
      state.customers=[];
    }else if(user?.role==='customer'){
      state.customers=[{phone:user.phone,name:user.name,addresses:user.addresses||[]}];state.orders=user.orders||[];state.ledger=[];
    }else{
      state.settings={...BASE.settings,...(CLOUD.bootstrapSettings||{})};state.stock={...BASE.stock,...(CLOUD.bootstrapStock||{})};state.orders=[];state.ledger=[];state.customers=[];delete state.owner;
    }
    const savedShippingFee=Number(state.settings.shippingFee??BASE.settings.shippingFee);state.settings.shippingFee=Math.max(0,savedShippingFee);state.settings.freeShippingSubtotal=Math.max(0,Number(state.settings.freeShippingSubtotal??70000));applySignatureSettings(state.settings);
    try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}
    renderBrandImages();if(state.settings.heroImage)$('.hero-visual>img').src=state.settings.heroImage;if(state.settings.storyImage)$('[data-story-image]').src=state.settings.storyImage;updateShippingCopy();
    renderBuilder();updateCartUi();
  }
  async function refreshCloudOwner(){
    if(!cloudMode||cloudRole!=='owner')return;
    const snapshot=await CLOUD.loadOwnerState();applyCloudData(cloudUser,snapshot);
    renderAdmin(activeAdminTab);
  }
  function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200);}
  function showModal(html,wide=false){$('.modal-panel').classList.toggle('wide',wide);$('#modalBody').innerHTML=html;$('#modalBackdrop').hidden=false;document.body.style.overflow='hidden';const first=$('#modalBody').querySelector('input:not([type=file]),button,textarea,select');if(first)setTimeout(()=>first.focus(),30);}
  function closeModal(){ $('#modalBackdrop').hidden=true;$('#modalBody').innerHTML='';document.body.style.overflow=''; }
  function spoonAmount(value){const number=Number(value)||0,known=[[.125,'1/8'],[.25,'1/4'],[1/3,'1/3'],[.5,'1/2'],[2/3,'2/3'],[.75,'3/4'],[1,'1'],[1.25,'1 1/4'],[1.5,'1 1/2'],[2,'2']].find(([amount])=>Math.abs(number-amount)<.001);return known?known[1]:fmtNumber(number);}
  function spoonRange(row){const min=Number(row.min??row.spoons)||0,max=Number(row.max??row.spoons)||0;return Math.abs(min-max)<.001?spoonAmount(min):spoonAmount(min)+'–'+spoonAmount(max);}
  function productName(id){return PRODUCTS.find(item=>item.id===id)?.name||id;}
  function ingredientId(id){return LEGACY_INGREDIENT_IDS[id]||id;}
  function ingredientName(id){return INGREDIENTS.find(item=>item.id===ingredientId(id))?.name||id;}
  function flavorName(id){return ingredientName(id);}
  function brandImage(){return state.settings.brandLogo||'assets/brand-mark.png';}
  function renderBrandImages(){const src=brandImage();$$('[data-brand-logo]').forEach(img=>{img.src=src;});const favicon=$('#siteFavicon');if(favicon)favicon.href=src;}
  function flavorIcon(item,ingredient=false){const src=(ingredient?state.settings.ingredientImages:state.settings.flavorImages)?.[item.id];return src?'<img class="flavor-image" src="'+escapeHTML(src)+'" alt="">':item.mark;}
  function builderSeasonings(){
    if(state.builder.mode==='signature'){
      const signature=SIGNATURES.find(item=>item.id===state.builder.flavor)||SIGNATURES[0];
      return signature.recipe.map(row=>({...row,note:row.note||'',spoons:(Number(row.min)+Number(row.max))/2}));
    }
    return INGREDIENTS.filter(item=>Number(state.builder.seasonings?.[item.id])>0).map(item=>({id:item.id,spoons:Number(state.builder.seasonings[item.id])}));
  }
  function itemSeasonings(item){
    if(item.seasoningMode==='signature'||item.signatureId){
      if(item.signatureVersion===2&&Array.isArray(item.signatureRecipe))return item.signatureRecipe.map(row=>({id:row.id,min:row.amount,max:row.amount,unit:row.unit||'sdt',spoons:Number(row.amount),note:row.note||''}));
      const legacy=LEGACY_SIGNATURES[item.signatureId||item.flavor];
      if(legacy)return legacy.map(([id,min,max])=>({id,min,max,spoons:(min+max)/2}));
    }
    if(Array.isArray(item.seasonings)&&item.seasonings.length)return item.seasonings.map(row=>({...row,id:ingredientId(row.id)}));
    return [{id:ingredientId(item.flavor||'original'),spoons:Number(item.spoons)||1}];
  }
  function seasoningCompareKey(rows){return JSON.stringify((rows||[]).map(row=>[ingredientId(row.id),Number(row.spoons??row.min??0),row.unit||'sdt',row.note||'']));}
  function rowUnit(row){return row.unit||'sdt';}
  function signatureFormula(signature){return signature.recipe.map(row=>ingredientName(row.id)+' '+spoonRange(row)+' '+rowUnit(row)+(row.note?' ('+row.note+')':'')).join(' · ');}
  function signatureFormulaList(signature){return '<ul class="signature-recipe">'+signature.recipe.map(row=>'<li><span>'+escapeHTML(ingredientName(row.id))+'</span><b>'+escapeHTML(spoonRange(row)+' '+rowUnit(row))+'</b></li>').join('')+'</ul>';}
  function recipeForItem(item){if(item.signatureVersion===2&&Array.isArray(item.signatureRecipe))return {name:item.signatureName||SIGNATURES.find(row=>row.id===(item.signatureId||item.flavor))?.name||'Signature Trio',recipe:item.signatureRecipe.map(row=>({id:row.id,min:row.amount,max:row.amount,unit:row.unit||'sdt',note:row.note||''}))};return {name:SIGNATURES.find(row=>row.id===(item.signatureId||item.flavor))?.name||'Signature Trio',recipe:(LEGACY_SIGNATURES[item.signatureId||item.flavor]||[]).map(([id,min,max])=>({id,min,max}))};}
  function seasoningLabel(item){
    if(item.seasoningMode==='signature'||item.signatureId){const signature=recipeForItem(item);return signature.name+': '+signatureFormula(signature)+' / '+(item.signatureVersion===2?'200 g':'100 g');}
    return itemSeasonings(item).map(row=>ingredientName(row.id)+' '+spoonAmount(row.spoons)+' '+rowUnit(row)+' / '+(item.seasoningVersion===2?'200 g':'100 g')).join(' + ');
  }
  function totalSeasoningLabel(weight,seasonings,baseWeight=200){const factor=Number(weight||baseWeight)/baseWeight,min=seasonings.reduce((sum,row)=>sum+Number(row.min??row.spoons??0)*(row.unit==='sdm'?3:1),0)*factor,max=seasonings.reduce((sum,row)=>sum+Number(row.max??row.spoons??0)*(row.unit==='sdm'?3:1),0)*factor;return Math.abs(min-max)<.001?spoonAmount(min)+' sdt ekuivalen per pouch':spoonAmount(min)+'–'+spoonAmount(max)+' sdt ekuivalen per pouch';}
  function priceFor(_weight){return Math.max(0,Number(state.settings.pricePerPouch)||0);}
  function stockGrams(id){return Math.max(0,Number(state.stock[id])||0);}
  function selectedCrackers(){return state.builder.selected.map(id=>PRODUCTS.find(item=>item.id===id)).filter(Boolean);}
  function gramsPerType(weight,count){return count?weight/count:0;}
  function renderCrackers(){
    $('#crackerGrid').innerHTML=PRODUCTS.map(item=>{
      const selected=state.builder.selected.includes(item.id),customImage=state.settings.productImages?.[item.id],visual=customImage?'<img src="'+customImage+'" alt="Foto usaha '+escapeHTML(item.name)+'" loading="lazy">':'<div class="cracker-illustration">'+shapeArt(item.art)+'</div>';
    return '<label class="cracker-card '+(selected?'selected':'')+'"><input type="checkbox" data-cracker="'+item.id+'" '+(selected?'checked':'')+'><div class="cracker-photo">'+visual+'</div><div class="cracker-card-body"><h3>'+escapeHTML(item.name)+'</h3><p>'+escapeHTML(item.desc)+'</p><span class="check-label"><i>'+(selected?'✓':'+')+'</i> '+(selected?'Terpilih':'Pilih kerupuk')+'</span></div></label>';
    }).join('');
    updateMixSummary();
  }
  function shapeArt(type){
    if(type==='rante')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk rantai"><g fill="none" stroke="#a7352e" stroke-width="17" stroke-linecap="round"><path d="M35 29c-15 0-22 10-22 22s7 22 22 22h24c15 0 22 10 22 22s-7 22-22 22H35"/><path d="M85 20c-15 0-22 10-22 22s7 22 22 22h24c15 0 22 10 22 22s-7 22-22 22H85"/><path d="M133 29c-15 0-22 10-22 22s7 22 22 22h24"/></g><g fill="none" stroke="#f1d39c" stroke-width="3"><path d="M35 29c-15 0-22 10-22 22s7 22 22 22h24c15 0 22 10 22 22s-7 22-22 22H35"/><path d="M85 20c-15 0-22 10-22 22s7 22 22 22h24c15 0 22 10 22 22s-7 22-22 22H85"/></g></svg>';
    if(type==='mawarputih')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk mawar putih"><g fill="#fffaf0" stroke="#c6a97b" stroke-width="2"><path d="M90 22c16-25 39-5 25 15 30-4 31 24 5 30 23 16 5 38-17 22 0 28-29 28-28 0-22 16-40-6-17-22-27-6-26-34 4-30-14-20 9-40 28-15z"/><circle cx="90" cy="65" r="16"/><path d="M45 98c10-15 21-16 31-4M104 38c13-11 21-8 28 2" fill="none"/></g></svg>';
    if(type==='pangsit')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk pangsit"><g fill="#e9bd79" stroke="#9b542f" stroke-width="3" stroke-linejoin="round"><path d="M22 93 55 27l44 62-31 22z"/><path d="m75 95 35-69 49 62-38 23z"/><path d="m46 55 27 38-32 21-23-20z"/></g><g fill="none" stroke="#f9e6bd" stroke-width="3" stroke-linecap="round"><path d="m56 34 27 51M112 37l32 43M39 88l23-16M91 100l22-14"/></g></svg>';
    if(type==='mawarwarna')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk mawar warna"><g stroke="#fff7e6" stroke-width="2"><path fill="#d74337" d="M48 33c-12-22 11-31 26-13 4-27 30-23 31 2 22-16 39 4 20 23 26 8 19 32-7 30 6 26-18 34-32 12-18 20-39 4-25-18-25-2-30-27-4-36-14-25 7-38 28-16z"/><path fill="#e7a73a" d="M93 48c-9-15 7-20 17-9 3-18 20-15 21 2 14-10 26 3 13 15 17 5 12 21-4 20 4 17-12 22-21 8-12 13-25 2-16-12-16-1-19-18-3-24-9-16 5-24 18-10z"/></g></svg>';
    if(type==='spiral')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi makaroni spiral"><g fill="none" stroke="#bd7d35" stroke-width="14" stroke-linecap="round"><path d="M36 95c25-27 25-54 0-62s-25 22 0 30 25 35 0 48"/><path d="M91 99c25-27 25-54 0-62s-25 22 0 30 25 35 0 48"/><path d="M143 92c21-23 21-47 0-55s-21 19 0 26 21 30 0 42"/></g><g fill="none" stroke="#f6d99e" stroke-width="3"><path d="M35 48c14 8 17 18 11 29M90 48c14 8 17 18 11 29M143 45c11 7 13 15 8 24"/></g></svg>';
    if(type==='bawangwarna')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk bawang warna"><g stroke="#fff5de" stroke-width="3"><path fill="#e8b747" d="M25 46 44 25l31 8 13 28-18 31-33-3-18-21z"/><path fill="#d84b3d" d="M91 40 111 21l30 8 15 27-18 30-33-3-19-20z"/><path fill="#6c9a61" d="m64 86 18-17 25 6 12 22-14 21-27-1-16-15z"/></g><g fill="#fff3d0"><circle cx="47" cy="51" r="3"/><circle cx="119" cy="49" r="3"/><circle cx="89" cy="95" r="3"/></g></svg>';
    if(type==='jengkol')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk jengkol asbes"><g fill="#d8a15a" stroke="#995a35" stroke-width="3"><path d="M25 82c0-19 16-34 36-34 14 0 22 12 22 26 0 19-15 34-35 34-15 0-23-10-23-26z"/><path d="M73 52c0-19 16-34 36-34 14 0 22 12 22 26 0 19-15 34-35 34-15 0-23-10-23-26z"/><path d="M103 87c0-16 13-28 29-28 12 0 19 10 19 22 0 16-12 29-28 29-13 0-20-9-20-23z"/></g><g fill="none" stroke="#f7dfb7" stroke-width="2"><path d="M38 75c9-13 20-18 32-15M86 46c8-12 18-17 30-14M112 84c7-10 15-13 24-11"/></g></svg>';
    if(type==='pipa')return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi makaroni bantat atau pipa"><g fill="#dfa64d" stroke="#9a5e30" stroke-width="5"><ellipse cx="52" cy="59" rx="20" ry="28" transform="rotate(-22 52 59)"/><ellipse cx="106" cy="46" rx="19" ry="27" transform="rotate(18 106 46)"/><ellipse cx="132" cy="91" rx="18" ry="25" transform="rotate(-15 132 91)"/></g><g fill="#fff6df" stroke="#a66d37" stroke-width="2"><ellipse cx="52" cy="59" rx="8" ry="15" transform="rotate(-22 52 59)"/><ellipse cx="106" cy="46" rx="8" ry="14" transform="rotate(18 106 46)"/><ellipse cx="132" cy="91" rx="7" ry="13" transform="rotate(-15 132 91)"/></g></svg>';
    return '<svg viewBox="0 0 180 130" role="img" aria-label="Ilustrasi kerupuk bintang"><g fill="#f7e7bf" stroke="#b67d3c" stroke-width="3" stroke-linejoin="round"><path d="M37 24l13 24 27-4-17 21 13 25-26-11-19 19 3-28-25-13 27-5z"/><path d="M117 17l10 19 21-3-13 16 10 19-20-8-15 15 2-22-19-10 21-4z"/><path d="M104 78l8 14 16-2-10 12 7 15-15-6-11 11 1-16-14-7 16-3z"/></g></svg>';
  }
  function renderWeightOptions(){
    $('#weightGrid').innerHTML='<div class="single-weight"><strong>200 g</strong><span>Satu ukuran · '+money(priceFor(200))+' per pouch</span></div>';
  }
  function renderFlavors(){
    const custom=state.builder.mode==='custom',flavorGrid=$('#flavorGrid'),spoonGrid=$('#spoonGrid');
    $('#seasoningBox').dataset.mode=custom?'custom':'signature';
    $$('[data-action="seasoning-mode"]').forEach(button=>button.classList.toggle('active',button.dataset.mode===state.builder.mode));
    flavorGrid.hidden=custom;
    if(custom){
      flavorGrid.innerHTML='';
      spoonGrid.classList.add('seasoning-custom');
      spoonGrid.innerHTML=INGREDIENTS.map(item=>{const amount=Number(state.builder.seasonings?.[item.id])||0,selected=amount>0;return '<div class="seasoning-row '+(selected?'selected':'')+'"><label><input type="checkbox" name="seasoning" value="'+item.id+'" '+(selected?'checked':'')+'><i class="flavor-dot" style="--flavor-bg:'+item.color+'20;--flavor-color:'+item.color+'">'+flavorIcon(item,true)+'</i><strong>'+escapeHTML(item.name)+'</strong></label><select data-seasoning-spoons="'+item.id+'" '+(selected?'':'disabled')+'>'+SPOONS.map(option=>'<option value="'+option.value+'" '+(Math.abs(amount-option.value)<.001?'selected':'')+'>'+option.label+' / 200 g pouch</option>').join('')+'</select></div>';}).join('');
    }else{
      spoonGrid.classList.remove('seasoning-custom');
      flavorGrid.innerHTML=SIGNATURES.map(item=>'<label class="flavor-option signature-option '+(state.builder.flavor===item.id?'selected':'')+'"><input type="radio" name="flavor" value="'+item.id+'" '+(state.builder.flavor===item.id?'checked':'')+'><i class="flavor-dot" style="--flavor-bg:'+item.color+'20;--flavor-color:'+item.color+'">'+flavorIcon(item)+'</i><span><strong>'+escapeHTML(item.name)+'</strong><small class="signature-serves">Takaran untuk satu pouch 200 g</small>'+signatureFormulaList(item)+'</span></label>').join('');
      const chosen=SIGNATURES.find(item=>item.id===state.builder.flavor)||SIGNATURES[0];
      spoonGrid.innerHTML='<div class="signature-note"><span>✦</span><div><strong>Signature Trio · '+escapeHTML(chosen.name)+' · 200 g</strong>'+signatureFormulaList(chosen)+'<small>Takaran di atas untuk satu pouch 200 g. Untuk memilih sendiri jumlah sendok, gunakan “Racik sendiri”.</small></div></div>';
    }
  }
  function updateMixSummary(){
    const count=state.builder.selected.length,weight=Number(state.builder.weight)||100;
    if(!count){$('#mixSummary').innerHTML='<span class="mix-summary-mark">✳</span><span><strong>Pilih kerupuk dulu</strong><small>Contoh: 3 jenis dipilih untuk 200 g → masing-masing 66,7 g</small></span><button data-action="clear-crackers">Reset pilihan</button>';$('#mixCalculation').innerHTML='Pilih jenis kerupuk di atas untuk melihat pembagian berat.';}
    else{
      const per=gramsPerType(weight,count),rows=state.builder.selected.map(id=>'<span>'+escapeHTML(productName(id))+' <strong>'+fmtNumber(per)+' g</strong></span>').join(' · ');
      $('#mixSummary').innerHTML='<span class="mix-summary-mark">✓</span><span><strong>'+count+' jenis dipilih · dibagi rata</strong><small>'+weight+' g ÷ '+count+' = '+fmtNumber(per)+' g per jenis</small></span><button data-action="clear-crackers">Reset pilihan</button>';
      $('#mixCalculation').innerHTML='<strong>Isi per pouch:</strong> '+rows+'. Berat akan disesuaikan ke total '+weight+' g.';
    }
    updateSummary();
  }
  function updateSummary(){
    const weight=200,quantity=Number(state.builder.quantity)||1,price=priceFor(weight),count=state.builder.selected.length,seasonings=builderSeasonings();state.builder.weight=200;
    $('#spoonTotal').textContent=seasonings.length?'Takaran '+totalSeasoningLabel(weight,seasonings)+'.':'Pilih satu atau lebih bumbu untuk racikan sendiri.';
    $('#unitPrice').textContent=money(price)+' / pouch';$('#summaryPrice').textContent=money(price*quantity);
    $('#summaryName').textContent=count?count+' jenis · '+weight+' g':'Kerupuk Seblak Racik Sendiri';
    const mix=count?state.builder.selected.map(id=>productName(id)+' '+fmtNumber(gramsPerType(weight,count))+' g').join('<br>'):'Belum pilih jenis kerupuk';
    $('#summaryDetails').innerHTML='<div class="summary-detail"><span>Kerupuk campur</span><span>'+count+' jenis</span></div><div class="summary-detail"><span>Racikan bumbu</span><span>'+escapeHTML(state.builder.mode==='signature'?'Signature Trio':'Racik sendiri')+'</span></div><div class="summary-detail seasoning-summary"><span>Bumbu</span><span>'+escapeHTML(seasonings.length?seasonings.map(row=>ingredientName(row.id)+' '+spoonRange(row)+' '+rowUnit(row)).join(' · '):'Belum dipilih')+'</span></div><div class="summary-detail"><span>Berat tiap jenis</span><span>'+(count?fmtNumber(gramsPerType(weight,count))+' g':'—')+'</span></div><div class="summary-detail"><span>Jumlah</span><span>'+quantity+' pouch</span></div><div class="summary-mix">'+mix+'</div>';
    updateCartUi();persist();
  }
  function renderBuilder(){renderCrackers();renderWeightOptions();renderFlavors();$('#builderQuantity').textContent=String(state.builder.quantity);updateSummary();}
  function itemTotal(item){return Number(item.price||0)*Number(item.qty||0);}
  function cartSubtotal(){return state.cart.reduce((sum,item)=>sum+itemTotal(item),0);}
  function cartPackages(){return state.cart.reduce((sum,item)=>sum+Number(item.qty||0),0);}
  function updateCartUi(){
    const count=cartPackages();$('#cartCount').textContent=String(count);$('#dockCount').textContent=count+' pouch';$('#dockSubtotal').textContent=money(cartSubtotal());$('#cartDock').hidden=!count;
  }
  function addToCart(){
    if(!state.builder.selected.length){toast('Pilih minimal satu jenis kerupuk.');document.querySelector('#pilih-kerupuk').scrollIntoView({behavior:'smooth'});return;}
    const weight=200,quantity=Math.max(1,Number(state.builder.quantity)||1),price=priceFor(weight);state.builder.weight=200;
    if(!price){toast('Harga ukuran ini belum diatur pemilik.');return;}
    const mix=state.builder.selected.map(id=>({id,name:productName(id),grams:gramsPerType(weight,state.builder.selected.length)}));
    const recipeRows=builderSeasonings();if(!recipeRows.length){toast('Pilih setidaknya satu bumbu.');return;}const seasonings=recipeRows.map(row=>({...row,spoons:Number(row.spoons)*(row.unit==='sdm'?3:1)}));
    const flavor=state.builder.mode==='signature'?state.builder.flavor:seasonings[0].id;
    const seasoningKey=seasoningCompareKey(recipeRows),existing=state.cart.find(item=>item.weight===weight&&item.seasoningMode===state.builder.mode&&seasoningCompareKey(itemSeasonings(item))===seasoningKey&&JSON.stringify(item.mix.map(x=>x.id))===JSON.stringify(mix.map(x=>x.id)));
    const signature=state.builder.mode==='signature'?SIGNATURES.find(row=>row.id===state.builder.flavor)||SIGNATURES[0]:null;
    if(existing)existing.qty+=quantity;else state.cart.push({id:'item-'+Date.now().toString(36),weight:200,flavor,signatureId:signature?.id||null,signatureName:signature?.name||'',signatureVersion:signature?2:0,signatureRecipe:signature?signature.recipe.map(row=>({id:row.id,amount:(Number(row.min)+Number(row.max))/2,unit:row.unit||'sdt',note:row.note||''})):[],seasoningVersion:2,spoons:seasonings[0].spoons,seasonings,seasoningMode:state.builder.mode,mix,qty:quantity,price});
    persist();updateCartUi();toast('Racikan ditambahkan ke tas.');
  }
  function shippingEstimate(_tierIndex,subtotal){return subtotal>=Number(state.settings.freeShippingSubtotal||70000)?0:Math.max(0,Number(state.settings.shippingFee??BASE.settings.shippingFee));}
  function updateShippingCopy(){const fee=money(state.settings.shippingFee??BASE.settings.shippingFee),threshold=money(state.settings.freeShippingSubtotal||70000),promise=$('#shippingPromiseTitle'),hint=$('#shippingPromiseHint'),how=$('#shippingHowCopy'),faq=$('#shippingFaqCopy'),builder=$('#shippingBuilderCopy');if(promise)promise.textContent='Ongkir '+fee;if(hint)hint.textContent='Gratis jika belanja produk '+threshold+' atau lebih';if(how)how.textContent='Ongkir '+fee+' untuk semua jarak; gratis jika subtotal produk mencapai '+threshold+'.';if(faq)faq.textContent='Ongkir '+fee+' untuk semua jarak dan gratis jika subtotal produk mencapai '+threshold+'. Tidak ada minimum belanja.';if(builder)builder.textContent='Ongkir '+fee+'; gratis jika subtotal produk mencapai '+threshold+'. Tidak ada minimum belanja.';}
  function addDays(date,days){const d=new Date(String(date).slice(0,10)+'T12:00:00');d.setDate(d.getDate()+days);return localDate(d);}
  function packageCountForDate(date){return state.orders.filter(order=>order.deliveryDate===date&&!['Dibatalkan','Selesai'].includes(order.status)).reduce((sum,order)=>sum+Number(order.packages||order.items?.reduce((s,item)=>s+Number(item.qty||0),0)||0),0);}
  function estimateDelivery(packages){const tomorrow=addDays(todayISO(),1),cap=Math.max(1,Number(state.settings.maxPackagesDay)||30);return packageCountForDate(tomorrow)+packages>cap?addDays(tomorrow,1):tomorrow;}
  function totalHpp(item){const perPouch=Number(state.settings.hppPerPouch)||0,bag=Number(state.settings.pouchCost)||0;return Math.round(perPouch+bag);}
  function normalizedPhone(value){let phone=String(value||'').replace(/[^0-9]/g,'');if(phone.startsWith('0'))phone='62'+phone.slice(1);else if(phone.startsWith('8'))phone='62'+phone;return phone;}
  function currentCustomer(){
    if(cloudMode)return cloudRole==='customer'?state.customers.find(item=>item.phone===cloudUser?.phone)||null:null;
    const phone=sessionStorage.getItem(CUSTOMER_SESSION);return state.customers.find(item=>item.phone===phone)||null;
  }
  function ownerAuthorized(){return cloudMode?cloudRole==='owner':sessionStorage.getItem(OWNER_SESSION)==='active';}
  function openCart(){
    const rows=state.cart.map((item,index)=>'<article class="cart-line"><div><strong>200 g · '+escapeHTML(item.seasoningMode==='custom'?'Racik sendiri':'Signature Trio · '+(item.signatureName||'rekomendasi owner'))+'</strong><small>'+item.mix.map(row=>escapeHTML(row.name)+' '+fmtNumber(row.grams)+' g').join('<br>')+'<br>'+escapeHTML(seasoningLabel(item))+'<br>'+escapeHTML(totalSeasoningLabel(item.weight,itemSeasonings(item),item.seasoningVersion===2?200:100))+' · '+item.qty+' pouch</small></div><div class="cart-line-actions"><b>'+money(itemTotal(item))+'</b><div><button class="small-button" data-action="cart-qty" data-index="'+index+'" data-delta="-1">−</button> '+item.qty+' <button class="small-button" data-action="cart-qty" data-index="'+index+'" data-delta="1">+</button></div><button class="link-button" data-action="remove-cart" data-index="'+index+'">Hapus</button></div></article>').join('');
    const threshold=Number(state.settings.freeShippingSubtotal||70000),free=cartSubtotal()>=threshold,shipping=shippingEstimate(0,cartSubtotal());
    showModal('<div class="modal-eyebrow">RACIKANMU</div><h2 class="modal-title" id="modalTitle">Tas pesanan</h2><p class="modal-lead">Tidak ada minimum belanja. Ongkir '+money(state.settings.shippingFee??BASE.settings.shippingFee)+' untuk semua jarak dan gratis jika subtotal produk mencapai '+money(threshold)+'.</p>'+(rows||'<div class="admin-empty">Tas masih kosong.</div>')+'<div class="modal-summary"><div class="summary-row"><span>Subtotal produk</span><b>'+money(cartSubtotal())+'</b></div><div class="summary-row"><span>Ongkir</span><b>'+(free?'Gratis':money(shipping))+'</b></div><div class="summary-row total"><span>Total</span><b>'+money(cartSubtotal()+shipping)+'</b></div></div><div class="modal-actions"><button class="button button-quiet" data-action="close">Lanjut pilih</button><button class="button button-gold" data-action="checkout" '+(!state.cart.length?'disabled':'')+'>Isi data, bayar & kirim bukti ↗</button></div>');
  }
  function checkoutForm(){
    if(!state.cart.length){openCart();return;}
    const customer=currentCustomer(),address=customer?.addresses?.[0]||'';
    const packages=cartPackages(),delivery=estimateDelivery(packages),subtotal=cartSubtotal(),ship=shippingEstimate(0,subtotal),total=subtotal+ship,threshold=money(state.settings.freeShippingSubtotal||70000);
    showModal('<div class="modal-eyebrow">OPEN ORDER · '+escapeHTML(dateLabel(todayISO()))+'</div><h2 class="modal-title" id="modalTitle">Pesan & bayar</h2><p class="modal-lead">Satu form untuk data, pembayaran, dan bukti. Pesan tanpa akun atau masuk agar alamat tersimpan otomatis.</p><form id="checkoutForm"><div class="checkout-columns"><section class="checkout-section"><h3>Data pengantaran</h3><div class="field"><label for="customerName">Nama penerima *</label><input id="customerName" name="name" required maxlength="80" value="'+escapeHTML(customer?.name||'')+'" autocomplete="name"></div><div class="field"><label for="customerWa">Nomor WhatsApp *</label><input id="customerWa" name="phone" inputmode="tel" required maxlength="20" value="'+escapeHTML(customer?.phone||'')+'" placeholder="08xxxxxxxxxx" autocomplete="tel"></div><div class="field"><label for="customerAddress">Alamat lengkap *</label><textarea id="customerAddress" name="address" required rows="2" placeholder="Jalan, nomor rumah, kelurahan, kecamatan" autocomplete="street-address">'+escapeHTML(address)+'</textarea></div><div class="field"><label>Estimasi pengantaran</label><div class="read-only-card">'+escapeHTML(dateLabel(delivery))+'</div></div><div class="field"><label for="orderNote">Catatan (opsional)</label><input id="orderNote" name="note" maxlength="240" placeholder="Patokan rumah atau catatan untuk kurir"></div>'+(customer?'<label class="checkbox-row"><input type="checkbox" name="saveAddress" checked><span>Simpan alamat ini ke profil</span></label>':'')+'</section><section class="checkout-section"><h3>Pembayaran QRIS</h3><div class="checkout-payment"><div class="qr-box">'+qrisHtml()+'</div><div class="payee-card"><small>Bayar atas nama</small><strong>'+escapeHTML(state.settings.payee||'Pemilik belum mengatur nama')+'</strong></div><p class="field-hint">'+escapeHTML(state.settings.paymentNote||'Scan QRIS sesuai total pembayaran.')+'</p></div><div class="field"><label for="payerName">Nama pada pembayaran *</label><input id="payerName" name="payerName" maxlength="80" required placeholder="Nama yang muncul di bukti transfer"></div><div class="field"><label for="paymentProof">Foto bukti pembayaran *</label><input id="paymentProof" name="paymentProof" type="file" accept="image/*" required><small>Foto dikecilkan otomatis supaya cepat diunggah.</small></div><div class="shipping-summary"><span>Ongkir</span><b>'+(ship===0?'Gratis':money(ship))+'</b><small>'+(ship===0?'Gratis karena subtotal produk mencapai '+threshold:money(state.settings.shippingFee??BASE.settings.shippingFee)+' · gratis mulai '+threshold)+'</small></div></section></div><div class="modal-summary"><div class="summary-row"><span>Subtotal produk · '+packages+' pouch × 200 g</span><b>'+money(subtotal)+'</b></div><div class="summary-row"><span>Ongkir</span><b>'+(ship===0?'Gratis':money(ship))+'</b></div><div class="summary-row total"><span>Total pembayaran</span><b>'+money(total)+'</b></div></div><div class="warning-note">Open PO dibuat hari ini. Pengiriman paling cepat '+escapeHTML(dateLabel(delivery))+'. Bukti bayar menunggu verifikasi admin.</div><div class="modal-actions"><button type="button" class="button button-quiet" data-action="cart">← Kembali ke tas</button><button class="button button-gold" type="submit">Buat pesanan & kirim bukti ↗</button></div></form>');
  }
  function openAccount(){
    const customer=currentCustomer();if(customer){renderCustomerProfile(customer);return;}
    if(ownerAuthorized()){renderAdmin(activeAdminTab);return;}
    const isRegister=activeStep==='register';
    showModal('<div class="modal-eyebrow">AKUN · OPSIONAL</div><h2 class="modal-title" id="modalTitle">'+(isRegister?'Buat profil pelanggan':'Masuk dengan WhatsApp')+'</h2><p class="modal-lead">Gunakan nomor WhatsApp dan PIN untuk menyimpan alamat serta riwayat. Pemesanan tamu tetap bisa.</p><div class="tab-row"><button data-action="account-tab" data-tab="login" class="'+(!isRegister?'active':'')+'">Masuk</button><button data-action="account-tab" data-tab="register" class="'+(isRegister?'active':'')+'">Daftar</button></div><form id="customerForm">'+(isRegister?'<div class="field"><label for="profileName">Nama lengkap</label><input id="profileName" name="name" required maxlength="80"></div>':'')+'<div class="field"><label for="profileWa">Nomor WhatsApp</label><input id="profileWa" name="phone" inputmode="tel" required placeholder="08xxxxxxxxxx"></div><div class="field"><label for="profilePin">PIN 6 digit</label><input id="profilePin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="current-password"></div>'+(isRegister?'<div class="field"><label for="profileAddress">Alamat utama (opsional)</label><textarea id="profileAddress" name="address" rows="2"></textarea></div>':'')+'<button class="button button-gold" type="submit">'+(isRegister?'Buat akun':'Masuk')+' ↗</button></form><div class="warning-note">'+(cloudReady?'Akun dan alamat tersimpan online, bisa dibuka di perangkat lain.':'Akun hanya dapat digunakan setelah server tersambung.')+'</div>');
  }
  function renderCustomerProfile(customer){
    const addresses=(customer.addresses||[]).map((address,index)=>'<div class="account-address"><p>'+escapeHTML(address)+'</p><button data-action="remove-address" data-index="'+index+'">Hapus</button></div>').join('')||'<p class="admin-empty">Belum ada alamat tersimpan.</p>';
    const orders=state.orders.filter(order=>normalizedPhone(order.customerPhone)===customer.phone).map(order=>{const change=canCustomerChangeOrder(order)?'<button class="small-button" data-action="edit-customer-order" data-id="'+escapeHTML(order.id)+'">Ubah data</button><button class="small-button" data-action="cancel-customer-order" data-id="'+escapeHTML(order.id)+'">Batalkan</button>':'';return '<article class="account-order"><div class="account-order-head"><span>'+escapeHTML(order.id)+'</span><span>'+escapeHTML(order.status)+'</span></div><p>'+escapeHTML(dateLabel(order.createdAt))+' · '+money(order.total)+'<br>'+order.items.map(item=>item.weight+' g × '+item.qty+' pouch · '+escapeHTML(seasoningLabel(item))).join('<br>')+'</p><div class="admin-order-actions"><button class="small-button" data-action="receipt" data-id="'+escapeHTML(order.id)+'">Lihat struk</button><button class="small-button" data-action="payment" data-id="'+escapeHTML(order.id)+'">Pembayaran</button>'+change+'</div></article>';}).join('')||'<p class="admin-empty">Belum ada pesanan dengan profil ini.</p>';
    showModal('<div class="modal-eyebrow">AKUN PELANGGAN</div><h2 class="modal-title" id="modalTitle">Halo, '+escapeHTML(customer.name)+'</h2><p class="modal-lead">WhatsApp: '+escapeHTML(customer.phone)+' · Riwayat pesanan tersimpan online dan dapat dibuka dari perangkat lain.</p><form id="addAddressForm"><div class="field"><label for="newAddress">Tambah alamat</label><textarea id="newAddress" name="address" rows="2" required></textarea></div><button class="small-button primary" type="submit">Simpan alamat</button></form><div style="display:grid;gap:7px;margin:12px 0">'+addresses+'</div><h3 style="color:#6f1824;font-family:Georgia,serif">Riwayat pesanan</h3>'+orders+'<div class="modal-actions"><button class="small-button" data-action="logout-customer">Keluar akun</button><button class="button button-quiet" data-action="close">Tutup</button></div>');
  }

  function randomSalt(){
    const bytes=new Uint8Array(16);
    if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);
    else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
    return Array.from(bytes).map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function hashPin(pin,salt){
    const input=salt+':'+pin;
    if(globalThis.crypto?.subtle?.digest){
      const bytes=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(input));
      return Array.from(new Uint8Array(bytes)).map(x=>x.toString(16).padStart(2,'0')).join('');
    }
    // Local preview fallback only; this is not suitable for production authentication.
    let output='';
    for(let round=0;round<4;round++){
      let hash=2166136261;
      for(const char of input+':'+round){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
      output+=(hash>>>0).toString(16).padStart(8,'0');
    }
    return output;
  }
  async function handleCustomerForm(form){
    const data=new FormData(form),phone=normalizedPhone(data.get('phone')),pin=String(data.get('pin')||'');
    if(phone.length<8||phone.length>15){toast('Periksa nomor WhatsApp.');return;}
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Coba lagi setelah koneksi pulih.');return;}
    if(cloudReady){
      try{
        if(activeStep==='register'){
          const user=await CLOUD.registerCustomer({phone,pin,name:String(data.get('name')||'').trim(),address:String(data.get('address')||'').trim()});
          applyCloudData(user);closeModal();toast('Akun tersimpan online dan bisa dibuka di perangkat lain.');return;
        }
        const result=await CLOUD.login({phone,pin});
        if(result.user.role==='owner'){
          applyCloudData(result.user,result.ownerData);activeAdminTab='orders';renderAdmin('orders');toast('Berhasil masuk ke dashboard pemilik.');return;
        }
        applyCloudData(result.user);closeModal();toast('Berhasil masuk. Alamat dan riwayat tersimpan online.');return;
      }catch(error){toast(error.message);return;}
    }
    let customer=state.customers.find(item=>item.phone===phone);
    if(activeStep==='register'){
      if(customer){toast('Nomor ini sudah terdaftar. Silakan masuk.');activeStep='login';openAccount();return;}
      const salt=randomSalt(),name=String(data.get('name')||'').trim(),address=String(data.get('address')||'').trim();
      customer={phone,name,salt,pinHash:await hashPin(pin,salt),addresses:address?[address]:[],createdAt:new Date().toISOString()};state.customers.push(customer);persist();sessionStorage.setItem(CUSTOMER_SESSION,phone);closeModal();toast('Akun pelanggan tersimpan di browser ini.');return;
    }
    const owner=ownerAccount();
    if(owner&&phone===owner.phone&&await hashPin(pin,owner.salt)===owner.pinHash){sessionStorage.setItem(OWNER_SESSION,'active');activeAdminTab='orders';renderAdmin('orders');toast('Berhasil masuk ke akun pemilik.');return;}
    if(!customer||await hashPin(pin,customer.salt)!==customer.pinHash){toast('Nomor WhatsApp atau PIN tidak cocok.');return;}
    sessionStorage.setItem(CUSTOMER_SESSION,phone);closeModal();toast('Berhasil masuk. Alamat tersimpan siap digunakan.');
  }
  function ownerAccount(){
    if(cloudMode)return cloudRole==='owner'?(state.owner||cloudUser):null;
    try{return JSON.parse(localStorage.getItem(OWNER_STORE)||'null');}catch(_){return null;}
  }
  function openOwner(){
    if(ownerAuthorized()){renderAdmin(activeAdminTab);return;}
    if(CLOUD.enabled&&!cloudReady){showModal('<div class="modal-eyebrow">AKUN PEMILIK</div><h2 class="modal-title" id="modalTitle">Server belum siap</h2><p class="modal-lead">Hubungkan D1 ke Worker terlebih dahulu. Akun pemilik belum dapat dibuat sebelum server tersambung.</p><button class="button button-quiet" data-action="close">Tutup</button>');return;}
    const account=ownerAccount();
    if(cloudMode&&!cloudOwnerExists){
      showModal('<div class="modal-eyebrow">AKUN PEMILIK KHUSUS</div><h2 class="modal-title" id="modalTitle">Daftarkan akun pemilik</h2><p class="modal-lead">Buat satu akun dengan nomor WhatsApp admin dan PIN 6 digit. Pendaftaran hanya tersedia sekali dan perlu kode aktivasi sekali pakai dari pengaturan Cloudflare.</p><form id="ownerSetupForm"><div class="field"><label for="ownerName">Nama pemilik</label><input id="ownerName" name="name" required maxlength="80"></div><div class="field"><label for="ownerPhone">WhatsApp pemilik</label><input id="ownerPhone" name="phone" inputmode="tel" required placeholder="08xxxxxxxxxx"></div><div class="field"><label for="ownerPin">PIN pemilik · 6 digit</label><input id="ownerPin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="new-password"></div><div class="field"><label for="ownerPinConfirm">Ulangi PIN</label><input id="ownerPinConfirm" name="confirm" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required></div><div class="field"><label for="ownerSetupCode">Kode aktivasi sekali pakai</label><input id="ownerSetupCode" name="setupCode" type="password" required autocomplete="off"></div><button class="button button-gold" type="submit">Simpan akun pemilik ↗</button></form><div class="warning-note">Kode ini hanya untuk pendaftaran pertama. Sesudah akun dibuat, masuk berikutnya cukup dengan WhatsApp dan PIN.</div>');return;
    }
    if(!account&&!cloudMode){
      showModal('<div class="modal-eyebrow">AKUN PEMILIK KHUSUS</div><h2 class="modal-title" id="modalTitle">Buat akun pemilik</h2><p class="modal-lead">Akun ini untuk pesanan, stok, konten, dan laporan keuangan. Daftarkan WhatsApp pemilik dan PIN 6 digit.</p><form id="ownerSetupForm"><div class="field"><label for="ownerName">Nama pemilik</label><input id="ownerName" name="name" required maxlength="80"></div><div class="field"><label for="ownerPhone">WhatsApp pemilik</label><input id="ownerPhone" name="phone" inputmode="tel" required placeholder="08xxxxxxxxxx"></div><div class="field"><label for="ownerPin">PIN pemilik · 6 digit</label><input id="ownerPin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="new-password"></div><div class="field"><label for="ownerPinConfirm">Ulangi PIN</label><input id="ownerPinConfirm" name="confirm" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required></div><button class="button button-gold" type="submit">Simpan akun pemilik ↗</button></form><div class="warning-note">Akun demo tersimpan di browser ini saja.</div>');return;
    }
    showModal('<div class="modal-eyebrow">AKUN PEMILIK</div><h2 class="modal-title" id="modalTitle">Masuk ke dashboard</h2><p class="modal-lead">Masuk dengan nomor WhatsApp dan PIN pemilik.</p><form id="ownerLoginForm"><div class="field"><label for="ownerPhone">Nomor WhatsApp</label><input id="ownerPhone" name="phone" inputmode="tel" required value="'+escapeHTML(account?.phone||'')+'"></div><div class="field"><label for="ownerPin">PIN pemilik</label><input id="ownerPin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" required autocomplete="current-password"></div><button class="button button-gold" type="submit">Masuk ke dashboard ↗</button></form><div class="warning-note">Data pesanan dan laporan hanya tampil setelah pemilik masuk.</div>');
  }
  async function handleOwnerSetup(form){
    const data=new FormData(form),phone=normalizedPhone(data.get('phone')),pin=String(data.get('pin')||'');
    if(phone.length<8||phone.length>15||pin.length!==6){toast('Isi WhatsApp valid dan PIN 6 digit.');return;}
    if(pin!==String(data.get('confirm')||'')){toast('PIN belum sama.');return;}
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Akun tidak disimpan. Coba lagi nanti.');return;}
    if(cloudReady){
      try{const ownerData=await CLOUD.registerOwner({name:String(data.get('name')||'Pemilik').trim(),phone,pin,setupCode:String(data.get('setupCode')||'')});applyCloudData(CLOUD.user,ownerData);activeAdminTab='orders';renderAdmin('orders');toast('Akun pemilik dan dashboard tersimpan online. Hapus kode aktivasi di Cloudflare sekarang.');}
      catch(error){toast(error.message);}return;
    }
    if(ownerAccount()){toast('Akun pemilik sudah dibuat di browser ini.');return;}
    const salt=randomSalt(),account={name:String(data.get('name')||'Pemilik').trim(),phone,salt,pinHash:await hashPin(pin,salt)};
    localStorage.setItem(OWNER_STORE,JSON.stringify(account));sessionStorage.setItem(OWNER_SESSION,'active');closeModal();renderAdmin('orders');toast('Akun pemilik demo berhasil dibuat.');
  }
  async function handleOwnerLogin(form){
    const data=new FormData(form),account=ownerAccount(),phone=normalizedPhone(data.get('phone')),pin=String(data.get('pin')||'');
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Coba masuk lagi nanti.');return;}
    if(cloudReady){
      try{const result=await CLOUD.login({phone,pin});if(result.user.role!=='owner'){await CLOUD.logout();toast('Nomor tersebut bukan akun pemilik.');return;}applyCloudData(result.user,result.ownerData);activeAdminTab='orders';renderAdmin('orders');toast('Berhasil masuk ke dashboard pemilik.');}
      catch(error){toast(error.message);}return;
    }
    if(!account||phone!==account.phone||await hashPin(pin,account.salt)!==account.pinHash){toast('WhatsApp atau PIN pemilik tidak cocok.');return;}
    sessionStorage.setItem(OWNER_SESSION,'active');activeAdminTab='orders';renderAdmin('orders');toast('Berhasil masuk ke dashboard pemilik.');
  }
  function itemCopy(item){return {...item,mix:item.mix.map(row=>({...row}))};}
  async function submitOrder(form){
    const data=new FormData(form),customer=currentCustomer(),packages=cartPackages(),deliveryDate=estimateDelivery(packages);
    const address=String(data.get('address')||'').trim(),name=String(data.get('name')||'').trim(),phone=normalizedPhone(data.get('phone')),payer=String(data.get('payerName')||'').trim(),file=data.get('paymentProof');
    if(!address||!name||phone.length<8||!payer){toast('Isi nama, WhatsApp, alamat, dan nama pada pembayaran.');return;}
    if(!file||!file.type?.startsWith('image/')){toast('Pilih foto bukti pembayaran terlebih dahulu.');return;}
    if(!state.settings.qrisImage||!String(state.settings.payee||'').trim()){toast('QRIS atau nama penerima belum diatur pemilik.');return;}
    let proof;try{proof=await compressImage(file,900,.68);}catch(_){toast('Foto bukti tidak dapat dibaca. Coba pilih gambar lain.');return;}
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Pesanan belum dikirim; coba lagi setelah beberapa saat.');return;}
    const submitButton=$('#checkoutForm button[type="submit"]');if(submitButton){submitButton.disabled=true;submitButton.textContent='Menyimpan pesanan…';}
    if(cloudReady){
      try{
        const saved=await CLOUD.placeOrder({name,phone,address,note:String(data.get('note')||'').trim(),saveAddress:Boolean(customer&&data.get('saveAddress')),items:state.cart});
        const order=saved.order;state.stock=saved.stock;state.orders.unshift(order);rememberGuestOrder(order);
        if(customer&&data.get('saveAddress')){customer.name=name;if(!customer.addresses.includes(address))customer.addresses.unshift(address);}
        state.cart=[];try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}
        updateCartUi();renderCrackers();
        try{const payment=await CLOUD.submitPayment(order.id,{guestAccessKey:order.guestAccessKey||'',payerName:payer,proof});Object.assign(order,payment.order);try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}closeModal();openReceipt(order.id);toast('Pesanan dan bukti pembayaran tersimpan. Admin akan memeriksa pembayaran.');}
        catch(error){closeModal();openPayment(order.id);toast('Pesanan sudah tercatat; bukti belum terkirim. Kirim ulang dari jendela pembayaran: '+error.message);}return;
      }catch(error){toast(error.message);if(submitButton){submitButton.disabled=false;submitButton.textContent='Buat pesanan & kirim bukti ↗';}return;}
    }
    const subtotal=cartSubtotal(),shipping=shippingEstimate(0,subtotal),id='KSB-'+todayISO().replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,6).toUpperCase(),now=new Date();
    const items=state.cart.map(item=>({...itemCopy(item),unitCost:totalHpp(item)}));
    for(const item of items){for(const part of item.mix){const used=part.grams*item.qty;if(stockGrams(part.id)<used){toast('Stok '+part.name+' kurang. Pemilik perlu memperbarui stok.');if(submitButton){submitButton.disabled=false;submitButton.textContent='Buat pesanan & kirim bukti ↗';}return;}}}
    for(const item of items)for(const part of item.mix)state.stock[part.id]=Math.max(0,stockGrams(part.id)-part.grams*item.qty);
    const order={id,createdAt:now.toISOString(),paidAt:null,customerName:name,customerPhone:phone,address,note:String(data.get('note')||'').trim(),items,packages,subtotal,shipping,total:subtotal+shipping,deliveryDate,status:'Menunggu verifikasi pembayaran',paymentStatus:'Menunggu verifikasi',payerName:payer,proof,courierActualCost:null,ownerNote:''};
    state.orders.unshift(order);rememberGuestOrder(order);
    if(customer&&data.get('saveAddress')){customer.name=name;if(!customer.addresses.includes(address))customer.addresses.unshift(address);}
    state.cart=[];persist();updateCartUi();renderCrackers();closeModal();openReceipt(id);toast('Pesanan dan bukti pembayaran tersimpan. Admin akan memeriksa pembayaran.');
  }
  function compressImage(file,max=1100,quality=.76){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onerror=reject;img.onload=()=>{const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',quality));};img.src=reader.result;};reader.readAsDataURL(file);});}
  function qrisHtml(){return state.settings.qrisImage?'<img src="'+state.settings.qrisImage+'" alt="QRIS pembayaran">':'<div class="admin-empty"><b>QRIS belum dimasukkan</b><br>Pemilik unggah QRIS pada Pengaturan.</div>';}
  async function openPayment(id){
    const order=state.orders.find(item=>item.id===id);if(!order)return;
    if(order.proofAvailable&&!order.proof&&cloudReady){try{const saved=await CLOUD.lookupOrder(id,false,order.guestAccessKey||'');Object.assign(order,saved.order);}catch(error){toast(error.message);return;}}
    showModal('<div class="modal-eyebrow">PESANAN '+escapeHTML(order.id)+'</div><h2 class="modal-title" id="modalTitle">Satu langkah lagi</h2><p class="modal-lead">Estimasi pengantaran: '+escapeHTML(dateLabel(order.deliveryDate))+'. Setelah bayar, unggah bukti untuk menunggu konfirmasi.</p><div class="payment-layout"><div><div class="qr-box">'+qrisHtml()+'</div><div class="payee-card"><small>Atas nama pembayaran</small><strong>'+escapeHTML(state.settings.payee||'Belum diatur pemilik')+'</strong></div></div><div><div class="payment-total">'+money(order.total)+'</div><div class="field"><label for="payerName">Nama pada pembayaran</label><input id="payerName" value="'+escapeHTML(order.payerName||'')+'" maxlength="80"></div><div class="field"><label for="proofFile">Foto bukti pembayaran</label><input id="proofFile" type="file" accept="image/*"><small>'+escapeHTML(state.settings.paymentNote)+'</small></div>'+(order.proof?'<img class="proof-preview" src="'+order.proof+'" alt="Bukti pembayaran">':'')+'<button class="button button-gold" data-action="upload-proof" data-id="'+escapeHTML(id)+'">Kirim bukti pembayaran</button></div></div><div class="receipt-actions"><button class="small-button" data-action="receipt" data-id="'+escapeHTML(order.id)+'">Lihat / cetak struk</button><button class="small-button" data-action="order-history">Riwayat pesanan</button></div>'+whatsAppOrderLinks(order)+'<p class="warning-note">Pembayaran belum dianggap berhasil sampai diverifikasi pemilik. Kode pesanan: <b>'+escapeHTML(order.id)+'</b></p>');
  }
  async function showPaymentProof(id){const order=state.orders.find(item=>item.id===id);if(!order)return;if(!order.proof&&cloudReady){try{const saved=await CLOUD.lookupOrder(id);Object.assign(order,saved.order);}catch(error){toast(error.message);return;}}showModal('<div class="modal-eyebrow">BUKTI PEMBAYARAN</div><h2 class="modal-title" id="modalTitle">'+escapeHTML(order.id)+'</h2>'+(order.proof?'<img class="proof-preview" style="width:min(100%,520px);max-height:70vh;object-fit:contain" src="'+order.proof+'" alt="Bukti pembayaran '+escapeHTML(order.id)+'">':'<div class="admin-empty">Pelanggan belum mengunggah bukti pembayaran.</div>')+'<p class="field-hint">Nama pengirim: '+escapeHTML(order.payerName||'Belum diisi')+' · '+escapeHTML(order.paymentStatus)+'</p><div class="modal-actions"><button class="small-button" data-action="receipt" data-id="'+escapeHTML(id)+'">Lihat struk</button><button class="button button-quiet" data-action="close">Tutup</button></div>');}
  async function uploadProof(id){
    const order=state.orders.find(item=>item.id===id),file=$('#proofFile')?.files?.[0],payer=String($('#payerName')?.value||'').trim();if(!order)return;
    if(!payer){toast('Isi nama pengirim pembayaran.');$('#payerName').focus();return;}
    if(!file&&!order.proof){toast('Pilih foto bukti pembayaran.');return;}
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Bukti belum dikirim; coba lagi setelah koneksi pulih.');return;}
    let proof=order.proof;
    if(file){if(!file.type.startsWith('image/')){toast('Bukti pembayaran harus berupa gambar.');return;}try{proof=await compressImage(file,900,.68);}catch(_){toast('Foto bukti tidak dapat dibaca.');return;}}
    if(cloudReady){
      try{const saved=await CLOUD.submitPayment(id,{guestAccessKey:order.guestAccessKey||'',payerName:payer,proof});Object.assign(order,saved.order);try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}openPayment(id);toast('Bukti pembayaran tersimpan online.');}
      catch(error){toast(error.message);}return;
    }
    order.payerName=payer;order.proof=proof;
    order.paymentStatus='Menunggu verifikasi';order.status='Menunggu verifikasi pembayaran';persist();openPayment(id);toast('Bukti tersimpan di browser demo.');
  }
  function openReceipt(id){
    const order=state.orders.find(item=>item.id===id);if(!order){toast('Pesanan tidak ditemukan.');return;}
    const itemRows=order.items.map(item=>'<tr><td>'+item.weight+' g · '+escapeHTML(item.seasoningMode==='custom'?'Racik sendiri':'Signature Trio · '+(item.signatureName||'rekomendasi owner'))+'<small>'+item.mix.map(row=>escapeHTML(row.name)+' '+fmtNumber(row.grams)+' g').join('<br>')+'<br>'+escapeHTML(seasoningLabel(item))+'<br>'+escapeHTML(totalSeasoningLabel(item.weight,itemSeasonings(item),item.seasoningVersion===2?200:100))+'</small></td><td>'+item.qty+' pouch</td><td>'+money(item.price)+'</td><td>'+money(itemTotal(item))+'</td></tr>').join('');
    showModal('<div class="receipt-head"><img src="'+escapeHTML(brandImage())+'" alt="Logo usaha"><div><strong>KERUPUK SEBLAK BANDUNG PREMIUM</strong><small>Kriuk Bandung · Semangat untuk mandiri</small></div></div><h2 class="modal-title" id="modalTitle" style="margin-top:18px">Struk pesanan</h2><div class="receipt-meta"><span>'+escapeHTML(new Date(order.createdAt).toLocaleString('id-ID'))+'</span><b>'+escapeHTML(order.id)+'</b></div><div class="receipt-box"><b>Pengantaran:</b> '+escapeHTML(dateLabel(order.deliveryDate))+'<br><b>Penerima:</b> '+escapeHTML(order.customerName)+'<br><b>WhatsApp:</b> '+escapeHTML(order.customerPhone)+'<br><b>Alamat:</b> '+escapeHTML(order.address)+'</div><div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Racikan</th><th>Jumlah</th><th>Harga</th><th>Total</th></tr></thead><tbody>'+itemRows+'</tbody></table></div><div class="modal-summary"><div class="summary-row"><span>Subtotal produk</span><b>'+money(order.subtotal)+'</b></div><div class="summary-row"><span>Ongkir</span><b>'+(order.shipping?money(order.shipping):'Gratis')+'</b></div><div class="summary-row total"><span>Total</span><b>'+money(order.total)+'</b></div></div><div class="receipt-status">Pembayaran: '+escapeHTML(order.paymentStatus)+'<br>Status: '+escapeHTML(order.status)+'</div><div class="receipt-actions"><button class="button button-gold" data-action="print">Cetak / simpan PDF</button><button class="button button-quiet" data-action="payment" data-id="'+escapeHTML(id)+'">Pembayaran</button><button class="small-button" data-action="order-history">Pesanan saya</button></div>'+whatsAppOrderLinks(order)+'<p class="field-hint">'+(currentCustomer()?'Riwayat akun dapat dibuka dari perangkat lain dengan masuk memakai akun yang sama.':'Riwayat pesanan tamu tersimpan pada browser perangkat ini. Buat akun dengan nomor WhatsApp yang sama untuk melihat pesanan di perangkat lain.')+'</p>');
  }
  function readGuestHistory(){try{const rows=JSON.parse(localStorage.getItem(GUEST_HISTORY)||'[]');return Array.isArray(rows)?rows.filter(row=>row&&typeof row.id==='string'&&typeof row.key==='string'&&row.key.length>=32).slice(0,30):[];}catch(_){return [];}}
  function rememberGuestOrder(order){if(currentCustomer()||!order?.id)return;const rows=readGuestHistory().filter(row=>row.id!==order.id);if(!order.guestAccessKey)order.guestAccessKey=randomHex(32);rows.unshift({id:order.id,key:String(order.guestAccessKey)});try{localStorage.setItem(GUEST_HISTORY,JSON.stringify(rows.slice(0,10)));}catch(_){toast('Riwayat tamu tidak dapat disimpan pada perangkat ini. Simpan nomor struk.');}}
  function clearGuestHistory(){if(!window.confirm('Hapus riwayat tamu dari browser perangkat ini? Pesanan di server dan dashboard admin tidak terhapus.'))return;const ids=new Set(readGuestHistory().map(row=>row.id));localStorage.removeItem(GUEST_HISTORY);state.orders=state.orders.filter(order=>!ids.has(order.id));try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}renderGuestHistory([]);}
  function renderGuestHistory(orders){
    const cards=orders.map(order=>{const editable=canCustomerChangeOrder(order),change=editable?'<button class="small-button" data-action="edit-customer-order" data-id="'+escapeHTML(order.id)+'">Ubah data antar</button><button class="small-button" data-action="cancel-customer-order" data-id="'+escapeHTML(order.id)+'">Batalkan</button>':'';return '<article class="account-order"><div class="account-order-head"><span>'+escapeHTML(order.id)+'</span><span>'+escapeHTML(order.status)+'</span></div><p>'+escapeHTML(dateLabel(order.createdAt))+' · '+money(order.total)+'<br>Pembayaran: '+escapeHTML(order.paymentStatus)+'<br>Antar: '+escapeHTML(dateLabel(order.deliveryDate))+'<br>'+order.items.map(item=>item.weight+' g × '+item.qty+' pouch · '+escapeHTML(seasoningLabel(item))).join('<br>')+'</p><div class="admin-order-actions"><button class="small-button" data-action="receipt" data-id="'+escapeHTML(order.id)+'">Lihat struk</button><button class="small-button" data-action="payment" data-id="'+escapeHTML(order.id)+'">Pembayaran</button>'+change+'</div></article>';}).join('');
    showModal('<div class="modal-eyebrow">RIWAYAT DI PERANGKAT INI</div><h2 class="modal-title" id="modalTitle">Pesanan saya</h2><p class="modal-lead">Riwayat tamu menyimpan 10 pesanan terbaru di browser perangkat ini. Untuk membukanya dari perangkat lain, buat atau masuk ke akun pelanggan dengan WhatsApp yang sama. Jika perangkat dipakai bersama, hapus riwayat setelah selesai.</p>'+(cards||'<div class="admin-empty">Belum ada riwayat pesanan di perangkat ini.</div>')+'<div class="modal-actions guest-history-actions"><button class="small-button" data-action="account-tab" data-tab="register">Buat akun</button><button class="small-button" data-action="clear-guest-history">Hapus riwayat</button><button class="button button-quiet" data-action="close">Tutup</button></div>');
  }
  async function openOrderHistory(){
    const customer=currentCustomer();if(customer){renderCustomerProfile(customer);return;}
    const refs=readGuestHistory().slice(0,10);if(!refs.length){renderGuestHistory([]);return;}
    if(CLOUD.enabled&&!cloudReady){showModal('<div class="modal-eyebrow">RIWAYAT PESANAN</div><h2 class="modal-title" id="modalTitle">Server belum tersambung</h2><p class="error-note">Riwayat tersimpan di Cloudflare. Periksa koneksi lalu buka kembali halaman ini.</p><button class="button button-quiet" data-action="close">Tutup</button>');return;}
    const found=await Promise.all(refs.map(async ref=>{const cached=state.orders.find(order=>order.id===ref.id);if(cached)return cached;if(!cloudReady)return null;try{const result=await CLOUD.lookupOrder(ref.id,true,ref.key);return {...result.order,guestAccessKey:ref.key};}catch(_){return null;}}));
    const orders=found.filter(Boolean);for(const order of orders)if(!state.orders.some(item=>item.id===order.id))state.orders.push(order);renderGuestHistory(orders);
  }

  function canCustomerChangeOrder(order){return ['Menunggu pembayaran','Menunggu verifikasi pembayaran','Pembayaran diverifikasi'].includes(order.status)&&order.paymentStatus!=='Lunas terkonfirmasi';}
  function customerEditOrder(id){const order=state.orders.find(item=>item.id===id);if(!order||!canCustomerChangeOrder(order)){toast('Pesanan ini sudah diproses. Hubungi admin bila perlu perubahan.');return;}
    showModal('<div class="modal-eyebrow">UBAH PESANAN</div><h2 class="modal-title" id="modalTitle">Perbarui data pengantaran</h2><p class="modal-lead">Nomor WhatsApp dan racikan produk tidak dapat diubah di sini. Untuk mengganti racikan, batalkan lalu buat pesanan baru.</p><form id="customerOrderForm"><input type="hidden" name="id" value="'+escapeHTML(id)+'"><div class="field"><label>Nama penerima</label><input name="name" required maxlength="80" value="'+escapeHTML(order.customerName)+'"></div><div class="field"><label>Alamat lengkap</label><textarea name="address" required rows="3" maxlength="1000">'+escapeHTML(order.address)+'</textarea></div><div class="field"><label>Catatan</label><textarea name="note" rows="2" maxlength="500">'+escapeHTML(order.note||'')+'</textarea></div><div class="modal-actions"><button type="button" class="button button-quiet" data-action="close">Kembali</button><button class="button button-gold" type="submit">Simpan perubahan</button></div></form>');
  }
  async function saveCustomerOrder(form){const data=new FormData(form),id=String(data.get('id')),order=state.orders.find(item=>item.id===id);if(!order)return;
    const patch={action:'edit',guestAccessKey:order.guestAccessKey||'',name:String(data.get('name')||'').trim(),address:String(data.get('address')||'').trim(),note:String(data.get('note')||'').trim()};
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Perubahan belum tersimpan.');return;}
    try{if(cloudReady){const saved=await CLOUD.updateCustomerOrder(id,patch);Object.assign(order,saved.order);try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}}else{Object.assign(order,{customerName:patch.name,address:patch.address,note:patch.note});persist();}toast('Data pesanan diperbarui.');await openOrderHistory();}
    catch(error){toast(error.message);}
  }
  async function cancelCustomerOrder(id){const order=state.orders.find(item=>item.id===id);if(!order)return;if(!canCustomerChangeOrder(order)){toast('Pesanan ini sudah diproses atau dibayar terkonfirmasi. Hubungi admin.');return;}const paymentNotice=order.proof?' Bukti pembayaran yang sudah diunggah tetap tersimpan; hubungi admin untuk kepastian pengembalian dana.':'';if(!window.confirm('Batalkan pesanan '+id+'? Stok akan dikembalikan dan pesanan disimpan di riwayat sebagai dibatalkan.'+paymentNotice))return;
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Pembatalan belum tersimpan.');return;}
    try{if(cloudReady){const saved=await CLOUD.updateCustomerOrder(id,{action:'cancel',guestAccessKey:order.guestAccessKey||''});Object.assign(order,saved.order);try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){}}else{order.status='Dibatalkan';order.excludedFromFinance=true;order.financeExclusionReason='Dibatalkan oleh pelanggan';order.financeExcludedAt=new Date().toISOString();for(const item of order.items||[])for(const part of item.mix||[])state.stock[part.id]=(Number(state.stock[part.id])||0)+Number(part.grams||0)*Number(item.qty||0);persist();}toast('Pesanan dibatalkan. Pesanan masih terlihat di riwayat.');await openOrderHistory();}
    catch(error){toast(error.message);}
  }
  function whatsAppOrderLinks(order){
    const items=(order.items||[]).map(item=>`• ${item.weight} g × ${item.qty} pouch — ${seasoningLabel(item)}`).join('\n');
    const message=`Halo admin, saya ingin konfirmasi pesanan Kerupuk Seblak Bandung Premium.\n\nNo. pesanan: ${order.id}\nNama: ${order.customerName}\nWhatsApp: ${order.customerPhone}\nIsi pesanan:\n${items}\n\nSubtotal: ${money(order.subtotal)}\nOngkir: ${order.shipping?money(order.shipping):'Gratis'}\nTotal: ${money(order.total)}\nJadwal antar: ${dateLabel(order.deliveryDate)}\nAlamat: ${order.address}\nStatus pembayaran: ${order.paymentStatus}`;
    const encoded=encodeURIComponent(message);
    return '<div class="wa-order-links"><strong>Konfirmasi pesanan melalui WhatsApp</strong><p>Pesan struk akan terisi otomatis. Tekan <b>Kirim</b> di WhatsApp untuk mengirimkannya.</p><a target="_blank" rel="noopener noreferrer" href="https://wa.me/6289504150803?text='+encoded+'">Chat Iqbal</a><a target="_blank" rel="noopener noreferrer" href="https://wa.me/6281292971153?text='+encoded+'">Chat Rehan</a></div>';
  }

  function adminStats(){const paid=state.orders.filter(order=>order.paymentStatus==='Lunas terkonfirmasi'&&order.status!=='Dibatalkan'&&!order.excludedFromFinance);return {orders:state.orders.length,pending:state.orders.filter(order=>order.paymentStatus!=='Lunas terkonfirmasi'&&order.status!=='Dibatalkan').length,revenue:paid.reduce((s,o)=>s+Number(o.subtotal||0),0),packages:paid.reduce((s,o)=>s+Number(o.packages||0),0)};}
  function renderAdmin(tab='orders'){
    if(!ownerAuthorized()){openOwner();return;}activeAdminTab=tab;
    const tabs=[['orders','Pesanan'],['finance','Keuangan'],['accounts','Akun pelanggan'],['settings','Pengaturan']].map(([key,label])=>'<button data-action="admin-tab" data-tab="'+key+'" class="'+(tab===key?'active':'')+'">'+label+'</button>').join(''),stats=adminStats();
    const overview='<div class="admin-kpis"><div class="admin-kpi"><small>Total pesanan</small><strong>'+stats.orders+'</strong></div><div class="admin-kpi"><small>Menunggu verifikasi</small><strong>'+stats.pending+'</strong></div><div class="admin-kpi"><small>Omzet produk lunas</small><strong>'+money(stats.revenue)+'</strong></div><div class="admin-kpi"><small>Pouch terjual</small><strong>'+stats.packages+'</strong></div></div>';
    const body=tab==='orders'?renderAdminOrders():tab==='finance'?renderFinance():tab==='accounts'?renderAdminAccounts():renderSettings();
    showModal('<div class="modal-eyebrow">DASHBOARD PEMILIK · '+escapeHTML(ownerAccount()?.name||'Pemilik')+'</div><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 class="modal-title" id="modalTitle">Ruang pemilik</h2><button class="small-button" data-action="owner-logout">Keluar akun</button></div>'+overview+'<div class="tab-row">'+tabs+'</div><div class="admin-content">'+body+'</div><div class="warning-note">'+(cloudReady?'Data pesanan dan laporan tersimpan bersama di Cloudflare D1.':'Data demo hanya tersimpan di browser ini.')+'</div>',true);
  }
  function renderAdminOrders(){
    if(!state.orders.length)return '<div class="admin-empty">Belum ada pesanan. Pesanan pelanggan demo akan muncul di sini.</div>';
    const closed=['Selesai','Dibatalkan'],archive=state.orders.filter(order=>closed.includes(order.status)),paid=state.orders.filter(order=>!closed.includes(order.status)&&order.paymentStatus==='Lunas terkonfirmasi'),active=state.orders.filter(order=>!closed.includes(order.status)&&order.paymentStatus!=='Lunas terkonfirmasi');
    const renderCard=(order,isArchive)=>{const options=['Menunggu pembayaran','Menunggu verifikasi pembayaran','Pembayaran diverifikasi','Disiapkan','Dalam pengiriman','Selesai','Dibatalkan'].map(status=>'<option '+(order.status===status?'selected':'')+'>'+status+'</option>').join(''),lines=order.items.map(item=>item.weight+' g · '+escapeHTML(item.seasoningMode==='custom'?'Racik sendiri':'Signature Trio · rekomendasi owner')+' × '+item.qty+' pouch · '+escapeHTML(seasoningLabel(item))+' · '+item.mix.map(row=>escapeHTML(row.name)+' '+fmtNumber(row.grams)+' g').join(', ')).join('<br>');
      return '<article class="admin-order"><div class="admin-order-head"><div><h4>'+escapeHTML(order.id)+' · '+escapeHTML(order.customerName)+'</h4><small>'+escapeHTML(order.customerPhone)+' · '+escapeHTML(dateLabel(order.createdAt))+'</small></div><b>'+money(order.total)+'</b></div><p>'+lines+'<br><br><b>Antar '+escapeHTML(dateLabel(order.deliveryDate))+'</b><br>'+escapeHTML(order.address)+'<br>Ongkir '+(order.shipping?money(order.shipping):'Gratis')+' · Pembayaran '+escapeHTML(order.paymentStatus)+(order.payerName?'<br>Nama pengirim: '+escapeHTML(order.payerName):'')+'</p>'+(order.excludedFromFinance||order.status==='Dibatalkan'?'<div class="finance-exclusion-note"><strong>'+ (order.status==='Dibatalkan'?'Pesanan batal · tidak masuk laporan pemasukan':'Dikecualikan dari laporan keuangan')+'</strong><span>'+escapeHTML(order.financeExclusionReason||'Pesanan dibatalkan')+'</span></div>':'')+'<div class="admin-order-actions">'+(!isArchive?'<select data-order-status="'+escapeHTML(order.id)+'">'+options+'</select><label>Kurir aktual <input type="number" min="0" step="500" data-courier-cost="'+escapeHTML(order.id)+'" value="'+(order.courierActualCost==null?'':Number(order.courierActualCost))+'" placeholder="Rp"></label>'+(order.paymentStatus==='Lunas terkonfirmasi'?'':'<button class="small-button primary" data-action="confirm-payment" data-id="'+escapeHTML(order.id)+'">Konfirmasi bayar</button>'):'')+'<button class="small-button" data-action="receipt" data-id="'+escapeHTML(order.id)+'">Struk</button><button class="small-button" data-action="view-proof" data-id="'+escapeHTML(order.id)+'">Rincian & bukti</button>'+(order.status!=='Dibatalkan'?'<button class="small-button '+(order.excludedFromFinance?'primary':'')+'" data-action="finance-filter" data-id="'+escapeHTML(order.id)+'">'+(order.excludedFromFinance?'Pulihkan laporan':'Kecualikan dari laporan')+'</button>':'')+'</div></article>';};
    const activeHtml=active.length?active.map(order=>renderCard(order,false)).join(''):'<div class="admin-empty">Tidak ada pesanan menunggu pembayaran/verifikasi. Pesanan lunas ada di bagian lanjut proses.</div>';
    const paidHtml=paid.length?'<details class="order-archive order-paid-queue"><summary>Pembayaran terkonfirmasi · lanjut proses <b>'+paid.length+'</b></summary><div>'+paid.map(order=>renderCard(order,false)).join('')+'</div></details>':'';
    const archiveHtml=archive.length?'<details class="order-archive"><summary>Riwayat selesai & batal <b>'+archive.length+'</b></summary><div>'+archive.map(order=>renderCard(order,true)).join('')+'</div></details>':'';
    return activeHtml+paidHtml+archiveHtml;
  }
  function renderAdminAccounts(){
    if(!cloudReady)return '<div class="admin-empty">Pengelolaan akun tersedia setelah dashboard tersambung ke Cloudflare.</div>';
    const refresh='<button class="small-button" data-action="refresh-accounts">'+(ownerDirectoryLoading?'Memuat…':'Muat ulang daftar')+'</button>';
    if(ownerDirectoryLoading&&!ownerDirectoryLoaded)return '<div class="admin-empty">Memuat akun pelanggan dan aktivitas…</div>';
    if(!ownerDirectoryLoaded)return '<section class="account-admin-card"><h3>Akun pelanggan & aktivitas</h3><p class="field-hint">Data hanya dapat dilihat pemilik. Tekan tombol untuk memuat daftar akun dan jejak aktivitas.</p>'+refresh+'</section>';
    const accounts=ownerDirectory.accounts||[],activities=ownerDirectory.activities||[],blocked=ownerDirectory.blockedPhones||[];
    const accountRows=accounts.map(account=>'<tr><td><strong>'+escapeHTML(account.name)+'</strong><br>'+escapeHTML(account.phone)+'</td><td>'+escapeHTML(dateLabel(account.created_at))+'</td><td>'+Number(account.order_count||0)+'</td><td>'+(account.last_activity?escapeHTML(new Date(account.last_activity).toLocaleString('id-ID')):'Belum ada aktivitas')+'</td><td><button class="small-button danger" data-action="block-customer" data-phone="'+escapeHTML(account.phone)+'">Hapus akun & blokir</button></td></tr>').join('');
    const activityNames={account_registered:'Membuat akun',login:'Masuk',order_created:'Membuat pesanan',order_updated:'Mengubah detail pesanan',order_canceled:'Membatalkan pesanan',payment_submitted:'Mengirim bukti bayar',phone_blocked:'Akun dihapus & nomor diblokir',phone_unblocked:'Nomor dibuka blokir'};
    const activityRows=activities.map(item=>'<tr><td>'+escapeHTML(new Date(item.created_at).toLocaleString('id-ID'))+'</td><td>'+escapeHTML(item.phone)+'</td><td>'+escapeHTML(activityNames[item.event]||item.event)+'</td><td>'+escapeHTML(item.order_id||'—')+'</td></tr>').join('');
    const blockedRows=blocked.map(item=>'<tr><td>'+escapeHTML(item.phone)+'</td><td>'+escapeHTML(item.reason)+'</td><td>'+escapeHTML(new Date(item.blocked_at).toLocaleString('id-ID'))+'</td><td><button class="small-button" data-action="unblock-customer" data-phone="'+escapeHTML(item.phone)+'">Buka blokir</button></td></tr>').join('');
    return '<div class="account-admin-toolbar"><div><h3>Akun pelanggan</h3><p class="field-hint">'+accounts.length+' akun terdaftar · '+blocked.length+' nomor diblokir. Hapus akun akan mencabut sesi dan memblokir nomor untuk akun/pesanan baru. Pesanan dan catatan keuangan lama tetap tersimpan. Aktivitas baru mulai tercatat setelah update ini; maksimal 5.000 aktivitas terbaru disimpan.</p></div>'+refresh+'</div><section class="finance-card wide account-admin-card"><h4>Blokir nomor WhatsApp</h4><form id="blockPhoneForm" class="ledger-form"><div class="field"><label>Nomor WhatsApp</label><input name="phone" inputmode="tel" placeholder="08xxxxxxxxxx" required></div><div class="field"><label>Alasan</label><input name="reason" placeholder="Contoh: spam / akun bot" maxlength="240" required></div><button class="small-button primary" type="submit">Blokir nomor</button></form></section><section class="finance-card wide account-admin-card"><h4>Akun terdaftar</h4><div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Nama / WhatsApp</th><th>Terdaftar</th><th>Pesanan</th><th>Aktivitas terakhir</th><th>Aksi</th></tr></thead><tbody>'+(accountRows||'<tr><td colspan="5">Belum ada akun pelanggan.</td></tr>')+'</tbody></table></div></section><section class="finance-card wide account-admin-card"><h4>Aktivitas pelanggan terbaru</h4><div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Waktu</th><th>WhatsApp</th><th>Aktivitas</th><th>ID pesanan</th></tr></thead><tbody>'+(activityRows||'<tr><td colspan="4">Belum ada aktivitas.</td></tr>')+'</tbody></table></div></section><section class="finance-card wide account-admin-card"><h4>Nomor diblokir</h4><div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>WhatsApp</th><th>Alasan</th><th>Waktu blokir</th><th>Aksi</th></tr></thead><tbody>'+(blockedRows||'<tr><td colspan="4">Belum ada nomor yang diblokir.</td></tr>')+'</tbody></table></div></section>';
  }
  async function loadOwnerDirectory(){
    if(!ownerAuthorized()||!cloudReady||ownerDirectoryLoading)return;
    ownerDirectoryLoading=true;renderAdmin('accounts');
    try{ownerDirectory=await CLOUD.loadOwnerAccounts();ownerDirectoryLoaded=true;}
    catch(error){toast('Daftar akun gagal dimuat: '+error.message);}
    finally{ownerDirectoryLoading=false;renderAdmin('accounts');}
  }
  async function blockCustomerPhone(phone,reason){
    if(!ownerAuthorized()||!cloudReady){toast('Fitur blokir memerlukan dashboard Cloudflare.');return;}
    if(!window.confirm('Hapus akun dan blokir nomor '+phone+'? Sesi akun dicabut, tetapi pesanan/laporan lama tetap disimpan.'))return;
    try{await CLOUD.blockCustomerPhone(phone,reason);ownerDirectoryLoaded=false;toast('Akun dihapus dan nomor diblokir. Data transaksi lama tetap tersimpan.');await loadOwnerDirectory();}
    catch(error){toast('Nomor gagal diblokir: '+error.message);}
  }
  async function unblockCustomerPhone(phone){
    if(!ownerAuthorized()||!cloudReady)return;
    if(!window.confirm('Buka blokir nomor '+phone+'? Nomor ini dapat mendaftar atau memesan lagi.'))return;
    try{await CLOUD.unblockCustomerPhone(phone);ownerDirectoryLoaded=false;toast('Blokir nomor dibuka.');await loadOwnerDirectory();}
    catch(error){toast('Blokir gagal dibuka: '+error.message);}
  }
  async function submitBlockedPhone(form){
    const data=new FormData(form),phone=String(data.get('phone')||''),reason=String(data.get('reason')||'').trim();
    if(!phone.trim()||!reason){toast('Isi nomor WhatsApp dan alasan pemblokiran.');return;}
    await blockCustomerPhone(phone,reason);
  }
  function dayBetween(date,start,end){const key=String(date||'').slice(0,10);return key>=start&&key<=end;}
  function ledgerFor(start,end){return state.ledger.filter(entry=>dayBetween(entry.date,start,end));}
  function financeMetrics(start,end){
    const paidReview=state.orders.filter(order=>order.paymentStatus==='Lunas terkonfirmasi'&&order.status!=='Dibatalkan'&&dayBetween(order.paidAt||order.createdAt,start,end)),paid=paidReview.filter(order=>!order.excludedFromFinance),entries=ledgerFor(start,end),productRevenue=paid.reduce((s,o)=>s+Number(o.subtotal||0),0),shippingRevenue=paid.reduce((s,o)=>s+Number(o.shipping||0),0);
    const cogs=paid.reduce((sum,order)=>sum+order.items.reduce((s,item)=>s+Number(item.unitCost==null?totalHpp(item):item.unitCost)*Number(item.qty||0),0),0),courierKnown=paid.filter(order=>order.courierActualCost!=null&&order.courierActualCost!==''),courier=courierKnown.reduce((s,o)=>s+Number(o.courierActualCost||0),0),missingCourier=paid.length-courierKnown.length;
    const operational=entries.filter(e=>e.type==='operational').reduce((s,e)=>s+Number(e.amount||0),0),purchases=entries.filter(e=>e.type==='purchase').reduce((s,e)=>s+Number(e.amount||0),0),withdrawals=entries.filter(e=>e.type==='withdrawal').reduce((s,e)=>s+Number(e.amount||0),0),gross=productRevenue-cogs,net=gross+shippingRevenue-courier-operational;
    const allPaid=state.orders.filter(o=>o.paymentStatus==='Lunas terkonfirmasi'&&o.status!=='Dibatalkan'&&!o.excludedFromFinance),beforePaid=allPaid.filter(o=>String(o.paidAt||o.createdAt).slice(0,10)<start).reduce((s,o)=>s+Number(o.total||0),0),beforeEntries=state.ledger.filter(e=>String(e.date||'')<start).reduce((s,e)=>s+Number(e.amount||0),0),beforeCourier=allPaid.filter(o=>String(o.paidAt||o.createdAt).slice(0,10)<start&&o.courierActualCost!=null).reduce((s,o)=>s+Number(o.courierActualCost||0),0),cashStart=Number(state.settings.initialCash||0)+beforePaid-beforeEntries-beforeCourier;
    const cashIn=paid.reduce((s,o)=>s+Number(o.total||0),0),cashOut=operational+purchases+withdrawals+courier,cashEnd=cashStart+cashIn-cashOut,receivable=state.orders.filter(o=>!o.excludedFromFinance&&dayBetween(o.createdAt,start,end)&&o.paymentStatus!=='Lunas terkonfirmasi'&&o.status!=='Dibatalkan').reduce((s,o)=>s+Number(o.total||0),0),packageSales=paid.reduce((s,o)=>s+Number(o.packages||0),0),daily=[];
    let cursor=new Date(start+'T12:00:00'),last=new Date(end+'T12:00:00'),guard=0;while(cursor<=last&&guard++<400){const date=localDate(cursor),orders=paid.filter(o=>String(o.paidAt||o.createdAt).slice(0,10)===date);daily.push({date,revenue:orders.reduce((s,o)=>s+Number(o.total||0),0),profit:orders.reduce((s,o)=>s+Number(o.subtotal||0)-o.items.reduce((c,item)=>c+Number(item.unitCost||0)*Number(item.qty||0),0),0)-entries.filter(e=>e.date===date&&e.type==='operational').reduce((s,e)=>s+Number(e.amount||0),0)});cursor.setDate(cursor.getDate()+1);}
    return {paid,paidReview,entries,productRevenue,shippingRevenue,cogs,courier,missingCourier,operational,purchases,withdrawals,gross,net,cashStart,cashEnd,cashIn,cashOut,receivable,packageSales,daily};
  }
  function compactMoney(value){const n=Number(value)||0;return Math.abs(n)>=1000000?'Rp'+(n/1000000).toFixed(1)+' jt':Math.abs(n)>=1000?'Rp'+Math.round(n/1000)+' rb':'Rp'+Math.round(n);}
  function renderFinanceChart(daily){
    if(!daily.length)return '<div class="admin-empty">Rentang tanggal kosong.</div>';
    const width=900,height=240,left=64,right=20,top=16,bottom=34,vals=daily.flatMap(item=>[item.revenue,item.profit]),min=Math.min(0,...vals),max=Math.max(1,...vals),x=i=>left+(daily.length<2?0:i*(width-left-right)/(daily.length-1)),y=v=>top+(max-v)/(max-min||1)*(height-top-bottom),path=key=>daily.map((item,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(item[key]).toFixed(1)).join(' ');
    const lines=[0,1,2,3].map(i=>{const value=max-(max-min)*i/3,yy=y(value);return '<line x1="'+left+'" y1="'+yy+'" x2="'+(width-right)+'" y2="'+yy+'" class="chart-grid"/><text x="'+(left-7)+'" y="'+(yy+4)+'" text-anchor="end">'+compactMoney(value)+'</text>';}).join(''),step=Math.max(1,Math.ceil(daily.length/8)),labels=daily.map((item,i)=>i%step===0||i===daily.length-1?'<text x="'+x(i)+'" y="'+(height-8)+'" text-anchor="middle">'+item.date.slice(8,10)+'/'+item.date.slice(5,7)+'</text>':'').join('');
    return '<div class="finance-legend"><span><i></i> Omzet + ongkir</span><span><i class="gold-line"></i> Laba estimasi*</span></div><div class="finance-canvas-wrap"><svg class="finance-chart" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Grafik omzet dan laba harian">'+lines+'<path d="'+path('revenue')+'" class="chart-revenue"/><path d="'+path('profit')+'" class="chart-profit"/>'+labels+'</svg></div>';
  }
  function salesMixRows(data){const rows=PRODUCTS.map(product=>({name:product.name,grams:0}));data.paid.forEach(order=>order.items.forEach(item=>{const totalMix=item.mix.reduce((s,row)=>s+Number(row.grams||0),0)||1;item.mix.forEach(row=>{const target=rows.find(x=>x.name===row.name);if(target)target.grams+=Number(row.grams||0)*Number(item.qty||0);});}));const max=Math.max(1,...rows.map(row=>row.grams));return '<div class="bar-list">'+rows.map(row=>'<div class="bar-row"><span>'+escapeHTML(row.name)+'</span><span class="bar-track"><i style="width:'+(row.grams/max*100)+'%"></i></span><b>'+fmtNumber(row.grams)+' g</b></div>').join('')+'</div>';}
  function ledgerForm(){return '<form id="ledgerForm" class="ledger-form"><div class="field"><label>Jenis catatan</label><select name="type"><option value="operational">Biaya operasional</option><option value="purchase">Belanja bahan / stok</option><option value="withdrawal">Penarikan pemilik</option></select></div><div class="field"><label>Tanggal</label><input type="date" name="date" value="'+todayISO()+'" required></div><div class="field"><label>Jumlah (Rp)</label><input type="number" min="1" name="amount" required></div><div class="field"><label>Kategori / catatan</label><input name="category" placeholder="Contoh: bumbu, gas, minyak" required maxlength="80"></div><button class="small-button primary" type="submit">Simpan input</button></form>';}
  function renderLedger(entries){if(!entries.length)return '<div class="admin-empty">Belum ada catatan biaya pada periode ini.</div>';const labels={operational:'Biaya operasional',purchase:'Belanja bahan / persediaan',withdrawal:'Penarikan pemilik'};return entries.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(entry=>'<div class="ledger-row"><div><strong>'+escapeHTML(labels[entry.type]||entry.type)+' · '+money(entry.amount)+'</strong><small>'+escapeHTML(entry.category)+' · '+escapeHTML(dateLabel(entry.date))+'</small></div><button class="small-button" data-action="delete-ledger" data-id="'+escapeHTML(entry.id)+'">Hapus</button></div>').join('');}
  function renderFinance(){
    const data=financeMetrics(dateStart,dateEnd),margin=data.productRevenue?data.net/data.productRevenue*100:0,unvalidated=Number(state.settings.hppPerPouch)===0,summary='<div class="admin-kpis"><div class="admin-kpi"><small>Transaksi lunas</small><strong>'+data.paid.length+'</strong></div><div class="admin-kpi"><small>Pouch terjual</small><strong>'+data.packageSales+'</strong></div><div class="admin-kpi"><small>Rata-rata belanja</small><strong>'+money(data.paid.length?data.cashIn/data.paid.length:0)+'</strong></div><div class="admin-kpi"><small>Omzet produk lunas</small><strong>'+money(data.productRevenue)+'</strong></div><div class="admin-kpi"><small>Kas masuk termasuk ongkir</small><strong>'+money(data.cashIn)+'</strong></div><div class="admin-kpi"><small>HPP terjual</small><strong>'+money(data.cogs)+'</strong></div><div class="admin-kpi"><small>Laba kotor</small><strong>'+money(data.gross)+'</strong></div><div class="admin-kpi"><small>Laba bersih estimasi</small><strong>'+money(data.net)+'</strong></div><div class="admin-kpi"><small>Margin bersih</small><strong>'+margin.toFixed(1).replace('.',',')+'%</strong></div><div class="admin-kpi"><small>Saldo kas akhir</small><strong>'+money(data.cashEnd)+'</strong></div><div class="admin-kpi"><small>Tagihan belum lunas</small><strong>'+money(data.receivable)+'</strong></div></div>';
    const orderRows=data.paidReview.map(order=>'<tr class="'+(order.excludedFromFinance?'finance-excluded-row':'')+'"><td>'+escapeHTML(dateLabel(order.paidAt||order.createdAt))+'</td><td>'+escapeHTML(order.id)+'<br>'+escapeHTML(order.customerName)+(order.excludedFromFinance?'<br><small>Dikecualikan: '+escapeHTML(order.financeExclusionReason||'Data dikoreksi')+'</small>':'')+'</td><td>'+order.items.map(item=>item.weight+' g × '+item.qty).join('<br>')+'</td><td>'+money(order.subtotal)+'</td><td>'+money(order.shipping)+'</td><td>'+(order.courierActualCost==null?'Belum diinput':money(order.courierActualCost))+'</td><td><button class="small-button '+(order.excludedFromFinance?'primary':'')+'" data-action="finance-filter" data-id="'+escapeHTML(order.id)+'">'+(order.excludedFromFinance?'Pulihkan':'Kecualikan')+'</button></td></tr>').join(''),forecast=[10,25,50].map(packages=>{const avgRevenue=data.packageSales?data.productRevenue/data.packageSales:0,avgCost=data.packageSales?data.cogs/data.packageSales:0;return '<div class="forecast-card"><span>'+packages+' pouch / batch</span><strong>'+money((avgRevenue-avgCost)*packages-data.operational)+'</strong></div>';}).join('');
    return '<div class="finance-toolbar"><div><div class="modal-eyebrow">ANALISIS USAHA</div><h3>Laporan keuangan</h3></div><div class="finance-toolbar-actions"><form id="periodForm" class="period-form"><label>Dari <input name="start" type="date" value="'+dateStart+'"></label><label>Sampai <input name="end" type="date" value="'+dateEnd+'"></label><button class="small-button" type="submit">Terapkan</button></form><button class="small-button" data-action="print">Cetak / Simpan PDF</button><button class="small-button" data-action="export-csv">Unduh CSV</button></div></div>'+(data.paid.length?'':data.paidReview.length?'<div class="finance-alert">Semua pesanan lunas pada periode ini sedang dikecualikan dari perhitungan. Pulihkan transaksi yang benar dari tabel di bawah.</div>':'<div class="finance-alert">Belum ada pembayaran lunas pada periode ini. Pendapatan tercatat setelah pemilik menekan “Konfirmasi pembayaran”.</div>')+(unvalidated?'<div class="finance-alert">HPP belum diatur. Isi HPP per pouch 200 g dan biaya pouch di Pengaturan agar laba bersih lebih akurat.</div>':'')+(data.missingCourier?'<div class="finance-alert">'+data.missingCourier+' pesanan lunas belum memiliki biaya kurir aktual. Laba bersih dapat terlihat lebih tinggi sampai ongkir kurir dicatat.</div>':'')+summary+'<div class="finance-grid"><section class="finance-card wide"><h4>Grafik omzet dan laba harian</h4>'+renderFinanceChart(data.daily)+'</section><section class="finance-card"><h4>Ringkasan laba-rugi</h4><div class="finance-table-wrap"><table class="finance-table"><tbody><tr><th>Penjualan produk</th><td>'+money(data.productRevenue)+'</td></tr><tr><th>Ongkir diterima</th><td>'+money(data.shippingRevenue)+'</td></tr><tr><th>HPP produk</th><td>− '+money(data.cogs)+'</td></tr><tr><th>Biaya kurir aktual</th><td>− '+money(data.courier)+'</td></tr><tr><th>Biaya operasional</th><td>− '+money(data.operational)+'</td></tr><tr><th>Laba bersih estimasi</th><td><b>'+money(data.net)+'</b></td></tr></tbody></table></div></section><section class="finance-card"><h4>Arus kas periode</h4><div class="finance-table-wrap"><table class="finance-table"><tbody><tr><th>Saldo awal</th><td>'+money(data.cashStart)+'</td></tr><tr><th>Pembayaran masuk</th><td>'+money(data.cashIn)+'</td></tr><tr><th>Operasional + belanja</th><td>− '+money(data.operational+data.purchases)+'</td></tr><tr><th>Penarikan pemilik</th><td>− '+money(data.withdrawals)+'</td></tr><tr><th>Kurir aktual</th><td>− '+money(data.courier)+'</td></tr><tr><th>Saldo akhir</th><td><b>'+money(data.cashEnd)+'</b></td></tr></tbody></table></div></section><section class="finance-card"><h4>Jenis kerupuk paling banyak terjual</h4>'+salesMixRows(data)+'</section><section class="finance-card"><h4>Simulasi batch berikutnya</h4><div class="forecast-grid">'+forecast+'</div><p class="field-hint">Proyeksi dari rata-rata harga dan HPP pesanan lunas pada periode ini. Bukan pendapatan aktual.</p></section><section class="finance-card wide"><h4>Input biaya, belanja, atau penarikan</h4>'+ledgerForm()+'<div style="margin-top:12px">'+renderLedger(data.entries)+'</div></section><section class="finance-card wide"><h4>Pesanan lunas pada periode ini</h4><p class="field-hint">Transaksi yang dikecualikan tetap tersimpan untuk pemeriksaan dan bisa dipulihkan. Data pesanan tidak dihapus.</p><div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Tanggal bayar</th><th>Order / pelanggan</th><th>Berat isi × jumlah</th><th>Produk</th><th>Ongkir masuk</th><th>Kurir aktual</th><th>Aksi laporan</th></tr></thead><tbody>'+(orderRows||'<tr><td colspan="7">Belum ada pembayaran lunas.</td></tr>')+'</tbody></table></div></section></div>';
  }

  function renderSettings(){
    const prices='<div class="field"><label>Harga jual per pouch 200 g (Rp)</label><input type="number" min="0" step="100" name="pricePerPouch" value="'+Number(state.settings.pricePerPouch||0)+'" required><small>Satu ukuran tetap untuk semua racikan.</small></div>';
    const stock=PRODUCTS.map(item=>'<div class="field"><label>'+escapeHTML(item.name)+' · stok (gram)</label><input type="number" min="0" step="100" name="stock_'+item.id+'" value="'+stockGrams(item.id)+'"></div>').join('');
    const productPhotos=PRODUCTS.map(item=>'<div class="field photo-setting"><label>'+escapeHTML(item.name)+'</label><input type="file" name="productFile_'+item.id+'" accept="image/*">'+(state.settings.productImages[item.id]?'<img src="'+state.settings.productImages[item.id]+'" alt="Foto katalog '+escapeHTML(item.name)+'">':'<small>Ilustrasi bawaan dipakai; unggah foto produk asli bila tersedia.</small>')+'</div>').join('');
    const signaturePhotos=SIGNATURES.map(item=>'<div class="field photo-setting"><label>'+escapeHTML(item.name)+' · ikon Signature</label><input type="file" name="flavorFile_'+item.id+'" accept="image/*">'+(state.settings.flavorImages[item.id]?'<img class="flavor-preview" src="'+state.settings.flavorImages[item.id]+'" alt="Ikon '+escapeHTML(item.name)+' saat ini">':'<small>Ikon bawaan akan dipakai.</small>')+'</div>').join('');
    const signatureRecipeSettings=SIGNATURES.map(signature=>'<fieldset class="signature-setting"><legend>'+escapeHTML(signature.name)+'</legend><p class="field-hint">Takaran untuk satu pouch 200 g. Isi 0 jika bahan tidak digunakan.</p>'+DEFAULT_SIGNATURE_RECIPES[signature.id].map(row=>{const ingredient=INGREDIENTS.find(item=>item.id===row.id),current=signature.recipe.find(item=>item.id===row.id),amount=current?Number(current.min):0;return '<label class="signature-setting-row"><span>'+escapeHTML(ingredient?.name||row.id)+' <small>('+escapeHTML(row.unit||'sdt')+')</small></span><input type="number" name="signatureRecipe_'+signature.id+'_'+row.id+'" value="'+amount+'" min="0" max="10" step="0.125" inputmode="decimal" aria-label="Takaran '+escapeHTML(ingredient?.name||row.id)+' untuk '+escapeHTML(signature.name)+'"></label>';}).join('')+'</fieldset>').join('');
    const ingredientPhotos=INGREDIENTS.map(item=>'<div class="field photo-setting"><label>'+escapeHTML(item.name)+' · ikon bumbu</label><input type="file" name="ingredientFile_'+item.id+'" accept="image/*">'+(state.settings.ingredientImages[item.id]?'<img class="flavor-preview" src="'+state.settings.ingredientImages[item.id]+'" alt="Ikon '+escapeHTML(item.name)+' saat ini">':'<small>Ikon bawaan akan dipakai.</small>')+'</div>').join('');
    const storyPhoto='<section><h3>Foto cerita usaha</h3><p class="field-hint">Foto ini tampil di bagian “Belajar mandiri, bertumbuh bersama”. Unggah gambar ringan agar halaman tetap cepat.</p><div class="field photo-setting"><label>Foto kisah usaha</label><input name="storyFile" type="file" accept="image/*">'+(state.settings.storyImage?'<img style="width:100%;max-height:220px;object-fit:cover" src="'+state.settings.storyImage+'" alt="Foto kisah usaha saat ini">':'<small>Foto kerupuk bawaan akan dipakai.</small>')+'</div></section>';
    const heroPreview=$('.hero-visual>img')?.src||'';
    return '<form id="settingsForm"><div class="admin-setting-grid">'+storyPhoto+'<section><h3>Harga & HPP</h3><p class="field-hint">Masukkan harga dan biaya agar laporan keuangan dihitung otomatis.</p>'+prices+'<div class="field"><label>HPP kerupuk + bumbu per pouch 200 g (Rp)</label><input type="number" name="hppPerPouch" min="0" step="100" value="'+Number(state.settings.hppPerPouch||0)+'"></div><div class="field"><label>Biaya kemasan per bungkus (Rp)</label><input type="number" name="pouchCost" min="0" step="100" value="'+Number(state.settings.pouchCost||0)+'"></div><div class="field"><label>Saldo kas awal (Rp)</label><input type="number" name="initialCash" min="0" step="1000" value="'+Number(state.settings.initialCash||0)+'"></div></section><section><h3>PO, ongkir & pembayaran</h3><div class="shipping-policy"><strong>Ongkir '+money(state.settings.shippingFee??BASE.settings.shippingFee)+'</strong><span>Gratis jika subtotal produk mencapai '+money(state.settings.freeShippingSubtotal||70000)+'.</span></div><div class="field"><label>Tarif ongkir (Rp)</label><input type="number" name="shippingFee" min="0" max="1000000" step="500" value="'+Number(state.settings.shippingFee??BASE.settings.shippingFee)+'" required><small>Tarif berlaku jika belum mencapai batas gratis ongkir.</small></div><div class="field"><label>Ambang gratis ongkir (Rp)</label><input type="number" name="freeShippingSubtotal" min="1000" max="10000000" step="1000" value="'+Number(state.settings.freeShippingSubtotal||70000)+'" required><small>Gratis ongkir berlaku saat subtotal produk mencapai angka ini.</small></div><div class="field"><label>Batas pesanan per hari (bungkus)</label><input type="number" name="maxPackagesDay" min="1" step="1" value="'+Number(state.settings.maxPackagesDay)+'"></div><div class="field"><label>Nama penerima pembayaran</label><input name="payee" value="'+escapeHTML(state.settings.payee)+'"></div><div class="field"><label>WhatsApp usaha</label><input name="whatsapp" inputmode="tel" value="'+escapeHTML(state.settings.whatsapp)+'"></div><div class="field"><label>QRIS pembayaran</label><input name="qrisFile" type="file" accept="image/*">'+(state.settings.qrisImage?'<img class="qr-box" style="width:100px;min-height:100px" src="'+state.settings.qrisImage+'" alt="QRIS saat ini">':'')+'</div><div class="field"><label>Instruksi pembayaran</label><textarea name="paymentNote" rows="3">'+escapeHTML(state.settings.paymentNote)+'</textarea></div></section><section><h3>Takaran Signature · per pouch 200 g</h3><p class="field-hint">Atur jumlah sendok setiap racikan. Isi 0 bila bahan tidak digunakan; perubahan berlaku untuk pesanan baru.</p>' +signatureRecipeSettings+'</section><section><h3>Logo usaha</h3><p class="field-hint">Gambar ini dipakai untuk logo di header, bagian cerita, ringkasan, ikon browser, dan struk.</p><div class="field photo-setting"><label>Logo utama website</label><input name="brandLogoFile" type="file" accept="image/*">'+(state.settings.brandLogo?'<img class="brand-logo-preview" src="'+state.settings.brandLogo+'" alt="Logo website saat ini">':'<small>Logo KSB bawaan akan dipakai.</small>')+'</div></section><section><h3>Ikon Signature</h3><p class="field-hint">Atur ikon kecil untuk tujuh racikan rekomendasi pemilik.</p>'+signaturePhotos+'</section><section><h3>Ikon bumbu racik sendiri</h3><p class="field-hint">Atur ikon kecil untuk masing-masing bumbu racik mandiri.</p>'+ingredientPhotos+'</section><section><h3>Stok campuran</h3><p class="field-hint">Stok berkurang otomatis sesuai gram yang dialokasikan ke tiap jenis.</p>'+stock+'</section><section><h3>Foto katalog kerupuk</h3><p class="field-hint">Ganti foto produk di sini. Unggah foto yang jelas dan tidak buram.</p>'+productPhotos+'</section><section><h3>Foto hero</h3><p class="field-hint">Pilih foto, periksa pratinjau, lalu simpan semua pengaturan. Foto akan tampil di bagian utama halaman.</p><div class="field"><label>Foto hero website</label><input name="heroFile" type="file" accept="image/*"><img id="heroPhotoPreview" style="width:100%;max-height:180px;object-fit:cover" src="'+escapeHTML(state.settings.heroImage||heroPreview)+'" alt="Pratinjau foto hero"></div></section></div><button class="button button-gold" type="submit">Simpan pengaturan ↗</button></form><form id="ownerProfileForm" style="margin-top:18px;padding-top:15px;border-top:1px solid var(--line)"><h3 style="color:#6f1824;font-family:Georgia,serif">Akun pemilik khusus</h3><p class="field-hint">Ganti nomor WhatsApp atau PIN akses akun ini.</p><div class="form-grid"><div class="field"><label>Nama pemilik</label><input name="name" value="'+escapeHTML(ownerAccount()?.name||'')+'" required></div><div class="field"><label>WhatsApp pemilik</label><input name="phone" value="'+escapeHTML(ownerAccount()?.phone||'')+'" required inputmode="tel"></div><div class="field"><label>PIN baru 6 digit (kosongkan jika tetap)</label><input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"></div></div><button class="small-button primary" type="submit">Perbarui akun pemilik</button></form>';
  }
  async function saveSettings(form){
    const data=new FormData(form),s=state.settings;
    const shippingInput=Number(data.get('shippingFee'));if(!Number.isInteger(shippingInput)||shippingInput<0||shippingInput>1000000){toast('Tarif ongkir harus bilangan bulat antara Rp0 dan Rp1.000.000.');return;}s.shippingFee=shippingInput;const thresholdInput=Number(data.get('freeShippingSubtotal'));if(!Number.isInteger(thresholdInput)||thresholdInput<1000||thresholdInput>10000000){toast('Batas gratis ongkir harus antara Rp1.000 dan Rp10.000.000.');return;}s.freeShippingSubtotal=thresholdInput;delete s.minSubtotal;delete s.shippingTiers;delete s.distanceLabels;delete s.origin;
    s.maxPackagesDay=Math.max(1,Number(data.get('maxPackagesDay')||30));s.hppPerPouch=Math.max(0,Number(data.get('hppPerPouch')||0));delete s.hppPer100g;s.pouchCost=Math.max(0,Number(data.get('pouchCost')||0));s.initialCash=Math.max(0,Number(data.get('initialCash')||0));s.payee=String(data.get('payee')||'').trim();s.whatsapp=normalizedPhone(data.get('whatsapp'));s.paymentNote=String(data.get('paymentNote')||'').trim();s.pricePerPouch=Math.max(0,Number(data.get('pricePerPouch')||0));delete s.pricePer100g;
    s.signatureRecipes=Object.fromEntries(SIGNATURES.map(signature=>[signature.id,DEFAULT_SIGNATURE_RECIPES[signature.id].map(row=>({id:row.id,amount:Math.max(0,Math.min(10,Number(data.get('signatureRecipe_'+signature.id+'_'+row.id)??row.min))),unit:row.unit||'sdt'}))]));
    PRODUCTS.forEach(item=>state.stock[item.id]=Math.max(0,Number(data.get('stock_'+item.id)||0)));
    const qris=$('input[name="qrisFile"]',form).files?.[0],hero=$('input[name="heroFile"]',form).files?.[0],brandLogo=$('input[name="brandLogoFile"]',form).files?.[0],story=$('input[name="storyFile"]',form).files?.[0];
    try{
      if(qris)s.qrisImage=await compressImage(qris,900,.8);
      if(hero)s.heroImage=await compressImage(hero,1600,.82);
      if(brandLogo)s.brandLogo=await compressImage(brandLogo,900,.86);
      if(story)s.storyImage=await compressImage(story,1200,.78);
      s.flavorImages=s.flavorImages||{};
      s.ingredientImages=s.ingredientImages||{};
      for(const item of SIGNATURES){const file=$('input[name="flavorFile_'+item.id+'"]',form).files?.[0];if(file)s.flavorImages[item.id]=await compressImage(file,240,.86);}
      for(const item of INGREDIENTS){const file=$('input[name="ingredientFile_'+item.id+'"]',form).files?.[0];if(file)s.ingredientImages[item.id]=await compressImage(file,240,.86);}
      for(const item of PRODUCTS){const file=$('input[name="productFile_'+item.id+'"]',form).files?.[0];if(file)s.productImages[item.id]=await compressImage(file,720,.66);}
    }catch(error){toast('Foto gagal diproses. Periksa format/ukuran gambar lalu pilih kembali. Pengaturan belum disimpan.');return;}
    applySignatureSettings(s);
    if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Pengaturan belum disimpan.');return;}
    if(cloudReady){
      try{const saved=await CLOUD.saveOwnerState({settings:state.settings,stock:state.stock,ledger:state.ledger});state.settings={...state.settings,...saved.settings};state.stock={...saved.stock};state.ledger=saved.ledger||[];try{localStorage.setItem(STORE,JSON.stringify(state));}catch(_){} }
      catch(error){toast('Pengaturan gagal tersimpan: '+error.message);return;}
    }else persist();
    renderBrandImages();if(state.settings.heroImage) $('.hero-visual>img').src=state.settings.heroImage;if(state.settings.storyImage)$('[data-story-image]').src=state.settings.storyImage;updateShippingCopy();renderBuilder();renderAdmin('settings');toast(hero?(cloudReady?'Foto hero berhasil tersimpan dan diperbarui di website.':'Foto hero diperbarui pada pratinjau browser ini.'):cloudReady?'Pengaturan, ongkir, logo, ikon, foto cerita, dan stok tersimpan online.':'Pengaturan demo tersimpan di browser ini.');
  }
  async function updateOwnerProfile(form){
    const data=new FormData(form),account=ownerAccount(),phone=normalizedPhone(data.get('phone')),pin=String(data.get('pin')||'');if(!account)return;
    if(phone.length<8||phone.length>15){toast('Nomor WhatsApp pemilik tidak valid.');return;}
    if(cloudReady){
      try{const result=await CLOUD.updateOwnerProfile({name:String(data.get('name')||'Pemilik').trim(),phone,pin});state.owner=result.owner;cloudUser={...cloudUser,...result.owner};renderAdmin('settings');toast('Akun pemilik diperbarui di server.');}
      catch(error){toast(error.message);}return;
    }
    account.name=String(data.get('name')||'Pemilik').trim();account.phone=phone;if(pin){if(pin.length!==6){toast('PIN baru harus 6 digit.');return;}account.salt=randomSalt();account.pinHash=await hashPin(pin,account.salt);}
    localStorage.setItem(OWNER_STORE,JSON.stringify(account));renderAdmin('settings');toast('Akun pemilik demo diperbarui.');
  }
  async function addLedger(form){const data=new FormData(form),amount=Math.max(0,Number(data.get('amount')||0));if(!amount){toast('Masukkan nominal yang lebih dari nol.');return;}if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Catatan belum disimpan.');return;}const entry={id:'FIN-'+Date.now().toString(36),type:String(data.get('type')),date:String(data.get('date')||todayISO()),amount,category:String(data.get('category')||'').trim()};if(cloudReady){try{const result=await CLOUD.addLedger(entry);state.ledger=result.ledger;}catch(error){toast(error.message);return;}}else{state.ledger.unshift(entry);persist();}renderAdmin('finance');toast('Catatan keuangan tersimpan.');}
  async function setOrderStatus(id,status){const order=state.orders.find(item=>item.id===id);if(!order)return;if(status==='Dibatalkan'&&!window.confirm('Batalkan pesanan '+id+'? Pesanan akan masuk arsip, dikecualikan dari laporan pemasukan, dan stok dikembalikan.')){renderAdmin(activeAdminTab);return;}const patch={status};if(status==='Selesai'&&!order.deliveredAt)patch.deliveredAt=new Date().toISOString();if(cloudReady){try{const result=await CLOUD.updateOrder(id,patch);Object.assign(order,result.order);}catch(error){toast(error.message);return;}}else{Object.assign(order,patch);if(status==='Dibatalkan'){order.excludedFromFinance=true;order.financeExclusionReason='Pesanan dibatalkan';order.financeExcludedAt=new Date().toISOString();for(const item of order.items||[])for(const part of item.mix||[])state.stock[part.id]=(Number(state.stock[part.id])||0)+Number(part.grams||0)*Number(item.qty||0);}persist();}renderAdmin(activeAdminTab);toast(status==='Selesai'?'Pesanan selesai dipindahkan ke arsip.':status==='Dibatalkan'?'Pesanan dibatalkan dan dikeluarkan dari laporan.':'Status pesanan diperbarui.');}
  async function toggleFinanceExclusion(id){
    if(!ownerAuthorized()){openOwner();return;}
    const order=state.orders.find(item=>item.id===id);if(!order)return;
    if(order.excludedFromFinance){if(!window.confirm('Masukkan kembali pesanan '+order.id+' ke laporan keuangan?'))return;order.excludedFromFinance=false;delete order.financeExclusionReason;delete order.financeExcludedAt;}
    else{const reason=window.prompt('Alasan mengecualikan pesanan '+order.id+' dari laporan keuangan (contoh: pesanan uji atau data keliru):','');if(reason===null)return;if(!reason.trim()){toast('Isi alasan koreksi agar perubahan tercatat.');return;}order.excludedFromFinance=true;order.financeExclusionReason=reason.trim();order.financeExcludedAt=new Date().toISOString();}
    if(cloudReady){try{const result=await CLOUD.updateOrder(id,{excludedFromFinance:order.excludedFromFinance,financeExclusionReason:order.financeExclusionReason||'',financeExcludedAt:order.financeExcludedAt||''});Object.assign(order,result.order);}catch(error){toast(error.message);return;}}
    else persist();renderAdmin(activeAdminTab);toast(order.excludedFromFinance?'Pesanan dikecualikan dari laporan; riwayat pesanan tetap tersimpan.':'Pesanan dimasukkan kembali ke laporan.');
  }
  async function setCourierCost(id,value){const order=state.orders.find(item=>item.id===id);if(!order)return;const courierActualCost=value===''?null:Math.max(0,Number(value)||0);if(cloudReady){try{const result=await CLOUD.updateOrder(id,{courierActualCost});Object.assign(order,result.order);}catch(error){toast(error.message);}}else{order.courierActualCost=courierActualCost;persist();}}
  async function confirmPayment(id){if(!ownerAuthorized()){openOwner();return;}const order=state.orders.find(item=>item.id===id);if(!order)return;const patch={paymentStatus:'Lunas terkonfirmasi',paidAt:new Date().toISOString()};if(order.status==='Menunggu pembayaran'||order.status==='Menunggu verifikasi pembayaran')patch.status='Pembayaran diverifikasi';if(cloudReady){try{const result=await CLOUD.updateOrder(id,patch);Object.assign(order,result.order);}catch(error){toast(error.message);return;}}else{Object.assign(order,patch);persist();}renderAdmin(activeAdminTab);toast('Pembayaran dikonfirmasi. Pesanan pindah ke “Pembayaran terkonfirmasi · lanjut proses”; transaksi tetap di Keuangan.');}
  async function saveCustomerAddress(form){const customer=currentCustomer(),address=String(new FormData(form).get('address')||'').trim();if(!customer||!address)return;if(CLOUD.enabled&&!cloudReady){toast('Server belum tersambung. Alamat belum disimpan.');return;}if(!customer.addresses.includes(address))customer.addresses.unshift(address);if(cloudReady){try{const result=await CLOUD.saveAddresses(customer.addresses);customer.addresses=result.addresses;}catch(error){toast(error.message);return;}}else persist();renderCustomerProfile(customer);toast('Alamat disimpan.');}
  async function deleteLedgerEntry(id){if(cloudReady){try{const result=await CLOUD.deleteLedger(id);state.ledger=result.ledger;}catch(error){toast(error.message);return;}}else{state.ledger=state.ledger.filter(entry=>entry.id!==id);persist();}renderAdmin('finance');}
  async function removeCustomerAddress(index){const customer=currentCustomer();if(!customer)return;customer.addresses.splice(index,1);if(cloudReady){try{const result=await CLOUD.saveAddresses(customer.addresses);customer.addresses=result.addresses;}catch(error){toast(error.message);return;}}else persist();renderCustomerProfile(customer);}
  function exportFinanceCSV(){
    const data=financeMetrics(dateStart,dateEnd),rows=[['Ringkasan','Nilai'],['Periode',dateStart+' sampai '+dateEnd],['Penjualan produk lunas',data.productRevenue],['Ongkir diterima',data.shippingRevenue],['HPP',data.cogs],['Biaya kurir tercatat',data.courier],['Biaya operasional',data.operational],['Laba bersih estimasi',data.net],['Kas masuk',data.cashIn],['Saldo akhir',data.cashEnd],[],['Tanggal','ID Pesanan','Pelanggan','Pouch','Produk','Ongkir','Status bayar','Status pesanan']];
    data.paid.forEach(order=>rows.push([String(order.paidAt||order.createdAt).slice(0,10),order.id,order.customerName,order.packages,order.subtotal,order.shipping,order.paymentStatus,order.status]));rows.push([],['Tanggal','Jenis catatan','Kategori','Nominal']);data.entries.forEach(entry=>rows.push([entry.date,entry.type,entry.category,entry.amount]));
    const csv='\ufeff'+rows.map(row=>row.map(cell=>'"'+String(cell??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download='laporan-kerupuk-seblak-'+dateStart+'-sampai-'+dateEnd+'.csv';link.click();URL.revokeObjectURL(url);
  }
  async function renderInitial(){
    renderBrandImages();if(state.settings.heroImage)$('.hero-visual>img').src=state.settings.heroImage;if(state.settings.storyImage)$('[data-story-image]').src=state.settings.storyImage;updateShippingCopy();renderBuilder();updateCartUi();
    if(CLOUD.enabled){
      cloudMode=true;
      try{const session=await CLOUD.initialize();applyCloudData(session.user,session.ownerData);}
      catch(error){cloudReady=false;cloudMode=true;cloudRole=null;cloudUser=null;toast('Server belum tersambung: '+error.message);}
    }
    if(location.hash.toLowerCase()==='#pemilik')openOwner();
  }
  const canRefreshOwner=()=>cloudReady&&cloudRole==='owner'&&activeAdminTab!=='settings'&&!$('#modalBackdrop').hidden&&!document.activeElement.matches('input,select,textarea');
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&canRefreshOwner())refreshCloudOwner().catch(()=>{});});
  setInterval(()=>{if(canRefreshOwner())refreshCloudOwner().catch(()=>{});},30000);
  window.addEventListener('hashchange',()=>{if(location.hash.toLowerCase()==='#pemilik')openOwner();});
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');if(!button)return;const action=button.dataset.action;
    if(action==='menu')$('.main-nav').classList.toggle('open');
    else if(action==='close')closeModal();
    else if(action==='account'){activeStep='login';openAccount();}
    else if(action==='account-tab'){activeStep=button.dataset.tab;openAccount();}
    else if(action==='owner')openOwner();
    else if(action==='owner-logout'){if(cloudReady){CLOUD.logout().catch(()=>{});cloudRole=null;cloudUser=null;applyCloudData(null);}sessionStorage.removeItem(OWNER_SESSION);closeModal();toast('Keluar dari akun pemilik.');}
    else if(action==='admin-tab'){renderAdmin(button.dataset.tab);if(button.dataset.tab==='accounts')loadOwnerDirectory();}
    else if(action==='refresh-accounts')loadOwnerDirectory();
    else if(action==='block-customer'){const phone=button.dataset.phone,reason=window.prompt('Alasan menghapus akun dan memblokir '+phone+':','Spam / akun bot');if(reason!==null&&reason.trim())blockCustomerPhone(phone,reason.trim());}
    else if(action==='unblock-customer')unblockCustomerPhone(button.dataset.phone);
    else if(action==='cart')openCart();
    else if(action==='checkout')checkoutForm();
    else if(action==='add-cart')addToCart();
    else if(action==='clear-crackers'){state.builder.selected=[];persist();renderCrackers();}
    else if(action==='seasoning-mode'){
      const mode=button.dataset.mode;
      if(mode==='signature'&&!SIGNATURES.some(item=>item.id===state.builder.flavor))state.builder.flavor=SIGNATURES[0].id;
      state.builder.mode=mode;persist();renderFlavors();updateSummary();
    }
    else if(action==='quantity'){state.builder.quantity=Math.max(1,Math.min(99,Number(state.builder.quantity)+(Number(button.dataset.delta)||0)));$('#builderQuantity').textContent=state.builder.quantity;updateSummary();}
    else if(action==='cart-qty'){const item=state.cart[Number(button.dataset.index)];if(item){item.qty=Math.max(1,Math.min(99,item.qty+(Number(button.dataset.delta)||0)));persist();openCart();updateCartUi();}}
    else if(action==='remove-cart'){state.cart.splice(Number(button.dataset.index),1);persist();openCart();updateCartUi();}
    else if(action==='payment')openPayment(button.dataset.id);
    else if(action==='view-proof')showPaymentProof(button.dataset.id);
    else if(action==='edit-customer-order')customerEditOrder(button.dataset.id);
    else if(action==='cancel-customer-order')cancelCustomerOrder(button.dataset.id);
    else if(action==='upload-proof')uploadProof(button.dataset.id);
    else if(action==='receipt')openReceipt(button.dataset.id);
    else if(action==='order-history')openOrderHistory();
    else if(action==='clear-guest-history')clearGuestHistory();
    else if(action==='print')window.print();
    else if(action==='confirm-payment')confirmPayment(button.dataset.id);
    else if(action==='delete-ledger')deleteLedgerEntry(button.dataset.id);
    else if(action==='finance-filter')toggleFinanceExclusion(button.dataset.id);
    else if(action==='export-csv')exportFinanceCSV();
    else if(action==='logout-customer'){if(cloudReady){CLOUD.logout().catch(()=>{});cloudRole=null;cloudUser=null;applyCloudData(null);}sessionStorage.removeItem(CUSTOMER_SESSION);closeModal();toast('Keluar dari akun pelanggan.');}
    else if(action==='remove-address')removeCustomerAddress(Number(button.dataset.index));
    if(button.closest('.main-nav'))$('.main-nav').classList.remove('open');
  });
  document.addEventListener('change',event=>{
    const target=event.target;
    if(target.matches('[data-cracker]')){const id=target.dataset.cracker;if(target.checked&&!state.builder.selected.includes(id))state.builder.selected.push(id);else if(!target.checked)state.builder.selected=state.builder.selected.filter(item=>item!==id);persist();renderCrackers();}
    else if(target.matches('input[name="heroFile"]')){const file=target.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){target.value='';toast('Pilih file gambar seperti JPG, PNG, atau WebP.');return;}const preview=$('#heroPhotoPreview');if(preview){const url=URL.createObjectURL(file);preview.onload=()=>URL.revokeObjectURL(url);preview.src=url;}}
    else if(target.name==='weight'){state.builder.weight=Number(target.value);persist();renderWeightOptions();updateMixSummary();}
    else if(target.name==='flavor'){const signature=SIGNATURES.find(item=>item.id===target.value)||SIGNATURES[0];state.builder.flavor=signature.id;persist();renderFlavors();updateSummary();}
    else if(target.name==='seasoning'){const id=target.value;if(target.checked)state.builder.seasonings[id]=Number(state.builder.seasonings[id])||.5;else delete state.builder.seasonings[id];persist();renderFlavors();updateSummary();}
    else if(target.matches('[data-seasoning-spoons]')){state.builder.seasonings[target.dataset.seasoningSpoons]=Number(target.value);persist();updateSummary();}
    else if(target.matches('[data-order-status]'))setOrderStatus(target.dataset.orderStatus,target.value);
    else if(target.matches('[data-courier-cost]'))setCourierCost(target.dataset.courierCost,target.value);
  });
  document.addEventListener('submit',event=>{
    const form=event.target;event.preventDefault();
    if(form.id==='checkoutForm')submitOrder(form);
    else if(form.id==='customerForm')handleCustomerForm(form);
    else if(form.id==='ownerSetupForm')handleOwnerSetup(form);
    else if(form.id==='ownerLoginForm')handleOwnerLogin(form);
    else if(form.id==='ledgerForm')addLedger(form);
    else if(form.id==='settingsForm')saveSettings(form);
    else if(form.id==='ownerProfileForm')updateOwnerProfile(form);
    else if(form.id==='blockPhoneForm')submitBlockedPhone(form);
    else if(form.id==='addAddressForm')saveCustomerAddress(form);
    else if(form.id==='customerOrderForm')saveCustomerOrder(form);
    else if(form.id==='periodForm'){const data=new FormData(form),start=String(data.get('start')),end=String(data.get('end'));if(start>end){toast('Tanggal awal harus sebelum tanggal akhir.');return;}dateStart=start;dateEnd=end;renderAdmin('finance');}
  });
  $('#modalBackdrop').addEventListener('click',event=>{if(event.target===$('#modalBackdrop'))closeModal();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#modalBackdrop').hidden)closeModal();});
  $$('img').forEach(img=>img.addEventListener('error',()=>img.classList.add('image-unavailable')));
  renderInitial();
})();
