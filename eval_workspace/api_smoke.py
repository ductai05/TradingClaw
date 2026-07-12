import os, json, requests

def load_env(path=".env"):
    env={}
    for line in open(path,encoding="utf-8"):
        line=line.strip()
        if not line or line.startswith("#") or "=" not in line: continue
        k,v=line.split("=",1); env[k]=v.strip().strip('"').strip("'")
    return env
E=load_env()
OR=E.get("OPENROUTER_API_KEY"); GEM=E.get("GEMINI_API_KEY")
print("OR key len",len(OR or ""),"GEM len",len(GEM or ""))

# OpenRouter: try llama-3-8b-instruct
for model in ["meta-llama/llama-3-8b-instruct","meta-llama/llama-3.1-8b-instruct"]:
    try:
        r=requests.post("https://openrouter.ai/api/v1/chat/completions",
            headers={"Authorization":f"Bearer {OR}","Content-Type":"application/json"},
            json={"model":model,"messages":[{"role":"user","content":"Reply with the single word OK."}],"max_tokens":10},
            timeout=40)
        print(model, r.status_code, (r.json().get("choices",[{}])[0].get("message",{}).get("content","") if r.status_code==200 else r.text[:200]))
    except Exception as e:
        print(model,"ERR",repr(e)[:120])

# Gemini judge
for gm in ["gemini-2.0-flash","gemini-1.5-flash"]:
    try:
        r=requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{gm}:generateContent?key={GEM}",
            headers={"Content-Type":"application/json"},
            json={"contents":[{"parts":[{"text":"Reply with the single word OK."}]}]}, timeout=40)
        ok = r.json().get("candidates",[{}])[0].get("content",{}).get("parts",[{}])[0].get("text","") if r.status_code==200 else r.text[:160]
        print("GEMINI",gm, r.status_code, ok)
    except Exception as e:
        print("GEMINI",gm,"ERR",repr(e)[:120])
