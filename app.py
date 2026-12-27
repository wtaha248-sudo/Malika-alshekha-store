#!/usr/bin/env python3
"""Malika / Al Sheikha production store. Stdlib HTTP; SQLite local, PostgreSQL via DATABASE_URL."""
import os, re, json, hmac, hashlib, secrets, sqlite3, urllib.parse, time, sys, threading
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime, timezone

BASE = os.path.dirname(os.path.abspath(__file__))
DB_URL = os.environ.get("DATABASE_URL", "")
SQLITE_PATH = os.environ.get("SQLITE_PATH", os.path.join(BASE, "store.db"))
PRODUCTION = os.environ.get("APP_ENV","").lower()=="production" or DB_URL.startswith("postgres")
SECRET = os.environ.get("SESSION_SECRET", "")
if PRODUCTION:
    _admin_pw=os.environ.get("ADMIN_PASSWORD",""); _setup=os.environ.get("ADMIN_SETUP_TOKEN","")
    if len(SECRET)<32 or any(x in SECRET.lower() for x in ("change","example","dev-only")):
        raise SystemExit("SESSION_SECRET must be a random value of 32+ characters in production")
    if not _admin_pw and len(_setup)<24:
        raise SystemExit("Set ADMIN_PASSWORD (or a 24+ char ADMIN_SETUP_TOKEN) in production")
    if _admin_pw and (len(_admin_pw)<12 or "change" in _admin_pw.lower()):
        raise SystemExit("ADMIN_PASSWORD must be 12+ characters and not a placeholder")
elif not SECRET:
    SECRET = secrets.token_hex(32)  # ephemeral local-dev secret; sessions reset on restart
MAX_BODY = 64*1024
SESSION_TTL = 12*60*60
_rate=defaultdict(deque); _rate_lock=threading.Lock()
def rate_ok(key,limit,window):
    now_t=time.time()
    with _rate_lock:
        q=_rate[key]
        while q and q[0]<=now_t-window: q.popleft()
        if len(q)>=limit: return False
        q.append(now_t); return True
STORES = {
 "malika": {"name":"مليكة ستور","en":"Malika Store","wa":"966576879932","phone":"0576879932","logo":"/static/img/logo-malika.webp","color":"#7a1f3d"},
 "sheikha":{"name":"الشيخة فاشون","en":"Al Sheikha Fashion","wa":"966579165703","phone":"0579165703","logo":"/static/img/logo-sheikha.webp","color":"#5b2333"},
}
# model, family, color_ar, color_en, rgb
MODELS = [
 (101,"feather","أسود","Black",(20,20,20)),(102,"feather","كحلي","Navy",(25,35,80)),
 (103,"feather","أحمر","Red",(170,30,40)),(104,"feather","منت","Mint",(150,220,190)),
 (105,"feather","وردي","Pink",(230,150,175)),(106,"feather","أبيض","White",(245,245,240)),
 (107,"feather","بنفسجي","Purple",(120,70,160)),
 (201,"embroidered","أخضر","Green",(30,110,70)),(202,"embroidered","أحمر","Red",(170,30,40)),
 (203,"embroidered","أسود","Black",(20,20,20)),(204,"embroidered","وردي فاتح","Light Pink",(245,200,215)),
 (205,"embroidered","أخضر فضي","Green Silver",(60,140,110)),
]
SIZES = [("Large",1),("X Large",2),("2X Large",3),("3X Large",4)]

def now(): return datetime.now(timezone.utc).isoformat()
def price_for(n): return {1:130,2:230,3:330}.get(n, 330+100*(n-3)) if n>0 else 0

class DB:
    def __init__(self):
        self.pg = DB_URL.startswith("postgres")
        if self.pg:
            import psycopg
            from psycopg.rows import dict_row
            self.conn = psycopg.connect(DB_URL, row_factory=dict_row, autocommit=False)
        else:
            self.conn = sqlite3.connect(SQLITE_PATH, check_same_thread=False)
            self.conn.row_factory = sqlite3.Row
    def q(self, sql, args=()):
        if self.pg: sql = sql.replace("?","%s")
        cur = self.conn.cursor(); cur.execute(sql, args); return cur
    def one(self, sql, args=()):
        r = self.q(sql,args).fetchone(); return dict(r) if r else None
    def all(self, sql, args=()):
        return [dict(r) for r in self.q(sql,args).fetchall()]
    def commit(self): self.conn.commit()
    def rollback(self): self.conn.rollback()

