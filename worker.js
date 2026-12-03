const COOKIE = '__Host-ksb_session';
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const FREE_SHIPPING = 70000;
const SHIPPING_FEE = 7000;
const APPROVED_OWNER_PHONES = new Set(['6289504150803','6281292971153']);
const PRODUCT_NAMES = {
  obor: 'Kerupuk Pangsit', rante: 'Kerupuk Rante', mawarputih: 'Kerupuk Mawar Putih (Rafael)',
  mawarwarna: 'Kerupuk Mawar Warna', bintang: 'Kerupuk Bintang', spiral: 'Makaroni Spiral',
  bawangwarna: 'Kerupuk Bawang Warna', jengkol: 'Kerupuk Jengkol Asbes', pipa: 'Makaroni Bantat / Pipa'
};
const INGREDIENT_IDS = new Set(['atom','kencur','aida','rawit','bawang-goreng','daun-jeruk','bbq','jagung-bakar','balado','keju']);
const SIGNATURE_RECIPES = {
  original:{name:'Bandung Original',recipe:[['atom',1.5,'sdt'],['kencur',1,'sdt'],['aida',1,'sdt'],['bawang-goreng',.5,'sdt']]},
  pedas:{name:'Cikur Jeletot',recipe:[['atom',1,'sdt'],['kencur',1.5,'sdt'],['aida',1.5,'sdt'],['rawit',.5,'sdt'],['bawang-goreng',.25,'sdt']]},
  jeruk:{name:'Bandung Jeruk',recipe:[['atom',1,'sdt'],['kencur',1,'sdt'],['aida',.5,'sdt'],['daun-jeruk',1,'sdt'],['bawang-goreng',.5,'sdt']]},
  bbq:{name:'BBQ Bandung Fusion',recipe:[['bbq',1,'sdm'],['kencur',.25,'sdt'],['bawang-goreng',.25,'sdt'],['aida',.25,'sdt']]},
  jagung:{name:'Jagung Bakar Bandung',recipe:[['jagung-bakar',1,'sdm'],['kencur',.125,'sdt'],['aida',.25,'sdt'],['bawang-goreng',.125,'sdt']]},
  balado:{name:'Balado Daun Jeruk',recipe:[['balado',1,'sdm'],['daun-jeruk',.5,'sdt'],['kencur',.125,'sdt'],['rawit',.25,'sdt']]},
  cheese:{name:'Cheese Cikur',recipe:[['keju',1,'sdm'],['kencur',.125,'sdt'],['bawang-goreng',.25,'sdt'],['aida',.125,'sdt']]}
};
const SIGNATURE_IDS = new Set(Object.keys(SIGNATURE_RECIPES));
function signatureForSettings(settings,id) {
  const base=SIGNATURE_RECIPES[id];
  if(!base)return null;
  const rows=Array.isArray(settings?.signatureRecipes?.[id])?new Map(settings.signatureRecipes[id].map(row=>[String(row.id),Number(row.amount)])):null;
  const recipe=base.recipe.map(([ingredient,defaultAmount,unit])=>{
    const amount=rows?.has(ingredient)?rows.get(ingredient):defaultAmount;
    return [ingredient,Number.isFinite(amount)?Math.max(0,Math.min(10,amount)):defaultAmount,unit];
  }).filter(([,amount])=>amount>0);
  return {name:base.name,recipe:recipe.length?recipe:base.recipe};
}
const DEFAULT_SETTINGS = {
  pricePerPouch:23800,hppPerPouch:0,pouchCost:0,shippingFee:SHIPPING_FEE,freeShippingSubtotal:FREE_SHIPPING,
  maxPackagesDay:30,initialCash:0,payee:'Trio Seblak',whatsapp:'',qrisImage:'',heroImage:'',brandLogo:'',storyImage:'',
  flavorImages:{},ingredientImages:{},productImages:{},
  paymentNote:'Scan QRIS dan unggah bukti pembayaran. Pesanan menunggu verifikasi pemilik.'
};

const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {
  status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}
});
const fail = (message, status=400) => json({error:message},status);
const nowIso = () => new Date().toISOString();
const normalizePhone = value => {
  let phone=String(value||'').replace(/\D/g,'');
  if(phone.startsWith('0')) phone='62'+phone.slice(1);
  else if(phone.startsWith('8')) phone='62'+phone;
  return phone;
};
const validPhone = value => /^\d{8,15}$/.test(value);
const randomHex = size => {
  const bytes = new Uint8Array(size); crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
};
const digestHex = async value => {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
};
const parseJson = async request => {
  const length = Number(request.headers.get('content-length')||0);
  if(length > 8_000_000) throw new Error('Ukuran kiriman terlalu besar.');
  const raw=await request.text();
  if(raw.length>8_000_000) throw new Error('Ukuran kiriman terlalu besar.');
  return JSON.parse(raw);
};
const parseCookie = (request, name) => {
  const row = (request.headers.get('cookie')||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(name+'='));
  return row ? decodeURIComponent(row.slice(name.length+1)) : '';
};
const normalizePin = value => /^\d{6}$/.test(String(value||''));

