import csv, io, json, hashlib, re
def parse_artefacts(text):
    text=text.strip()
    if text.startswith("[") or text.startswith("{"):
        data=json.loads(text); rows=data if isinstance(data,list) else data.get("artefacts",[])
    elif text.startswith("<"):
        rows=[]
        for attrs,body in re.findall(r"<artefact([^>]*)>(.*?)</artefact>",text,re.S):
            row=dict(re.findall(r'(\w+)="([^"]*)"',attrs)); row["summary"]=body.strip(); rows.append(row)
    else:
        rows=list(csv.DictReader(io.StringIO(text)))
    out=[]
    for r in rows:
        out.append({"timestamp":r.get("timestamp") or r.get("time") or "","type":(r.get("type") or "artefact").lower(),"actor":r.get("actor") or r.get("sender") or "","target":r.get("target") or r.get("recipient") or "","summary":r.get("summary") or r.get("body") or r.get("message") or "","location":r.get("location") or "","source":r.get("source") or "upload"})
    return sorted(out,key=lambda x:x["timestamp"])
def sha256(text): return hashlib.sha256(text.encode()).hexdigest()
def build_graph(events):
    nodes={}; edges=[]
    for e in events:
        for name,kind in [(e["actor"],"person"),(e["target"],"person"),(e["location"],"place")]:
            if name: nodes.setdefault(name,{"id":name,"type":kind,"degree":0}); nodes[name]["degree"]+=1
        if e["actor"] and e["target"]: edges.append({"from":e["actor"],"to":e["target"],"label":e["type"],"at":e["timestamp"]})
    return {"nodes":sorted(nodes.values(),key=lambda x:-x["degree"]),"edges":edges}
def answer(docs,question):
    terms=[w for w in re.split(r"\W+",question.lower()) if len(w)>2]
    hits=[]
    for name,text in docs:
        for i,line in enumerate(text.splitlines(),1):
            score=sum(t in line.lower() for t in terms)
            if score and line.strip(): hits.append({"score":score,"doc":name,"line":i,"text":line.strip()})
    hits=sorted(hits,key=lambda x:-x["score"])[:8]
    return {"answer":" ".join(h["text"] for h in hits) or "No matching lines found.","citations":hits}