def init_db(db):
    pk = "SERIAL PRIMARY KEY" if db.pg else "INTEGER PRIMARY KEY AUTOINCREMENT"
    for ddl in [
     f"CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY, model INTEGER, family TEXT, name TEXT, color_ar TEXT, color_en TEXT, r INTEGER,g INTEGER,b INTEGER, size TEXT, stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0), image TEXT)",
     f"CREATE TABLE IF NOT EXISTS orders(id {pk}, store TEXT, customer TEXT, phone TEXT, city TEXT, address TEXT, national TEXT, total INTEGER, status TEXT, waybill_approved INTEGER DEFAULT 0, created TEXT)",
     f"CREATE TABLE IF NOT EXISTS order_items(id {pk}, order_id INTEGER, sku TEXT, qty INTEGER)",
     "CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)",
     f"CREATE TABLE IF NOT EXISTS webhook_log(id {pk}, source TEXT, payload TEXT, created TEXT)",
    ]: db.q(ddl)
    if not db.one("SELECT sku FROM products LIMIT 1"):
        for model,family,car,cen,rgb in MODELS:
            name = ("عباية ريشة شيفون" if family=="feather" else "عباية مطرزة") + f" {model} - {car}"
            if family=="feather":
                db.q("INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                     (str(model),model,family,name,car,cen,*rgb,"Free Size 55-85 كجم",3,f"/static/img/{model}.jpg"))
            else:
                for i,(size,num) in enumerate(SIZES):
                    db.q("INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                         (f"{model}{num}",model,family,name,car,cen,*rgb,size,1 if i<3 else 0,f"/static/img/{model}.jpg"))
    db.commit()

def setting(db,k,default=""):
    r=db.one("SELECT v FROM settings WHERE k=?",(k,)); return r["v"] if r else default
def set_setting(db,k,v):
    if db.pg: db.q("INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v",(k,v))
    else: db.q("INSERT OR REPLACE INTO settings VALUES(?,?)",(k,v))
    db.commit()

def parse_national(text):
    """Extract Saudi national address components from pasted full address. Strict format/consistency only;
    registry existence requires SPL API key (settings: spl_api_key) - not claimed here."""
    t = (text or "").strip()
    # Arabic-Indic digits -> latin
    t = t.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩","0123456789"))
    if not t: return None, "العنوان الوطني مطلوب أو اكتبي المدينة والعنوان يدويًا"
    short = re.search(r"\b([A-Za-z]{4})(\d{4})\b", t)
    if not short: return None, "العنوان الوطني غلط: لا يوجد رمز قصير صحيح (4 حروف + 4 أرقام)"
    code, building = short.group(1).upper()+short.group(2), short.group(2)
    # labelled fields (Arabic/English), value until comma/newline/next label
    def field(labels):
        for lab in labels:
            m = re.search(lab+r"\s*[:：]?\s*([^،,\n]+)", t, re.I)
            if m: return m.group(1).strip(" .")
        return ""
    street = field(["شارع","Street"]); district = field(["حي","District"])
    city = field(["مدينة","City"]); postal = field(["الرمز البريدي","Postal(?: Code)?"])
    additional = field(["الرقم الإضافي","Additional(?: Number)?"])
    bld = field(["رقم المبنى","Building(?: No| Number)?"])
    postal_m = re.search(r"\b(\d{5})\b", postal or t)
    add_m = re.search(r"\b(\d{4})\b", additional) if additional else None
    errors=[]
    if bld and re.sub(r"\D","",bld) not in ("",building): errors.append("رقم المبنى لا يطابق الرمز القصير")
    if not street: errors.append("اسم الشارع ناقص")
    if not district: errors.append("الحي ناقص")
    if not city: errors.append("المدينة ناقصة")
    if not postal_m: errors.append("الرمز البريدي ناقص أو غلط (5 أرقام)")
    if additional and not add_m: errors.append("الرقم الإضافي غلط (4 أرقام)")
    if errors: return None, "العنوان الوطني غلط: " + "، ".join(errors) + ". الصقي العنوان الوطني كاملًا كما في سبل/أبشر"
    return {"short_code":code,"building":building,"street":street,"district":district,
            "city":city,"postal":postal_m.group(1),"additional":add_m.group(1) if add_m else ""}, None

def _session_token():
    exp=int(time.time())+SESSION_TTL
    sig=hmac.new(SECRET.encode(),f"admin.{exp}".encode(),hashlib.sha256).hexdigest()
    return f"{exp}.{sig}"
def admin_ok(handler):
    cookie = handler.headers.get("Cookie","")
    m = re.search(r"(?:^|;\s*)admin=(\d+)\.([0-9a-f]{64})(?:;|$)", cookie)
    if not m: return False
    exp=int(m.group(1))
    if exp < time.time(): return False
    expected=hmac.new(SECRET.encode(),f"admin.{exp}".encode(),hashlib.sha256).hexdigest()
    return hmac.compare_digest(m.group(2), expected)
def hash_password(pw):
    salt=secrets.token_bytes(16)
    dk=hashlib.pbkdf2_hmac("sha256",pw.encode(),salt,600_000)
    return f"pbkdf2_sha256$600000${salt.hex()}${dk.hex()}"
def verify_password(pw,stored):
    try:
        if stored.startswith("pbkdf2_sha256$"):
            _,iters,salt_hex,hash_hex=stored.split("$",3)
            dk=hashlib.pbkdf2_hmac("sha256",pw.encode(),bytes.fromhex(salt_hex),int(iters))
            return hmac.compare_digest(dk.hex(),hash_hex)
        # legacy unsalted hash from the first build: verify once, caller upgrades it
        return hmac.compare_digest(hashlib.sha256(pw.encode()).hexdigest(), stored)
    except Exception:
        return False
def check_password(db,pw):
    env = os.environ.get("ADMIN_PASSWORD","")
    if env: return hmac.compare_digest(pw,env)
    stored = setting(db,"admin_password_hash")
    if not stored: return None  # needs first-run setup (gated by setup token in production)
    ok=verify_password(pw,stored)
    if ok and not stored.startswith("pbkdf2_sha256$"):
        set_setting(db,"admin_password_hash",hash_password(pw))
    return ok
PUBLIC_COLS="sku,model,family,name,color_ar,size,(CASE WHEN stock>0 THEN 1 ELSE 0 END) AS available,image"

STORE_HTML = """<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>__NAME__</title>
<style>body{font-family:system-ui;margin:0;background:#faf7f5;color:#222}header{background:__COLOR__;color:#fff;padding:14px;text-align:center}
header img{height:90px;border-radius:12px;background:#fff}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;padding:12px}
.card{background:#fff;border-radius:12px;padding:10px;box-shadow:0 1px 5px #0002}.card img{width:100%;height:230px;object-fit:cover;border-radius:8px}
button{background:__COLOR__;color:#fff;border:0;padding:10px 14px;border-radius:8px;cursor:pointer}button:disabled{background:#999}
input,textarea,select{width:100%;padding:10px;margin:5px 0;border:1px solid #ccc;border-radius:8px;box-sizing:border-box}
.box{background:#fff;margin:12px;padding:14px;border-radius:12px}.out{color:#b00;font-weight:bold}.wa{background:#25d366;color:#fff;padding:10px 14px;border-radius:8px;text-decoration:none;display:inline-block}
#chatlog{max-height:180px;overflow:auto;background:#f4f4f4;padding:8px;border-radius:8px}</style></head><body>
<header><img src="__LOGO__"><h1>__NAME__</h1><p>عباية 130 ريال • قطعتين 230 • 3 قطع 330 • توصيل مجاني 3-5 أيام • الدفع عند الاستلام</p>
<p><a class="wa" target="_blank" href="https://wa.me/__WA__">التواصل بالواتساب __PHONE__</a></p></header>
<div class="box"><h3>البحث</h3>
<input id="q" placeholder="ابحثي باللون أو الموديل أو الباركود/SKU"><button onclick="searchQ()">بحث</button>
<p>بحث بالصورة: <input type="file" accept="image/*" onchange="imgSearch(event)"></p><div id="searchres"></div></div>
<div class="grid" id="grid"></div>
<div class="box"><h3>سلة الطلب</h3><div id="cart"></div><p id="total"></p>
<input id="customer" placeholder="الاسم"><input id="phone" inputmode="tel" placeholder="رقم الجوال 05xxxxxxxx">
<textarea id="national" placeholder="الصقي العنوان الوطني كاملًا كما في سبل/أبشر (مثال: RRRD1234، رقم المبنى 1234، شارع ...، حي ...، مدينة ...، الرمز البريدي 12345، الرقم الإضافي 1234)"></textarea>
<button onclick="extractAddr()">استخراج العنوان الوطني</button><div id="addr"></div>
<input id="city" placeholder="أو المدينة يدويًا"><input id="address" placeholder="أو العنوان يدويًا">
<button onclick="order()">إنشاء الطلب</button><div id="result"></div></div>
<div class="box"><h3>اسأليني بالصوت / خدمة العملاء</h3><div id="chatlog"></div>
<input id="chatin" placeholder="اكتبي سؤالك"><button onclick="chat()">إرسال</button>
<button onclick="voice()">🎤 اسأليني بالصوت</button></div>
<script>
const STORE="__STORE__";let products=[],cart={};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeSku=v=>/^[A-Za-z0-9_-]+$/.test(String(v))?String(v):'';
async function load(){products=await(await fetch('/api/products')).json();render(products)}
function card(p){const out=!p.available;return `<div class="card"><img src="${esc(p.image)}" alt=""><h4>${esc(p.name)}</h4>
<p>${esc(p.size)}</p>${out?'<p class="out">نفد المخزون</p>':`<button onclick="add('${safeSku(p.sku)}')">أضيفي للسلة</button>`}</div>`}
function render(list){document.getElementById('grid').innerHTML=list.map(card).join('')}
function add(sku){cart[sku]=(cart[sku]||0)+1;showCart()}
function showCart(){let n=0,html='';for(const sku in cart){const p=products.find(x=>x.sku==sku);n+=cart[sku];html+=`${esc(p.name)} (${esc(p.size)}) × ${esc(cart[sku])}<br>`}
const price=n==1?130:n==2?230:n>=3?330+100*(n-3):0;
document.getElementById('cart').innerHTML=html||'السلة فاضية';
document.getElementById('total').textContent=n?`الإجمالي ${price} ريال - توصيل مجاني - الدفع عند الاستلام`:''}
async function searchQ(){const q=document.getElementById('q').value.trim();
const r=await(await fetch('/api/search?q='+encodeURIComponent(q))).json();render(r)}
function imgSearch(e){const f=e.target.files[0];if(!f)return;const img=new Image();
img.onload=async()=>{const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');
x.drawImage(img,0,0,40,40);const d=x.getImageData(0,0,40,40).data;let r=0,g=0,b=0,n=0;
for(let i=0;i<d.length;i+=16){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
const res=await(await fetch('/api/image-search',{method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({r:r/n,g:g/n,b:b/n})})).json();
document.getElementById('searchres').innerHTML=`<h4>كل اللون المتاح</h4><div class="grid">${res.same_color.map(card).join('')}</div>
<h4>نفس الموديل بألوان تانية</h4><div class="grid">${res.same_model.map(card).join('')}</div>`};
img.src=URL.createObjectURL(f)}
async function extractAddr(){const t=document.getElementById('national').value;
const r=await(await fetch('/api/address/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:t})})).json();
document.getElementById('addr').innerHTML=r.ok?`✅ ${esc(r.data.short_code)} - مبنى ${esc(r.data.building)} - شارع ${esc(r.data.street)} - حي ${esc(r.data.district)} - ${esc(r.data.city)} - ${esc(r.data.postal)}`:`<span class="out">${esc(r.error)}</span>`;
if(r.ok){document.getElementById('city').value=r.data.city}}
async function order(){const items=Object.entries(cart).map(([sku,qty])=>({sku,qty}));
const body={store:STORE,customer:customer.value,phone:phone.value,national:national.value,city:city.value,address:address.value,items};
const r=await(await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
document.getElementById('result').innerHTML=r.ok?`✅ تم إنشاء الطلب رقم ${esc(r.order_id)} - الإجمالي ${esc(r.total)} ريال<br>
<a class="wa" target="_blank" rel="noopener" href="${esc(r.whatsapp_alert)}">إرسال تنبيه الطلب بالواتساب</a>`:`<span class="out">${esc(r.error)}</span>`;
if(r.ok){cart={};showCart();load()}}
async function chat(){const q=chatin.value;const r=await(await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q})})).json();
const p1=document.createElement('p');p1.textContent='أنتِ: '+q;chatlog.appendChild(p1);
const p2=document.createElement('p');p2.textContent=r.answer;chatlog.appendChild(p2);speak(r.answer)}
function speak(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';speechSynthesis.speak(u)}catch(e){}}
function voice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){alert('المتصفح لا يدعم التعرف الصوتي، اكتبي سؤالك');return}
const rec=new SR();rec.lang='ar-SA';rec.onresult=e=>{chatin.value=e.results[0][0].transcript;chat()};rec.start()}
load();
</script></body></html>"""

ADMIN_HTML = """<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>الإدارة</title>
<style>body{font-family:system-ui;margin:16px}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px}
button{padding:7px 12px;border-radius:7px}input{padding:7px}.label{display:inline-block;border:1px dashed #333;padding:8px;margin:4px;text-align:center}
@media print{button,form{display:none}}</style>
<h1>لوحة الإدارة - مليكة / الشيخة (مخزون مشترك)</h1><div id="app"></div>
<script>
async function api(u,m,b){const r=await fetch(u,{method:m||'GET',headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined});return r.json()}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeSku=v=>/^[A-Za-z0-9_-]+$/.test(String(v))?String(v):'';
async function main(){const s=await api('/api/admin/summary');
if(!s.ok){app.innerHTML=`<form onsubmit="login(event)"><input type=password id=pw placeholder="كلمة سر الإدارة">
${s.setup?'<input type=password id=setup_token placeholder="رمز الإعداد الأول (إن وُجد)">':''}
<button>${s.setup?'تعيين كلمة السر أول مرة':'دخول'}</button></form><p id=e></p>`;return}
const orders=await api('/api/admin/orders'),prods=await api('/api/admin/products');
app.innerHTML=`<p>طلبات: ${esc(s.orders)} | مبيعات: ${esc(s.sales)} ريال | قطع مباعة: ${esc(s.pieces)} | نفد: ${esc(s.out_of_stock)} SKU</p>
<h2>الطلبات</h2><table><tr><th>#</th><th>متجر</th><th>عميلة</th><th>جوال</th><th>إجمالي</th><th>حالة</th><th>تعميد بوليصة</th><th>إجراء</th></tr>
${orders.map(o=>`<tr><td>${esc(o.id)}</td><td>${esc(o.store)}</td><td>${esc(o.customer)}</td><td>${esc(o.phone)}</td><td>${esc(o.total)}</td><td>${esc(o.status)}</td>
<td>${o.waybill_approved?'✅ معمدة':'❌'}</td><td>
<button onclick="act(${Number(o.id)||0},'approve_waybill')">تعميد إصدار البوليصة</button>
<button onclick="act(${Number(o.id)||0},'shipped')">شحن</button><button onclick="act(${Number(o.id)||0},'delivered')">تم التوصيل</button>
<button onclick="act(${Number(o.id)||0},'cancelled')">إلغاء</button></td></tr>`).join('')}</table>
<h2>المخزون والباركود (بدون سعر)</h2><button onclick="print()">طباعة الباركود</button><br>
${prods.map(p=>`<span class="label">${bars(p.sku)}<br>${esc(p.sku)}<br>${esc(p.name)} ${esc(p.size)}<br>
مخزون <input size=3 id="st-${safeSku(p.sku)}" value="${esc(p.stock)}"><button onclick="stock('${safeSku(p.sku)}')">حفظ</button></span>`).join('')}
<h2>إعدادات الربط</h2><form onsubmit="settings(event)">
<p>Pingo API Key <input id=pingo_key type=password placeholder="اتركيه فارغًا لعدم التغيير"></p>
<p>Pingo Webhook Secret <input id=pingo_secret type=password></p>
<p>SPL API Key (العنوان الوطني) <input id=spl_key type=password></p>
<button>حفظ الإعدادات</button></form><p>حالة Pingo: ${s.pingo_configured?'مُعدّ (لا إرسال فعلي حتى تفعيل الربط)':'غير مُعدّ'} |
SPL: ${s.spl_configured?'مفتاح محفوظ':'غير مُعدّ - التحقق الحالي صيغة واتساق فقط'}</p>`}
function bars(sku){let h='';for(const ch of sku){const n=+ch;h+=`<span style="display:inline-block;background:#000;width:${n%3+1}px;height:36px;margin-right:${n%2+1}px"></span>`}return h}
async function login(e){e.preventDefault();const st=document.getElementById('setup_token');const r=await api('/api/admin/login','POST',{password:pw.value,setup_token:st?st.value:''});
if(r.ok)main();else document.getElementById('e').textContent=r.error||'تعذر الدخول'}
async function act(id,status){const r=await api('/api/admin/orders/'+id+'/status','POST',{status});alert(r.ok?'تم':r.error);main()}
async function stock(sku){await api('/api/admin/stock','POST',{sku,stock:+document.getElementById('st-'+sku).value});main()}
async function settings(e){e.preventDefault();await api('/api/admin/settings','POST',
{pingo_api_key:pingo_key.value,pingo_webhook_secret:pingo_secret.value,spl_api_key:spl_key.value});main()}
main();
</script>"""

class H(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send_body(self,body,ctype="text/html; charset=utf-8",code=200,extra=None):
        b=body.encode() if isinstance(body,str) else body
        self.send_response(code); self.send_header("Content-Type",ctype)
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("X-Frame-Options","DENY")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Content-Security-Policy","default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.send_header("Content-Length",str(len(b)))
        for k,v in (extra or {}).items(): self.send_header(k,v)
        self.end_headers(); self.wfile.write(b)
    def js(self,obj,code=200,extra=None): self.send_body(json.dumps(obj,ensure_ascii=False),"application/json",code,extra)
    def body_json(self):
        try: n=int(self.headers.get("Content-Length",0))
        except ValueError: raise ValueError("bad content length")
        if n<0 or n>MAX_BODY: raise OverflowError("body too large")
        self.raw_body=self.rfile.read(n) if n else b"{}"
        data=json.loads(self.raw_body or b"{}")
        if not isinstance(data,dict): raise ValueError("json object required")
        return data
    def client_ip(self):
        # Trust X-Forwarded-For ONLY when TRUST_PROXY=1 (set in Compose, where the
        # app port is not published and only Caddy can reach it). Direct clients
        # cannot spoof rate-limit identity otherwise.
        if os.environ.get("TRUST_PROXY")=="1":
            xff=self.headers.get("X-Forwarded-For","").split(",")[0].strip()
            if xff: return xff[:64]
        return self.client_address[0] if self.client_address else "unknown"
    def do_GET(self):
        u=urllib.parse.urlparse(self.path); path=u.path; db=DB()
        try:
            if path in ("/","/malika","/sheikha"):
                key="sheikha" if path=="/sheikha" else "malika"; s=STORES[key]
                html=(STORE_HTML.replace("__NAME__",s["name"]).replace("__COLOR__",s["color"])
                      .replace("__LOGO__",s["logo"]).replace("__WA__",s["wa"])
                      .replace("__PHONE__",s["phone"]).replace("__STORE__",key))
                return self.send_body(html)
            if path=="/admin": return self.send_body(ADMIN_HTML)
            if path.startswith("/static/"):
                fp=os.path.normpath(os.path.join(BASE,path.lstrip("/")))
                if not fp.startswith(BASE) or not os.path.isfile(fp): return self.js({"ok":False},404)
                ctype="image/webp" if fp.endswith(".webp") else "image/jpeg"
                return self.send_body(open(fp,"rb").read(),ctype)
            if path=="/api/products":
                return self.js(db.all(f"SELECT {PUBLIC_COLS} FROM products ORDER BY model,sku"))
            if path=="/api/search":
                q=urllib.parse.parse_qs(u.query).get("q",[""])[0].strip()
                rows=db.all(f"SELECT {PUBLIC_COLS} FROM products WHERE sku=? OR CAST(model AS TEXT)=? OR name LIKE ? OR color_ar LIKE ? ORDER BY model,sku",
                            (q,q,f"%{q}%",f"%{q}%"))
                return self.js(rows)
            if path=="/api/admin/summary":
                if not admin_ok(self):
                    return self.js({"ok":False,"setup":check_password(db,"") is None})
                o=db.one("SELECT COUNT(*) c, COALESCE(SUM(total),0) s FROM orders WHERE status!='cancelled'")
                p=db.one("SELECT COALESCE(SUM(qty),0) q FROM order_items JOIN orders ON orders.id=order_items.order_id WHERE orders.status!='cancelled'")
                out=db.one("SELECT COUNT(*) c FROM products WHERE stock<=0")
                return self.js({"ok":True,"orders":o["c"],"sales":o["s"],"pieces":p["q"],"out_of_stock":out["c"],
                                "pingo_configured":bool(setting(db,"pingo_api_key")),
                                "spl_configured":bool(setting(db,"spl_api_key"))})
            if path in ("/api/admin/orders","/api/admin/products"):
                if not admin_ok(self): return self.js({"ok":False,"error":"غير مصرح"},401)
                if path.endswith("orders"): return self.js(db.all("SELECT * FROM orders ORDER BY id DESC"))
                return self.js(db.all("SELECT * FROM products ORDER BY model,sku"))
            if path=="/health": return self.js({"ok":True})
            return self.js({"ok":False,"error":"not found"},404)
        finally: db.conn.close()
    def do_POST(self):
        path=urllib.parse.urlparse(self.path).path; db=DB()
        try:
            data=self.body_json()
            if path=="/api/address/extract":
                parsed,err=parse_national(data.get("text",""))
                return self.js({"ok":not err,"data":parsed,"error":err})
            if path=="/api/image-search":
                r,g,b=(max(0,min(255,float(data[k]))) for k in ("r","g","b"))
                prods=db.all("SELECT * FROM products ORDER BY model,sku")
                # one row per model for display
                by_model={}
                for p in prods: by_model.setdefault(p["model"],p)
                models=list(by_model.values())
                for p in models: p["_d"]=((p["r"]-r)**2+(p["g"]-g)**2+(p["b"]-b)**2)**.5
                models.sort(key=lambda p:p["_d"]); best=models[0]
                same_color=[p for p in models if p["_d"]<90] or [best]
                same_model=[p for p in models if p["family"]==best["family"] and p["model"] not in [x["model"] for x in same_color]]
                clean=lambda lst:[{"sku":p["sku"],"model":p["model"],"family":p["family"],"name":p["name"],
                    "color_ar":p["color_ar"],"size":p["size"],"available":1 if p["stock"]>0 else 0,
                    "image":p["image"]} for p in lst]
                return self.js({"ok":True,"same_color":clean(same_color),"same_model":clean(same_model)})
            if path=="/api/chat":
                if not rate_ok(("chat",self.client_ip()),60,60):
                    return self.js({"ok":False,"error":"طلبات كثيرة، حاولي لاحقًا"},429)
                q=str(data.get("q",""))[:500]
                if any(w in q for w in ["سعر","كم","بكم"]): a="عباية 130 ريال، قطعتين 230، و3 قطع 330، والتوصيل مجاني."
                elif any(w in q for w in ["توصيل","يوصل","مدة"]): a="التوصيل مجاني خلال 3 إلى 5 أيام، والدفع عند الاستلام."
                elif any(w in q for w in ["مقاس","مقاسات","وزن"]): a="عباية الريشة الشيفون Free Size من 55 إلى 85 كجم، والموديلات المطرزة من Large إلى 3X Large."
                else: a="أهلًا بيكي، اسأليني عن الأسعار أو المقاسات أو التوصيل، أو تواصلي واتساب مع المتجر."
                return self.js({"ok":True,"answer":a})
            if path=="/api/orders":
                return self.create_order(db,data)
            if path=="/webhooks/pingo":
                if not rate_ok(("webhook",self.client_ip()),60,60):
                    return self.js({"ok":False,"error":"طلبات كثيرة، حاولي لاحقًا"},429)
                secret=os.environ.get("PINGO_WEBHOOK_SECRET","") or setting(db,"pingo_webhook_secret")
                if not secret:
                    return self.js({"ok":False,"error":"الويبهوك غير مُعدّ"},503)
                sig=(self.headers.get("X-Pingo-Signature") or self.headers.get("X-Signature") or "").strip()
                if sig.lower().startswith("sha256="): sig=sig[7:]
                expected=hmac.new(secret.encode(),getattr(self,"raw_body",b""),hashlib.sha256).hexdigest()
                if not sig or not hmac.compare_digest(sig.lower(),expected):
                    return self.js({"ok":False,"error":"توقيع غير صحيح"},401)
                db.q("INSERT INTO webhook_log(source,payload,created) VALUES(?,?,?)",
                     ("pingo",json.dumps(data,ensure_ascii=False)[:10000],now())); db.commit()
                return self.js({"ok":True,"received":True})
            if path=="/api/admin/login":
                if not rate_ok(("login",self.client_ip()),10,15*60):
                    return self.js({"ok":False,"error":"محاولات كثيرة، حاولي لاحقًا"},429)
                pw=data.get("password","")
                if not isinstance(pw,str) or len(pw)<8: return self.js({"ok":False,"error":"كلمة السر 8 أحرف على الأقل"})
                chk=check_password(db,pw)
                if chk is None:  # first-run setup: never open to the first visitor in production
                    setup_env=os.environ.get("ADMIN_SETUP_TOKEN","")
                    if PRODUCTION or setup_env:
                        given=str(data.get("setup_token",""))
                        if not setup_env or not hmac.compare_digest(given,setup_env):
                            return self.js({"ok":False,"error":"رمز الإعداد الأول مطلوب"},401)
                    set_setting(db,"admin_password_hash",hash_password(pw)); chk=True
                if not chk: return self.js({"ok":False,"error":"كلمة السر غلط"},401)
                token=_session_token()
                return self.js({"ok":True},extra={"Set-Cookie":
                    f"admin={token}; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age={SESSION_TTL}"})
            if path.startswith("/api/admin/"):
                if not admin_ok(self): return self.js({"ok":False,"error":"غير مصرح"},401)
                if path=="/api/admin/stock":
                    db.q("UPDATE products SET stock=? WHERE sku=?",(min(100000,max(0,int(data["stock"]))),str(data["sku"]))); db.commit()
                    return self.js({"ok":True})
                if path=="/api/admin/settings":
                    for k in ("pingo_api_key","pingo_webhook_secret","spl_api_key"):
                        if data.get(k): set_setting(db,k,data[k])
                    return self.js({"ok":True})
                m=re.match(r"/api/admin/orders/(\d+)/status",path)
                if m:
                    oid=int(m.group(1)); status=data.get("status")
                    o=db.one("SELECT * FROM orders WHERE id=?",(oid,))
                    if not o: return self.js({"ok":False,"error":"طلب غير موجود"},404)
                    if status=="approve_waybill":
                        db.q("UPDATE orders SET waybill_approved=1,status='waybill_approved' WHERE id=?",(oid,))
                    elif status in ("shipped","delivered"):
                        if not o["waybill_approved"]:
                            return self.js({"ok":False,"error":"لا يمكن الشحن قبل تعميد إصدار البوليصة"},409)
                        db.q("UPDATE orders SET status=? WHERE id=?",(status,oid))
                    elif status=="cancelled" and o["status"]!="cancelled":
                        for it in db.all("SELECT * FROM order_items WHERE order_id=?",(oid,)):
                            db.q("UPDATE products SET stock=stock+? WHERE sku=?",(it["qty"],it["sku"]))
                        db.q("UPDATE orders SET status='cancelled' WHERE id=?",(oid,))
                    elif status in ("new","confirmed"):
                        db.q("UPDATE orders SET status=? WHERE id=?",(status,oid))
                    else: return self.js({"ok":False,"error":"حالة غير معروفة"})
                    db.commit(); return self.js({"ok":True})
            return self.js({"ok":False,"error":"not found"},404)
        except OverflowError:
            db.rollback(); return self.js({"ok":False,"error":"الطلب كبير جدًا"},413)
        except (ValueError,json.JSONDecodeError):
            db.rollback(); return self.js({"ok":False,"error":"بيانات غير صحيحة"},400)
        except Exception as e:
            db.rollback(); print(f"server error: {type(e).__name__}: {e}",file=sys.stderr)
            return self.js({"ok":False,"error":"حدث خطأ، حاولي مرة أخرى"},500)
        finally: db.conn.close()
    def create_order(self,db,data):
        if not rate_ok(("order-ip",self.client_ip()),30,3600):
            return self.js({"ok":False,"error":"طلبات كثيرة، حاولي لاحقًا"},429)
        store=data.get("store")
        if store not in STORES: return self.js({"ok":False,"error":"متجر غير معروف"})
        customer=str(data.get("customer") or "").strip()[:120]
        phone=re.sub(r"\D","",str(data.get("phone") or "").translate(str.maketrans("٠١٢٣٤٥٦٧٨٩","0123456789")))
        if phone.startswith("966"): phone="0"+phone[3:]
        if not customer: return self.js({"ok":False,"error":"الاسم مطلوب"})
        if not re.fullmatch(r"05\d{8}",phone): return self.js({"ok":False,"error":"رقم الجوال غلط"})
        if not rate_ok(("order-phone",phone),10,3600):
            return self.js({"ok":False,"error":"طلبات كثيرة من هذا الرقم، حاولي لاحقًا"},429)
        items=data.get("items") or []
        if not isinstance(items,list) or not items or len(items)>50:
            return self.js({"ok":False,"error":"السلة فاضية أو كبيرة جدًا"})
        # Aggregate duplicate SKUs before any stock check/decrement.
        agg={}
        for it in items:
            if not isinstance(it,dict): return self.js({"ok":False,"error":"بيانات السلة غلط"})
            sku=str(it.get("sku","")).strip(); qty=it.get("qty",0)
            if not sku or isinstance(qty,bool) or not isinstance(qty,int) or qty<=0 or qty>20:
                return self.js({"ok":False,"error":"كمية غلط"})
            agg[sku]=agg.get(sku,0)+qty
            if agg[sku]>20: return self.js({"ok":False,"error":"كمية غلط"})
        total_qty=sum(agg.values())
        if total_qty>50: return self.js({"ok":False,"error":"كمية غلط"})
        national_text=str(data.get("national") or "").strip()[:1000]
        city=str(data.get("city") or "").strip()[:120]
        address=str(data.get("address") or "").strip()[:500]; national_json=""
        if national_text:
            parsed,err=parse_national(national_text)
            if err: return self.js({"ok":False,"error":err})
            city=parsed["city"]; address=f"{parsed['short_code']} شارع {parsed['street']} حي {parsed['district']}"
            national_json=json.dumps(parsed,ensure_ascii=False)
        elif not city or not address:
            return self.js({"ok":False,"error":"اكتبي العنوان الوطني كاملًا أو المدينة والعنوان"})
        total=price_for(total_qty)
        # One transaction: conditional atomic decrement per SKU, then order via RETURNING.
        # SQLite: BEGIN IMMEDIATE serializes writers. PostgreSQL: the conditional
        # UPDATE row-locks each product row, so concurrent orders cannot oversell.
        try:
            if not db.pg: db.q("BEGIN IMMEDIATE")
            for sku,qty in agg.items():
                prod=db.one("SELECT name,size FROM products WHERE sku=?",(sku,))
                if not prod:
                    db.rollback(); return self.js({"ok":False,"error":"منتج غير موجود"})
                cur=db.q("UPDATE products SET stock=stock-? WHERE sku=? AND stock>=?",(qty,sku,qty))
                if cur.rowcount!=1:
                    db.rollback()
                    return self.js({"ok":False,"error":f"نفد المخزون: {prod['name']} {prod['size']}"},409)
            row=db.one("INSERT INTO orders(store,customer,phone,city,address,national,total,status,created) "
                       "VALUES(?,?,?,?,?,?,?,'new',?) RETURNING id",
                       (store,customer,phone,city,address,national_json,total,now()))
            oid=row["id"]
            for sku,qty in agg.items():
                db.q("INSERT INTO order_items(order_id,sku,qty) VALUES(?,?,?)",(oid,sku,qty))
            db.commit()
        except Exception:
            db.rollback(); raise
        s=STORES[store]
        msg=urllib.parse.quote(f"تنبيه طلب جديد رقم {oid} من {s['name']}: {customer} {phone} - {city} - الإجمالي {total} ريال - الدفع عند الاستلام")
        return self.js({"ok":True,"order_id":oid,"total":total,
                        "whatsapp_alert":f"https://wa.me/{s['wa']}?text={msg}"})

if __name__=="__main__":
    db=DB(); init_db(db); db.conn.close()
    port=int(os.environ.get("PORT","8000"))
    print(f"listening on {port}")
    ThreadingHTTPServer(("0.0.0.0",port),H).serve_forever()
