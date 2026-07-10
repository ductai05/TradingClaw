import requests, json
import os
KEY=os.environ.get("GROQ_API_KEY","")  # export before running
URL="https://api.groq.com/openai/v1/chat/completions"
H={"Authorization":f"Bearer {KEY}","Content-Type":"application/json"}
# list models
r=requests.get("https://api.groq.com/openai/v1/models",headers=H,timeout=30)
if r.status_code==200:
    ids=[m["id"] for m in r.json().get("data",[])]
    print("MODELS:", [m for m in ids if any(t in m.lower() for t in ["llama","gemma","qwen","mixtral"])])
else:
    print("models err",r.status_code,r.text[:200])
# test a llama-3-8b + a judge model
for model in ["llama-3.1-8b-instant","llama3-8b-8192","llama-3.3-70b-versatile"]:
    try:
        r=requests.post(URL,headers=H,json={"model":model,
            "messages":[{"role":"user","content":"Reply with the single word OK."}],"max_tokens":8},timeout=40)
        c=r.json()["choices"][0]["message"]["content"] if r.status_code==200 else r.text[:150]
        print(model, r.status_code, repr(c))
    except Exception as e:
        print(model,"ERR",repr(e)[:120])
