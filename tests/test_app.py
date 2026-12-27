import os,sys,json,time,urllib.request,urllib.error,subprocess,signal,tempfile,hmac,hashlib,threading
BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT=18765; ROOT=f"http://127.0.0.1:{PORT}"
def req(path,method="GET",data=None,cookie=None,headers=None,raw=None):
    body=raw if raw is not None else (json.dumps(data).encode() if data is not None else None)
    r=urllib.request.Request(ROOT+path,method=method,data=body,
        headers={"Content-Type":"application/json",**( {"Cookie":cookie} if cookie else {}),**(headers or {})})
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, resp.read().decode(), resp.headers
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), e.headers
def main():
    tmp=tempfile.mkdtemp()
    env={**os.environ,"PORT":str(PORT),"SQLITE_PATH":os.path.join(tmp,"t.db"),
         "ADMIN_PASSWORD":"test-password-123","SESSION_SECRET":"test-secret"}
    p=subprocess.Popen([sys.executable,os.path.join(BASE,"app.py")],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    try:
        for _ in range(50):
            try:
                if req("/health")[0]==200: break
            except Exception: time.sleep(.1)
        # both stores open with own identity/WhatsApp
        _,m,_=req("/malika"); assert "مليكة ستور" in m and "0576879932" in m
        _,s,_=req("/sheikha"); assert "الشيخة فاشون" in s and "0579165703" in s
        print("PASS both stores identity/whatsapp")
        _,body,_=req("/api/products"); prods=json.loads(body)
        models={x["model"] for x in prods}; assert models==set(range(101,108))|set(range(201,206)), models
        assert all("stock" not in x and x["available"] in (0,1) for x in prods), prods
        print("PASS 12 models, stock quantity hidden from customers")
        # wrong national address rejected
        _,body,_=req("/api/address/extract","POST",{"text":"عنوان غلط"})
        assert json.loads(body)["ok"] is False
        good="RRRD1234، رقم المبنى 1234، شارع الملك فهد، حي النزهة، مدينة الرياض، الرمز البريدي 12345، الرقم الإضافي 6789"
        _,body,_=req("/api/address/extract","POST",{"text":good}); d=json.loads(body)
        assert d["ok"] and d["data"]["city"]=="الرياض" and d["data"]["building"]=="1234", d
        print("PASS national address extract + reject wrong")
        # full order on Malika (feather 107 x1 =130), shared stock drops for Sheikha too
        code,body,_=req("/api/orders","POST",{"store":"malika","customer":"اختبار","phone":"0500000000",
            "national":good,"items":[{"sku":"107","qty":1}]})
        o=json.loads(body); assert code==200 and o["ok"] and o["total"]==130 and "wa.me/966576879932" in o["whatsapp_alert"], o
        print("PASS full order (shared decrement verified via admin below)")
        # exhaust 107 then sold-out blocks order
        for _ in range(2):
            req("/api/orders","POST",{"store":"sheikha","customer":"اختبار","phone":"0500000001",
                "city":"الدمام","address":"حي الشاطئ","items":[{"sku":"107","qty":1}]})
        code,body,_=req("/api/orders","POST",{"store":"sheikha","customer":"اختبار","phone":"0500000001",
            "city":"الدمام","address":"حي الشاطئ","items":[{"sku":"107","qty":1}]})
        assert code==409 and "نفد المخزون" in body, body
        print("PASS sold out blocks order")
        # pricing 3 pieces
        _,body,_=req("/api/orders","POST",{"store":"sheikha","customer":"اختبار","phone":"0500000002",
            "city":"جدة","address":"حي الروضة","items":[{"sku":"101","qty":3}]})
        assert json.loads(body)["total"]==330
        print("PASS pricing 130/330")
        # admin login + waybill gate
        code,body,h=req("/api/admin/login","POST",{"password":"test-password-123"})
        assert json.loads(body)["ok"]
        sc=h["Set-Cookie"]; assert "HttpOnly" in sc and "Secure" in sc and "SameSite=Lax" in sc and "Max-Age=" in sc, sc
        cookie=sc.split(";")[0]
        _,body,_=req("/api/admin/products",cookie=cookie)
        stock={x["sku"]:x["stock"] for x in json.loads(body)}
        assert stock["107"]==0 and stock["101"]==0, stock  # shared stock fully decremented, never negative
        print("PASS admin cookie flags + shared stock decrement, no negative stock")
        code,body,_=req(f"/api/admin/orders/{o['order_id']}/status","POST",{"status":"shipped"},cookie)
        assert code==409 and "تعميد" in body, body
        code,body,_=req(f"/api/admin/orders/{o['order_id']}/status","POST",{"status":"approve_waybill"},cookie)
        assert json.loads(body)["ok"]
        code,body,_=req(f"/api/admin/orders/{o['order_id']}/status","POST",{"status":"shipped"},cookie)
        assert json.loads(body)["ok"]
        print("PASS admin login + waybill approval gate")
        # duplicate SKU in one order must aggregate: 102 has 3, asking 2+2 must fail whole order
        code,body,_=req("/api/orders","POST",{"store":"malika","customer":"اختبار","phone":"0500000003",
            "city":"الرياض","address":"حي","items":[{"sku":"102","qty":2},{"sku":"102","qty":2}]})
        assert code==409, (code,body)
        _,body,_=req("/api/admin/products",cookie=cookie)
        assert {x["sku"]:x["stock"] for x in json.loads(body)}["102"]==3  # nothing decremented
        print("PASS duplicate SKU aggregated, oversell rejected atomically")
        # concurrent orders for the last piece: exactly one wins
        req("/api/admin/stock","POST",{"sku":"103","stock":1},cookie)
        results=[]
        def buy(i):
            c,_,_=req("/api/orders","POST",{"store":"sheikha","customer":"سباق","phone":f"050000001{i}",
                "city":"الرياض","address":"حي","items":[{"sku":"103","qty":1}]})
            results.append(c)
        threads=[threading.Thread(target=buy,args=(i,)) for i in range(5)]
        [t.start() for t in threads]; [t.join() for t in threads]
        assert results.count(200)==1 and results.count(409)==4, results
        print("PASS concurrent last-piece race: exactly one order")
        # stored XSS payload in customer name: admin/store JS must escape (esc/textContent), CSP present
        payload='<img src=x onerror=alert(1)>'
        code,body,_=req("/api/orders","POST",{"store":"malika","customer":payload,"phone":"0500000004",
            "city":"الرياض","address":"حي","items":[{"sku":"104","qty":1}]})
        assert code==200, body
        _,admin_html,h=req("/admin")
        assert "esc(o.customer)" in admin_html and "${o.customer}" not in admin_html
        assert "Content-Security-Policy" in h or h.get("Content-Security-Policy")
        _,store_html,_=req("/malika")
        assert "esc(p.name)" in store_html and "textContent='أنتِ: '+q" in store_html
        print("PASS stored-XSS escaping in admin/store + CSP header")
        # webhook: unconfigured/unsigned rejected; correctly signed accepted
        raw=json.dumps({"event":"test"}).encode()
        code,body,_=req("/webhooks/pingo","POST",raw=raw)
        assert code in (401,503), (code,body)
        req("/api/admin/settings","POST",{"pingo_webhook_secret":"whsec-test-123"},cookie)
        code,body,_=req("/webhooks/pingo","POST",raw=raw)
        assert code==401, (code,body)
        sig=hmac.new(b"whsec-test-123",raw,hashlib.sha256).hexdigest()
        code,body,_=req("/webhooks/pingo","POST",raw=raw,headers={"X-Pingo-Signature":"sha256="+sig})
        assert code==200 and json.loads(body)["ok"], (code,body)
        print("PASS webhook signature required and verified")
        # oversized / malformed body: generic error, no internals
        code,body,_=req("/api/orders","POST",raw=b"x"*70000)
        assert code==413 and "Traceback" not in body, (code,body[:200])
        code,body,_=req("/api/orders","POST",raw=b"{not json")
        assert code==400 and "Traceback" not in body, (code,body[:200])
        print("PASS body limits + generic errors")
        # image search + barcode search + chat
        _,body,_=req("/api/image-search","POST",{"r":245,"g":245,"b":240}); r=json.loads(body)
        assert any(x["model"]==106 for x in r["same_color"]) and r["same_model"], r
        assert all("stock" not in x for x in r["same_color"]+r["same_model"])
        _,body,_=req("/api/search?q=2011"); sr=json.loads(body)
        assert sr[0]["sku"]=="2011" and "stock" not in sr[0] and "available" in sr[0]
        _,body,_=req("/api/chat","POST",{"q":"كم السعر"}); assert "130" in json.loads(body)["answer"]
        print("PASS image search sections + SKU search + chat")
        print("ALL TESTS PASSED")
    finally:
        p.send_signal(signal.SIGTERM)
if __name__=="__main__": main()
