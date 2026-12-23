import json,sys,base64,urllib.request,time,os
D=os.environ.get("OUT",".")
def gen(name,prompt,size="1024x1024",quality="medium",model="gpt-image-2.6-flare",bg=None):
    b={"model":model,"prompt":prompt,"size":size,"quality":quality,"n":1}
    if bg:b["background"]=bg
    r=urllib.request.Request("https://api.openai.com/v1/images/generations",json.dumps(b).encode(),{"Content-Type":"application/json","Authorization":"Bearer sk-dummy"})
    t=time.time()
    try: d=json.load(urllib.request.urlopen(r,timeout=170))
    except urllib.error.HTTPError as e: print(name,"ERR",e.code,e.read()[:400].decode());return
    open(f"{D}/{name}.png","wb").write(base64.b64decode(d["data"][0]["b64_json"]))
    print(name,model,quality,round(time.time()-t),"s",json.dumps(d.get("usage")),flush=True)