function hasPinPepper(env) {
  return typeof env.PIN_PEPPER==='string'&&env.PIN_PEPPER.length>=32;
}
async function pinKey(env) {
  return await crypto.subtle.importKey('raw',new TextEncoder().encode(env.PIN_PEPPER),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
function pinMessage(pin,salt) {
  return new TextEncoder().encode(`${salt}:${String(pin)}`);
}
async function hashPin(pin,salt,env) {
  const signature=await crypto.subtle.sign('HMAC',await pinKey(env),pinMessage(pin,salt));
  return Array.from(new Uint8Array(signature),b=>b.toString(16).padStart(2,'0')).join('');
}
function fromHex(value) {
  if(typeof value!=='string'||value.length%2||!/^[0-9a-f]+$/i.test(value)) return new Uint8Array();
  return Uint8Array.from(value.match(/.{2}/g)||[],part=>parseInt(part,16));
}
async function verifyPin(pin,salt,storedHash,env) {
  const signature=fromHex(storedHash);
  if(signature.length!==32) return false;
  return await crypto.subtle.verify('HMAC',await pinKey(env),signature,pinMessage(pin,salt));
}
async function readSession(request, env) {
  const token = parseCookie(request,COOKIE);
  if(!token) return null;
  const tokenHash = await digestHex(token), now = Math.floor(Date.now()/1000);
  const row = await env.DB.prepare('SELECT s.phone,a.role,a.name,a.addresses_json FROM sessions s JOIN accounts a ON a.phone=s.phone WHERE s.token_hash=? AND s.expires_at>?').bind(tokenHash,now).first();
  if(!row) return null;
  return {phone:row.phone,role:row.role,name:row.name,addresses:JSON.parse(row.addresses_json||'[]'),tokenHash};
}
async function requireRole(request, env, role) {
  const session = await readSession(request,env);
  return session?.role===role ? session : null;
}
async function setSession(env, phone) {
  const token = randomHex(32), tokenHash = await digestHex(token), expires = Math.floor(Date.now()/1000)+SESSION_SECONDS;
  await env.DB.prepare('INSERT INTO sessions(token_hash,phone,expires_at) VALUES(?,?,?)').bind(tokenHash,phone,expires).run();
  return {token,header:`${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`};
}
async function ensureState(env) {
  const current = await env.DB.prepare('SELECT id FROM site_state WHERE id=1').first();
  if(current) return;
  const stock = Object.fromEntries(Object.keys(PRODUCT_NAMES).map(id=>[id,50000]));
  await env.DB.prepare('INSERT OR IGNORE INTO site_state(id,settings_json,stock_json,ledger_json,updated_at) VALUES(1,?,?,?,?)')
    .bind(JSON.stringify(DEFAULT_SETTINGS),JSON.stringify(stock),'[]',nowIso()).run();
}
async function getState(env) {
  await ensureState(env);
  const row = await env.DB.prepare('SELECT settings_json,stock_json,ledger_json FROM site_state WHERE id=1').first();
  const storedSettings=JSON.parse(row.settings_json||'{}'),settings={...DEFAULT_SETTINGS,...storedSettings};
  if(storedSettings.pricePerPouch==null)settings.pricePerPouch=Math.max(0,Number(storedSettings.pricePer100g)||11900)*2;
  if(storedSettings.hppPerPouch==null)settings.hppPerPouch=Math.max(0,Number(storedSettings.hppPer100g)||0)*2;
  delete settings.pricePer100g;delete settings.hppPer100g;
  return {settings,stock:JSON.parse(row.stock_json||'{}'),ledger:JSON.parse(row.ledger_json||'[]'),rawStockJson:row.stock_json};
}
async function versionMediaUrls(env,settings) {
  const next=structuredClone(settings||{}),rows=await env.DB.prepare('SELECT media_key,updated_at FROM media').all(),versions=new Map((rows.results||[]).map(row=>[row.media_key,row.updated_at]));
  const version=value=>{
    if(typeof value!=='string')return value;
    const match=value.match(/^\/api\/media\/([a-z0-9_-]+(?:\/[a-z0-9_-]+)?)(?:\?.*)?$/i);
    const updatedAt=match&&versions.get(match[1]);
    return updatedAt?`/api/media/${match[1]}?v=${encodeURIComponent(updatedAt)}`:value;
  };
  for(const field of ['qrisImage','heroImage','brandLogo','storyImage'])next[field]=version(next[field]);
  for(const field of ['productImages','flavorImages','ingredientImages'])for(const [id,value] of Object.entries(next[field]||{}))next[field][id]=version(value);
  return next;
}
function publicSettings(settings) {
  const copy = structuredClone(settings);
  delete copy.hppPerPouch; delete copy.pouchCost; delete copy.initialCash;
  return copy;
}
function mediaKeyFor(group,id) { return `${group}/${id}`; }
function isDataImage(value) { return typeof value==='string' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(value); }
function safeOrder(order,summary=false){const copy={...order};delete copy.guestAccessKey;if(summary){copy.proofAvailable=Boolean(copy.proof);delete copy.proof;}return copy;}
async function saveSettingsAndMedia(env, settings) {
  const next = structuredClone(settings||{}), changed = [];
  const fields = [['qrisImage','payment'],['heroImage','hero'],['brandLogo','brand'],['storyImage','story']];
  for(const [field,key] of fields) if(isDataImage(next[field])) { changed.push([key,next[field]]); next[field]=`/api/media/${key}`; }
  for(const [field,group] of [['productImages','product'],['flavorImages','signature'],['ingredientImages','ingredient']]) {
    next[field]=next[field]||{};
    for(const [id,value] of Object.entries(next[field])) if(isDataImage(value)) { const key=mediaKeyFor(group,id); changed.push([key,value]); next[field][id]=`/api/media/${key}`; }
  }
  const statements=changed.map(([key,value])=>{
    if(value.length>1_850_000) throw new Error('Salah satu foto masih terlalu besar. Kompres foto sebelum mengunggah.');
    return env.DB.prepare('INSERT INTO media(media_key,data_url,updated_at) VALUES(?,?,?) ON CONFLICT(media_key) DO UPDATE SET data_url=excluded.data_url,updated_at=excluded.updated_at').bind(key,value,nowIso());
  });
  return {settings:next,statements};
}
async function getOrders(env, phone=null) {
  const query = phone ? env.DB.prepare('SELECT data_json FROM orders WHERE phone=? ORDER BY created_at DESC').bind(phone) : env.DB.prepare('SELECT data_json FROM orders ORDER BY created_at DESC');
  const rows = await query.all();
  return (rows.results||[]).map(row=>safeOrder(JSON.parse(row.data_json),true));
}
async function getAccount(env, phone) {
  return await env.DB.prepare('SELECT phone,role,name,addresses_json,created_at FROM accounts WHERE phone=?').bind(phone).first();
}
async function isPhoneBlocked(env,phone) {
  return Boolean(await env.DB.prepare('SELECT phone FROM blocked_phones WHERE phone=?').bind(phone).first());
}
async function logAccountActivity(env,phone,event,orderId='') {
  if(!validPhone(phone)) return;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO account_activity(id,phone,event,order_id,created_at) VALUES(?,?,?,?,?)')
      .bind(randomHex(12),phone,String(event).slice(0,40),String(orderId||'').slice(0,100),nowIso()),
    env.DB.prepare('DELETE FROM account_activity WHERE id IN (SELECT id FROM account_activity ORDER BY created_at DESC LIMIT -1 OFFSET 5000)')
  ]);
}
async function createAccount(env,{phone,name,pin,role,address=''}) {
  if(!validPhone(phone)||!normalizePin(pin)||!String(name||'').trim()) return fail('Isi nama, nomor WhatsApp, dan PIN 6 digit dengan benar.');
  if(role==='customer'&&await isPhoneBlocked(env,phone)) return fail('Nomor ini tidak dapat membuat akun. Hubungi admin usaha jika ini kekeliruan.',403);
  if(!hasPinPepper(env)) return fail('Rahasia PIN belum disetel. Tambahkan Secret PIN_PEPPER di Cloudflare.',503);
  if(role==='owner') {
    if(!APPROVED_OWNER_PHONES.has(phone)) return fail('Akun pemilik hanya bisa memakai nomor WhatsApp admin usaha.');
    if(typeof env.OWNER_SETUP_CODE!=='string'||env.OWNER_SETUP_CODE.length<32) return fail('Kode aktivasi pemilik belum disetel dengan aman di Cloudflare.',503);
    const owner = await env.DB.prepare("SELECT phone FROM accounts WHERE role='owner' LIMIT 1").first();
    if(owner) return fail('Akun pemilik sudah dibuat. Silakan masuk.',409);
  }
  const salt=randomHex(16), pinHash=await hashPin(pin,salt,env), addresses=address?[String(address).trim()]:[];
  try {
    await env.DB.prepare('INSERT INTO accounts(phone,role,name,pin_salt,pin_hash,addresses_json,created_at) VALUES(?,?,?,?,?,?,?)')
      .bind(phone,role,String(name).trim().slice(0,80),salt,pinHash,JSON.stringify(addresses),nowIso()).run();
  } catch(error) {
    if(String(error).includes('UNIQUE')) return fail('Nomor ini sudah memiliki akun.',409);
    throw error;
  }
  if(role==='customer') await logAccountActivity(env,phone,'account_registered');
  const session=await setSession(env,phone);
  return json({user:{phone,role,name:String(name).trim(),addresses}},201,{'set-cookie':session.header});
}
async function rateLimit(env,request,phone) {
  const ip=request.headers.get('CF-Connecting-IP')||'unknown', key=await digestHex(`${ip}:${phone}`), now=Math.floor(Date.now()/1000);
  const row=await env.DB.prepare('SELECT window_started,attempts,locked_until FROM auth_attempts WHERE attempt_key=?').bind(key).first();
  if(row&&Number(row.locked_until)>now) return false;
  if(!row||now-Number(row.window_started)>900) await env.DB.prepare('INSERT INTO auth_attempts(attempt_key,window_started,attempts,locked_until) VALUES(?,?,0,0) ON CONFLICT(attempt_key) DO UPDATE SET window_started=excluded.window_started,attempts=0,locked_until=0').bind(key,now).run();
  return true;
}
async function failedLogin(env,request,phone) {
  const ip=request.headers.get('CF-Connecting-IP')||'unknown',key=await digestHex(`${ip}:${phone}`),now=Math.floor(Date.now()/1000);
  const row=await env.DB.prepare('SELECT window_started,attempts FROM auth_attempts WHERE attempt_key=?').bind(key).first();
  const attempts=row&&now-Number(row.window_started)<=900?Number(row.attempts)+1:1;
  await env.DB.prepare('INSERT INTO auth_attempts(attempt_key,window_started,attempts,locked_until) VALUES(?,?,?,?) ON CONFLICT(attempt_key) DO UPDATE SET window_started=excluded.window_started,attempts=excluded.attempts,locked_until=excluded.locked_until')
    .bind(key,attempts===1?now:Number(row?.window_started||now),attempts,attempts>=8?now+900:0).run();
}
async function clearFailedLogin(env,request,phone) {
  const ip=request.headers.get('CF-Connecting-IP')||'unknown',key=await digestHex(`${ip}:${phone}`);
  await env.DB.prepare('DELETE FROM auth_attempts WHERE attempt_key=?').bind(key).run();
}
async function login(request,env) {
  const body=await parseJson(request),phone=normalizePhone(body.phone),pin=String(body.pin||'');
  if(!validPhone(phone)||!normalizePin(pin)) return fail('Nomor WhatsApp atau PIN tidak cocok.',401);
  if(!hasPinPepper(env)) return fail('Rahasia PIN belum disetel. Tambahkan Secret PIN_PEPPER di Cloudflare.',503);
  if(!await rateLimit(env,request,phone)) return fail('Terlalu banyak percobaan. Coba lagi 15 menit lagi.',429);
  if(await isPhoneBlocked(env,phone)) return fail('Nomor ini diblokir dari layanan. Hubungi admin usaha jika ini kekeliruan.',403);
  const account=await env.DB.prepare('SELECT phone,role,name,pin_salt,pin_hash,addresses_json FROM accounts WHERE phone=?').bind(phone).first();
  if(!account||!await verifyPin(pin,account.pin_salt,account.pin_hash,env)) { await failedLogin(env,request,phone); return fail('Nomor WhatsApp atau PIN tidak cocok.',401); }
  await clearFailedLogin(env,request,phone);
  if(account.role==='customer') await logAccountActivity(env,phone,'login');
  const session=await setSession(env,phone), user={phone,role:account.role,name:account.name,addresses:JSON.parse(account.addresses_json||'[]')};
  return json({user},200,{'set-cookie':session.header});
}
function validImageData(value) { return isDataImage(value) && value.length<=1_850_000; }
async function createOrder(request,env,session) {
  const body=await parseJson(request),{settings,stock}=await getState(env);
  const owner=await env.DB.prepare("SELECT phone FROM accounts WHERE role='owner' LIMIT 1").first();
  if(!owner||!settings.qrisImage||!String(settings.payee||'').trim()) return fail('Toko belum siap menerima pesanan. Pemilik perlu membuat akun dan mengatur QRIS pembayaran terlebih dahulu.',503);
  const phone=session?.role==='customer'?session.phone:normalizePhone(body.phone);
  if(await isPhoneBlocked(env,phone)) return fail('Nomor ini diblokir dari layanan. Hubungi admin usaha jika ini kekeliruan.',403);
  const name=String(body.name||session?.name||'').trim().slice(0,80),address=String(body.address||'').trim().slice(0,1000),note=String(body.note||'').trim().slice(0,500);
  if(!validPhone(phone)||!name||!address) return fail('Nama, nomor WhatsApp, dan alamat lengkap wajib diisi.');
  if(!Array.isArray(body.items)||!body.items.length||body.items.length>50) return fail('Isi tas pesanan tidak valid.');
  const items=[];
  for(const raw of body.items) {
    const weight=Number(raw.weight),qty=Number(raw.qty);
    if(weight!==200||!Number.isInteger(qty)||qty<1||qty>99||!Array.isArray(raw.mix)||!raw.mix.length) return fail('Setiap pouch saat ini berukuran 200 g. Perbarui pilihan lalu coba lagi.');
    const mix=[];
    for(const part of raw.mix) {
      const id=String(part.id||''),grams=Number(part.grams);
      if(!PRODUCT_NAMES[id]||!Number.isFinite(grams)||grams<=0) return fail('Jenis kerupuk atau berat tidak valid.');
      mix.push({id,name:PRODUCT_NAMES[id],grams});
    }
    if(Math.abs(mix.reduce((sum,row)=>sum+row.grams,0)-weight)>1) return fail('Jumlah gram campuran tidak sama dengan berat pouch.');
    const seasoningMode=raw.seasoningMode==='custom'?'custom':'signature';
    const signatureId=String(raw.signatureId||raw.flavor||'original'),signature=signatureForSettings(settings,signatureId);
    const seasonings=seasoningMode==='signature'&&signature?signature.recipe.map(([id,amount,unit])=>({id,spoons:amount*(unit==='sdm'?3:1)})):(Array.isArray(raw.seasonings)?raw.seasonings:[]).slice(0,10).filter(s=>INGREDIENT_IDS.has(String(s.id))&&Number(s.spoons)>0&&Number(s.spoons)<=5).map(s=>({id:String(s.id),spoons:Number(s.spoons)}));
    if(!seasonings.length) return fail('Pilih bumbu sebelum memesan.');
    if(seasoningMode==='signature'&&!signature)return fail('Pilih salah satu racikan Signature yang tersedia.');
    items.push({...raw,id:String(raw.id||crypto.randomUUID()).slice(0,80),weight,qty,mix,seasonings,seasoningMode,
      flavor:seasoningMode==='signature'?signatureId:seasonings[0].id,signatureId:seasoningMode==='signature'?signatureId:null,
      signatureName:seasoningMode==='signature'?signature.name:'',signatureVersion:seasoningMode==='signature'?2:0,signatureRecipe:seasoningMode==='signature'?signature.recipe.map(([id,amount,unit])=>({id,amount,unit})):[],seasoningVersion:2,
      price:Math.max(0,Math.round(Number(settings.pricePerPouch)||0)),unitCost:Math.max(0,Math.round(Number(settings.hppPerPouch)||0)+(Number(settings.pouchCost)||0))});
  }
  const packages=items.reduce((sum,item)=>sum+item.qty,0),subtotal=items.reduce((sum,item)=>sum+item.price*item.qty,0),freeThreshold=Math.max(0,Number(settings.freeShippingSubtotal)||FREE_SHIPPING),shipping=subtotal>=freeThreshold?0:Math.max(0,Number(settings.shippingFee??SHIPPING_FEE)),total=subtotal+shipping;
  const used={};
  for(const item of items) for(const part of item.mix) used[part.id]=(used[part.id]||0)+part.grams*item.qty;
  for(const [id,grams] of Object.entries(used)) if((Number(stock[id])||0)<grams) return fail(`Stok ${PRODUCT_NAMES[id]} tidak cukup.`,409);
  const dateIso=d=>{
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);
    const fields=Object.fromEntries(parts.map(part=>[part.type,part.value]));return `${fields.year}-${fields.month}-${fields.day}`;
  };
  const tomorrow=new Date(Date.now()+24*60*60*1000);
  while(dateIso(tomorrow)===dateIso(new Date())) tomorrow.setTime(tomorrow.getTime()+60*60*1000);
  const tomorrowIso=dateIso(tomorrow),capacity=Math.max(1,Number(settings.maxPackagesDay)||30);
  const tomorrowRows=await env.DB.prepare("SELECT data_json FROM orders WHERE delivery_date=? AND status NOT IN ('Dibatalkan','Selesai')").bind(tomorrowIso).all();
  const tomorrowCount=(tomorrowRows.results||[]).reduce((sum,row)=>sum+(JSON.parse(row.data_json).packages||0),0);
  if(tomorrowCount+packages>capacity) tomorrow.setDate(tomorrow.getDate()+1);
  const now=nowIso(),id=`KSB-${dateIso(new Date()).replace(/-/g,'')}-${randomHex(5).toUpperCase()}`;
  const order={id,createdAt:now,paidAt:null,customerName:name,customerPhone:phone,address,note,items,packages,subtotal,shipping,total,deliveryDate:dateIso(tomorrow),status:'Menunggu pembayaran',paymentStatus:'Belum dibayar',payerName:'',proof:'',guestAccessKey:session?.role==='customer'?'':randomHex(32),courierActualCost:null,ownerNote:''};
  for(const [productId,grams] of Object.entries(used)) stock[productId]=Math.max(0,(Number(stock[productId])||0)-grams);
  const update=env.DB.prepare('UPDATE site_state SET stock_json=?,updated_at=? WHERE id=1 AND stock_json=?').bind(JSON.stringify(stock),now,(await getState(env)).rawStockJson);
  const insert=env.DB.prepare('INSERT INTO orders(id,phone,delivery_date,status,created_at,data_json) SELECT ?,?,?,?,?,? WHERE changes()>0').bind(id,phone,order.deliveryDate,order.status,now,JSON.stringify(order));
  const results=await env.DB.batch([update,insert]);
  if(!results[0]?.meta?.changes) return fail('Stok baru saja berubah. Muat ulang halaman lalu coba lagi.',409);
  await logAccountActivity(env,phone,'order_created',id);
  if(session?.role==='customer'&&body.saveAddress) {
    const account=await getAccount(env,phone),addresses=JSON.parse(account?.addresses_json||'[]');
    if(!addresses.includes(address)) addresses.unshift(address);
    await env.DB.prepare('UPDATE accounts SET name=?,addresses_json=? WHERE phone=?').bind(name,JSON.stringify(addresses.slice(0,10)),phone).run();
  }
  return json({order,stock},201);
}
async function getOwnerState(env,session) {
  const state=await getState(env),orders=await getOrders(env),account=await getAccount(env,session.phone);
  return json({settings:await versionMediaUrls(env,state.settings),stock:state.stock,ledger:state.ledger,orders,owner:{phone:account.phone,name:account.name}});
}
async function getOwnerAccounts(env) {
  const [accountRows,activityRows,blockedRows]=await Promise.all([
    env.DB.prepare("SELECT a.phone,a.name,a.created_at,(SELECT COUNT(*) FROM orders o WHERE o.phone=a.phone) AS order_count,(SELECT x.created_at FROM account_activity x WHERE x.phone=a.phone ORDER BY x.created_at DESC LIMIT 1) AS last_activity FROM accounts a WHERE a.role='customer' ORDER BY a.created_at DESC LIMIT 300").all(),
    env.DB.prepare('SELECT id,phone,event,order_id,created_at FROM account_activity ORDER BY created_at DESC LIMIT 300').all(),
    env.DB.prepare('SELECT phone,reason,blocked_at,blocked_by FROM blocked_phones ORDER BY blocked_at DESC LIMIT 300').all()
  ]);
  return json({accounts:accountRows.results||[],activities:activityRows.results||[],blockedPhones:blockedRows.results||[]});
}
async function blockCustomerPhone(request,env,owner) {
  const body=await parseJson(request),phone=normalizePhone(body.phone),reason=String(body.reason||'').trim().slice(0,240);
  if(!validPhone(phone)||!reason) return fail('Masukkan nomor WhatsApp dan alasan pemblokiran.');
  if(APPROVED_OWNER_PHONES.has(phone)) return fail('Nomor admin pemilik tidak dapat diblokir.');
  const account=await env.DB.prepare('SELECT role FROM accounts WHERE phone=?').bind(phone).first();
  if(account?.role==='owner') return fail('Akun pemilik tidak dapat dihapus atau diblokir.');
  const timestamp=nowIso();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO blocked_phones(phone,reason,blocked_at,blocked_by) VALUES(?,?,?,?) ON CONFLICT(phone) DO UPDATE SET reason=excluded.reason,blocked_at=excluded.blocked_at,blocked_by=excluded.blocked_by').bind(phone,reason,timestamp,owner.phone),
    env.DB.prepare('INSERT INTO account_activity(id,phone,event,order_id,created_at) VALUES(?,?,?,?,?)').bind(randomHex(12),phone,'phone_blocked','',timestamp),
    env.DB.prepare('DELETE FROM sessions WHERE phone=?').bind(phone),
    env.DB.prepare("DELETE FROM accounts WHERE phone=? AND role='customer'").bind(phone),
    env.DB.prepare('DELETE FROM account_activity WHERE id IN (SELECT id FROM account_activity ORDER BY created_at DESC LIMIT -1 OFFSET 5000)')
  ]);
  return json({ok:true,phone});
}
async function unblockCustomerPhone(env,phone) {
  phone=normalizePhone(phone);
  if(!validPhone(phone)) return fail('Nomor WhatsApp tidak valid.');
  await env.DB.prepare('DELETE FROM blocked_phones WHERE phone=?').bind(phone).run();
  await logAccountActivity(env,phone,'phone_unblocked');
  return json({ok:true,phone});
}
async function saveOwnerState(request,env) {
  const body=await parseJson(request),old=await getState(env),settings={...old.settings,...(body.settings||{})},stock={...old.stock,...(body.stock||{})};
  const shippingFee=Number(settings.shippingFee??old.settings.shippingFee??SHIPPING_FEE);
  if(!Number.isInteger(shippingFee)||shippingFee<0||shippingFee>1_000_000)return fail('Tarif ongkir harus bilangan bulat antara Rp0 dan Rp1.000.000.');
  const freeShippingSubtotal=Number(settings.freeShippingSubtotal??FREE_SHIPPING);
  if(!Number.isInteger(freeShippingSubtotal)||freeShippingSubtotal<1_000||freeShippingSubtotal>10_000_000)return fail('Batas gratis ongkir harus antara Rp1.000 dan Rp10.000.000.');
  settings.shippingFee=shippingFee;settings.freeShippingSubtotal=freeShippingSubtotal;
  if(settings.signatureRecipes!==undefined){
    const normalizedRecipes={};
    for(const [signatureId,base] of Object.entries(SIGNATURE_RECIPES)){
      const rows=settings.signatureRecipes?.[signatureId];
      if(!Array.isArray(rows)||rows.length!==base.recipe.length)return fail('Takaran '+base.name+' tidak lengkap.');
      const clean=base.recipe.map(([ingredient,defaultAmount,unit],index)=>{
        const row=rows[index],amount=Number(row?.amount);
        if(String(row?.id)!==ingredient||!Number.isFinite(amount)||amount<0||amount>10)return null;
        return {id:ingredient,amount,unit};
      });
      if(clean.some(row=>!row)||!clean.some(row=>row.amount>0))return fail('Periksa kembali takaran '+base.name+'. Minimal satu bumbu harus lebih dari 0.');
      normalizedRecipes[signatureId]=clean;
    }
    settings.signatureRecipes=normalizedRecipes;
  }
  for(const id of Object.keys(PRODUCT_NAMES)) stock[id]=Math.max(0,Math.round(Number(stock[id])||0));
  const media=await saveSettingsAndMedia(env,settings),ledger=Array.isArray(body.ledger)?body.ledger.slice(-500):old.ledger;
  const stmt=env.DB.prepare('UPDATE site_state SET settings_json=?,stock_json=?,ledger_json=?,updated_at=? WHERE id=1')
    .bind(JSON.stringify(media.settings),JSON.stringify(stock),JSON.stringify(ledger),nowIso());
  await env.DB.batch([...media.statements,stmt]);
  return json({settings:await versionMediaUrls(env,media.settings),stock,ledger});
}
async function updateOwnerOrder(request,env,id) {
  const orderRow=await env.DB.prepare('SELECT status,data_json FROM orders WHERE id=?').bind(id).first();
  if(!orderRow) return fail('Pesanan tidak ditemukan.',404);
  const body=await parseJson(request),order=JSON.parse(orderRow.data_json),allowed=['status','paymentStatus','paidAt','deliveredAt','courierActualCost','ownerNote','excludedFromFinance','financeExclusionReason','financeExcludedAt'];
  const statuses=new Set(['Menunggu pembayaran','Menunggu verifikasi pembayaran','Pembayaran diverifikasi','Disiapkan','Dalam pengiriman','Selesai','Dibatalkan']);
  if(body.status!==undefined&&!statuses.has(body.status)) return fail('Status pesanan tidak valid.');
  const wasCanceled=order.status==='Dibatalkan';
  for(const key of allowed) if(body[key]!==undefined) order[key]=body[key];
  if(order.status==='Selesai'&&!order.deliveredAt) order.deliveredAt=nowIso();
  if(order.status==='Dibatalkan'){
    order.excludedFromFinance=true;order.financeExclusionReason=order.financeExclusionReason||'Pesanan dibatalkan';order.financeExcludedAt=order.financeExcludedAt||nowIso();
  }
  const cancelTransition=order.status==='Dibatalkan'&&!wasCanceled;
  const update=cancelTransition
    ?env.DB.prepare('UPDATE orders SET status=?,data_json=? WHERE id=? AND status<>?').bind(order.status,JSON.stringify(order),id,'Dibatalkan')
    :env.DB.prepare('UPDATE orders SET status=?,data_json=? WHERE id=?').bind(order.status,JSON.stringify(order),id);
  const statements=[update];if(cancelTransition){const restore=stockRestorationStatement(env,order);if(restore)statements.push(restore);}
  const results=await env.DB.batch(statements);
  if(cancelTransition&&!results[0]?.meta?.changes)return fail('Status pesanan baru saja berubah. Muat ulang lalu coba lagi.',409);
  return json({order});
}
function stockRestorationStatement(env,order){
  const used={};for(const item of order.items||[])for(const part of item.mix||[])if(PRODUCT_NAMES[part.id])used[part.id]=(used[part.id]||0)+Number(part.grams||0)*Number(item.qty||0);
  const pairs=Object.entries(used).filter(([,grams])=>Number.isFinite(grams)&&grams>0);if(!pairs.length)return null;
  const paths=pairs.map(([id])=>`'$.${id}', COALESCE(json_extract(stock_json,'$.${id}'),0)+?`).join(',');
  return env.DB.prepare(`UPDATE site_state SET stock_json=json_set(stock_json,${paths}),updated_at=? WHERE id=1 AND changes()>0`).bind(...pairs.map(([,grams])=>Math.round(grams)),nowIso());
}
async function updateCustomerOrder(request,env,id,session){
  const row=await env.DB.prepare('SELECT phone,status,data_json FROM orders WHERE id=?').bind(id).first();if(!row)return fail('Pesanan tidak ditemukan.',404);
  const body=await parseJson(request),order=JSON.parse(row.data_json);
  if(session?.role==='owner')return fail('Gunakan dashboard pemilik untuk mengubah pesanan.',403);
  if(session?.role==='customer'){if(session.phone!==row.phone)return fail('Akun ini tidak memiliki pesanan tersebut.',403);}
  else if(!order.guestAccessKey||body.guestAccessKey!==order.guestAccessKey)return fail('Akses riwayat tamu tidak cocok dengan perangkat ini.',403);
  const editable=['Menunggu pembayaran','Menunggu verifikasi pembayaran','Pembayaran diverifikasi'];
  if(!editable.includes(order.status)||order.paymentStatus==='Lunas terkonfirmasi')return fail('Pesanan sudah diproses atau dibayar terkonfirmasi. Hubungi admin untuk perubahan.',409);
  if(body.action==='cancel'){
    order.status='Dibatalkan';order.excludedFromFinance=true;order.financeExclusionReason='Dibatalkan oleh pelanggan';order.financeExcludedAt=nowIso();
    const update=env.DB.prepare("UPDATE orders SET status=?,data_json=? WHERE id=? AND status=?").bind(order.status,JSON.stringify(order),id,row.status),restore=stockRestorationStatement(env,order),results=await env.DB.batch(restore?[update,restore]:[update]);
    if(!results[0]?.meta?.changes)return fail('Status pesanan baru saja berubah. Muat ulang lalu coba lagi.',409);
    await logAccountActivity(env,row.phone,'order_canceled',id);
    return json({order:safeOrder(order)});
  }
  if(body.action!=='edit')return fail('Aksi pesanan tidak valid.');
  const name=String(body.name||'').trim().slice(0,80),address=String(body.address||'').trim().slice(0,1000),note=String(body.note||'').trim().slice(0,500);
  if(!name||!address)return fail('Nama penerima dan alamat lengkap wajib diisi.');
  order.customerName=name;order.address=address;order.note=note;
  const update=await env.DB.prepare('UPDATE orders SET data_json=? WHERE id=? AND status=?').bind(JSON.stringify(order),id,row.status).run();
  if(!update.meta?.changes)return fail('Status pesanan baru saja berubah. Muat ulang lalu coba lagi.',409);
  await logAccountActivity(env,row.phone,'order_updated',id);
  return json({order:safeOrder(order)});
}
async function updatePayment(request,env,id,session) {
  const row=await env.DB.prepare('SELECT phone,data_json FROM orders WHERE id=?').bind(id).first();
  if(!row) return fail('Pesanan tidak ditemukan.',404);
  const body=await parseJson(request),order=JSON.parse(row.data_json);
  if(session?.role==='customer'){if(session.phone!==row.phone)return fail('Akun ini tidak memiliki pesanan tersebut.',403);}
  else if(session?.role!=='owner'&&(!order.guestAccessKey||body.guestAccessKey!==order.guestAccessKey))return fail('Akses riwayat tamu tidak cocok dengan perangkat ini.',403);
  const payerName=String(body.payerName||'').trim().slice(0,80);
  if(!payerName) return fail('Isi nama pada pembayaran.');
  if(body.proof!==undefined) {
    if(!validImageData(body.proof)) return fail('Foto bukti tidak valid atau terlalu besar.');
    order.proof=body.proof;
  }
  if(!order.proof) return fail('Pilih foto bukti pembayaran.');
  order.payerName=payerName;order.paymentStatus='Menunggu verifikasi';order.status='Menunggu verifikasi pembayaran';
  await env.DB.prepare('UPDATE orders SET status=?,data_json=? WHERE id=?').bind(order.status,JSON.stringify(order),id).run();
  await logAccountActivity(env,row.phone,'payment_submitted',id);
  return json({order:safeOrder(order)});
}
async function ownerProfile(request,env,session) {
  const body=await parseJson(request),phone=normalizePhone(body.phone),name=String(body.name||'').trim().slice(0,80),pin=String(body.pin||'');
  if(!validPhone(phone)||!name) return fail('Isi nama dan nomor WhatsApp yang valid.');
  if(!APPROVED_OWNER_PHONES.has(phone)) return fail('Nomor akun pemilik harus salah satu nomor admin usaha.');
  const account=await getAccount(env,session.phone);
  if(!account||account.role!=='owner') return fail('Sesi pemilik tidak ditemukan.',401);
  try {
    if(pin) {
      if(!normalizePin(pin)) return fail('PIN baru harus terdiri dari 6 angka.');
      if(!hasPinPepper(env)) return fail('Rahasia PIN belum disetel. Tambahkan Secret PIN_PEPPER di Cloudflare.',503);
      const salt=randomHex(16),hash=await hashPin(pin,salt,env);
      await env.DB.prepare('UPDATE accounts SET phone=?,name=?,pin_salt=?,pin_hash=? WHERE phone=?').bind(phone,name,salt,hash,session.phone).run();
    } else await env.DB.prepare('UPDATE accounts SET phone=?,name=? WHERE phone=?').bind(phone,name,session.phone).run();
    await env.DB.prepare('UPDATE sessions SET phone=? WHERE token_hash=?').bind(phone,session.tokenHash).run();
  } catch(error) { if(String(error).includes('UNIQUE')) return fail('Nomor WhatsApp sudah dipakai akun lain.',409); throw error; }
  return json({owner:{phone,name}});
}
async function dispatch(request,env) {
  if(!env.DB) return fail('Database D1 belum dihubungkan dengan binding bernama DB.',503);
  const url=new URL(request.url),path=url.pathname,method=request.method;
  if(path==='/api/bootstrap'&&method==='GET') {
    const state=await getState(env),owner=await env.DB.prepare("SELECT phone FROM accounts WHERE role='owner' LIMIT 1").first();
    return json({settings:publicSettings(await versionMediaUrls(env,state.settings)),stock:state.stock,ownerExists:Boolean(owner)});
  }
  if(path==='/api/auth/customer/register'&&method==='POST') {
    const body=await parseJson(request);return await createAccount(env,{phone:normalizePhone(body.phone),name:body.name,pin:body.pin,role:'customer',address:body.address});
  }
  if(path==='/api/auth/owner/register'&&method==='POST') {
    const body=await parseJson(request);
    if(typeof env.OWNER_SETUP_CODE!=='string'||env.OWNER_SETUP_CODE.length<32) return fail('Kode aktivasi pemilik belum disetel dengan aman di Cloudflare.',503);
    if(typeof body.setupCode!=='string'||body.setupCode!==env.OWNER_SETUP_CODE) return fail('Kode aktivasi pemilik tidak cocok.',403);
    const created=await createAccount(env,{phone:normalizePhone(body.phone),name:body.name,pin:body.pin,role:'owner'});
    if(created.status===201) await env.DB.prepare("UPDATE site_state SET updated_at=? WHERE id=1").bind(nowIso()).run();
    return created;
  }
  if(path==='/api/auth/login'&&method==='POST') return await login(request,env);
  if(path==='/api/auth/logout'&&method==='POST') {
    const token=parseCookie(request,COOKIE);if(token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await digestHex(token)).run();
    return json({ok:true},200,{'set-cookie':`${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`});
  }
  if(path==='/api/session'&&method==='GET') {
    const session=await readSession(request,env);if(!session) return json({user:null});
    if(session.role==='owner') return json({user:{phone:session.phone,role:'owner',name:session.name}});
    const orders=await getOrders(env,session.phone);
    return json({user:{phone:session.phone,role:'customer',name:session.name,addresses:session.addresses,orders}});
  }
  if(path==='/api/owner/state'&&method==='GET') {
    const session=await requireRole(request,env,'owner');if(!session) return fail('Masuk sebagai pemilik untuk membuka data ini.',401);
    return await getOwnerState(env,session);
  }
  if(path==='/api/owner/state'&&method==='PUT') {
    const session=await requireRole(request,env,'owner');if(!session) return fail('Sesi pemilik berakhir. Masuk lagi.',401);
    return await saveOwnerState(request,env);
  }
  if(path==='/api/owner/profile'&&method==='PUT') {
    const session=await requireRole(request,env,'owner');if(!session) return fail('Sesi pemilik berakhir. Masuk lagi.',401);
    return await ownerProfile(request,env,session);
  }
  if(path==='/api/owner/accounts'&&method==='GET') {
    if(!await requireRole(request,env,'owner')) return fail('Masuk sebagai pemilik untuk melihat akun pelanggan.',401);
    return await getOwnerAccounts(env);
  }
  if(path==='/api/owner/accounts/block'&&method==='POST') {
    const owner=await requireRole(request,env,'owner');if(!owner) return fail('Masuk sebagai pemilik untuk memblokir nomor.',401);
    return await blockCustomerPhone(request,env,owner);
  }
  const blockedPhone=path.match(/^\/api\/owner\/blocked-phones\/([^/]+)$/);
  if(blockedPhone&&method==='DELETE') {
    if(!await requireRole(request,env,'owner')) return fail('Masuk sebagai pemilik untuk membuka blokir.',401);
    return await unblockCustomerPhone(env,decodeURIComponent(blockedPhone[1]));
  }
  const ownerOrder=path.match(/^\/api\/owner\/orders\/([^/]+)$/);
  if(ownerOrder&&method==='PATCH') {
    if(!await requireRole(request,env,'owner')) return fail('Masuk sebagai pemilik untuk mengubah pesanan.',401);
    return await updateOwnerOrder(request,env,decodeURIComponent(ownerOrder[1]));
  }
  const ledgerDelete=path.match(/^\/api\/owner\/ledger\/([^/]+)$/);
  if(ledgerDelete&&method==='DELETE') {
    if(!await requireRole(request,env,'owner')) return fail('Masuk sebagai pemilik untuk mengubah laporan.',401);
    const state=await getState(env),id=decodeURIComponent(ledgerDelete[1]);
    const ledger=state.ledger.filter(item=>item.id!==id);
    await env.DB.prepare('UPDATE site_state SET ledger_json=?,updated_at=? WHERE id=1').bind(JSON.stringify(ledger),nowIso()).run();
    return json({ledger});
  }
  if(path==='/api/owner/ledger'&&method==='POST') {
    if(!await requireRole(request,env,'owner')) return fail('Masuk sebagai pemilik untuk mencatat biaya.',401);
    const body=await parseJson(request),entry=body.entry;
    if(!entry||!entry.id||!Number(entry.amount)||Number(entry.amount)<1) return fail('Catatan biaya tidak valid.');
    const state=await getState(env),ledger=[entry,...state.ledger.filter(item=>item.id!==entry.id)].slice(0,500);
    await env.DB.prepare('UPDATE site_state SET ledger_json=?,updated_at=? WHERE id=1').bind(JSON.stringify(ledger),nowIso()).run();
    return json({entry,ledger},201);
  }
  if(path==='/api/orders'&&method==='POST') {
    const session=await readSession(request,env);return await createOrder(request,env,session);
  }
  const payment=path.match(/^\/api\/orders\/([^/]+)\/payment$/);
  if(payment&&method==='POST') return await updatePayment(request,env,decodeURIComponent(payment[1]),await readSession(request,env));
  const orderPath=path.match(/^\/api\/orders\/([^/]+)$/);
  if(orderPath&&method==='PATCH') return await updateCustomerOrder(request,env,decodeURIComponent(orderPath[1]),await readSession(request,env));
  if(orderPath&&method==='GET') {
    const id=decodeURIComponent(orderPath[1]),row=await env.DB.prepare('SELECT phone,data_json FROM orders WHERE id=?').bind(id).first();
    if(!row) return fail('Nomor pesanan tidak ditemukan.',404);
    const session=await readSession(request,env),order=JSON.parse(row.data_json),accessKey=request.headers.get('x-ksb-order-key')||'';
    if(session?.role==='customer'){if(session.phone!==row.phone)return fail('Akun ini tidak memiliki pesanan tersebut.',403);}
    else if(session?.role!=='owner'&&(!order.guestAccessKey||accessKey!==order.guestAccessKey))return fail('Riwayat pesanan tamu hanya tersedia di perangkat tempat pemesanan dibuat.',403);
    return json({order:safeOrder(order,url.searchParams.get('summary')==='1')});
  }
  const media=path.match(/^\/api\/media\/([a-z0-9_-]+(?:\/[a-z0-9_-]+)?)$/i);
  if(media&&method==='GET') {
    const row=await env.DB.prepare('SELECT data_url FROM media WHERE media_key=?').bind(media[1]).first();
    if(!row) return fail('Gambar tidak ditemukan.',404);
    const match=row.data_url.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([\s\S]+)$/i);
    if(!match) return fail('Format media tidak didukung.',415);
    const binary=atob(match[2]),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    return new Response(bytes,{headers:{'content-type':match[1],'cache-control':'public, max-age=86400'}});
  }
  if(path==='/api/account/addresses'&&method==='PUT') {
    const session=await requireRole(request,env,'customer');if(!session) return fail('Masuk sebagai pelanggan untuk mengubah alamat.',401);
    const body=await parseJson(request),addresses=Array.isArray(body.addresses)?body.addresses.map(v=>String(v).trim().slice(0,1000)).filter(Boolean).slice(0,10):[];
    await env.DB.prepare('UPDATE accounts SET addresses_json=? WHERE phone=?').bind(JSON.stringify(addresses),session.phone).run();
    return json({addresses});
  }
  return fail('Alamat API tidak ditemukan.',404);
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/')) {
      try { return await dispatch(request,env); }
      catch(error) { return fail(error?.message||'Terjadi kesalahan pada server.',500); }
    }
    return env.ASSETS.fetch(request);
  }
};
