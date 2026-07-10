import os, sys, time, json, re, random
os.environ.setdefault("HF_HOME", os.path.abspath(".hf_cache"))
import numpy as np, pandas as pd, requests
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from datasets import load_dataset

OUT=os.path.abspath("docs/evaluation/llama"); os.makedirs(OUT,exist_ok=True)
import os
KEY=os.environ.get("GROQ_API_KEY","")  # export before running
URL="https://api.groq.com/openai/v1/chat/completions"
H={"Authorization":f"Bearer {KEY}","Content-Type":"application/json"}
SEED=42; random.seed(SEED)
N=25
TARGET="llama-3.1-8b-instant"        # maintained Llama-3-8B-Instruct family (target model)
BASELINE="meta-llama/llama-4-scout-17b-16e-instruct"
JUDGE="llama-3.3-70b-versatile"      # LLM-as-a-Judge (substitutes Gemini; larger, stronger)

def chat(model, prompt, temperature=0.2, max_tokens=600, retries=6):
    for i in range(retries):
        try:
            r=requests.post(URL,headers=H,json={"model":model,
                "messages":[{"role":"user","content":prompt}],
                "temperature":temperature,"max_tokens":max_tokens},timeout=90)
            if r.status_code==200:
                return r.json()["choices"][0]["message"]["content"]
            if r.status_code==429:
                wait=float(r.headers.get("retry-after", 8)); time.sleep(min(wait+1,30)); continue
            print("HTTP",r.status_code,r.text[:120]); time.sleep(5)
        except Exception as e:
            print("err",repr(e)[:100]); time.sleep(5)
    return None

def fmt_table(tbl):
    return "\n".join(" | ".join(str(c) for c in row) for row in tbl)

def build_context(ex):
    pre=" ".join(ex["pre_text"])[:1800]
    post=" ".join(ex["post_text"])[:1000]
    return (f"PRE-TEXT:\n{pre}\n\nTABLE:\n{fmt_table(ex['table'])}\n\nPOST-TEXT:\n{post}")

GEN_PROMPT=("You are a financial analyst assistant. Using ONLY the financial report context "
    "below, answer the question. Show brief step-by-step reasoning grounded in the numbers, "
    "then give the final answer on a new line as: FINAL ANSWER: <value>.\n\n"
    "CONTEXT:\n{ctx}\n\nQUESTION: {q}\n")

JUDGE_PROMPT=("You are a strict evaluator of a financial-analysis assistant. Given the CONTEXT, "
    "QUESTION, the GOLD EVIDENCE and GOLD ANSWER, and the ASSISTANT ANSWER, rate two axes on a 1-5 "
    "integer scale.\n"
    "- Faithfulness: is every claim grounded in the context, with no fabricated numbers, and is the "
    "final answer consistent with the gold answer? (5=fully grounded & correct, 1=hallucinated/wrong)\n"
    "- Clarity: is the explanation easy for a non-expert trader to read and follow? (5=very clear, 1=confusing)\n"
    'Return ONLY JSON: {{"faithfulness": <1-5>, "clarity": <1-5>}}\n\n'
    "CONTEXT:\n{ctx}\n\nQUESTION: {q}\nGOLD EVIDENCE: {ev}\nGOLD ANSWER: {gold}\n\n"
    "ASSISTANT ANSWER:\n{ans}\n")

def parse_final(text):
    if not text: return None
    m=re.search(r"FINAL ANSWER:\s*([-+]?\$?\s*[\d,]*\.?\d+%?)", text, re.I)
    if not m:
        nums=re.findall(r"[-+]?[\d,]*\.?\d+", text)
        return nums[-1] if nums else None
    return m.group(1)

def to_num(s):
    if s is None: return None
    s=str(s).replace("$","").replace(",","").replace("%","").strip()
    try: return float(s)
    except: return None

def ans_correct(pred, gold):
    p=to_num(pred); g=to_num(gold)
    if p is None or g is None: return 0
    if abs(g)<1e-9: return int(abs(p)<1e-3)
    return int(abs(p-g)/max(abs(g),1e-6) < 0.02)  # within 2%

def parse_scores(text):
    if not text: return None
    m=re.search(r"\{.*\}", text, re.S)
    if not m: return None
    try:
        d=json.loads(m.group(0))
        return float(d["faithfulness"]), float(d["clarity"])
    except: return None

ds=load_dataset("dreamerdeo/finqa")["test"]
idx=random.sample(range(len(ds)), N)
samples=[ds[i] for i in idx]
print("evaluating",N,"FinQA items")

rows=[]; per_model={}
for model in [TARGET, BASELINE]:
    faith=[]; clar=[]; acc=[]; lat=[]; records=[]
    for j,ex in enumerate(samples):
        ctx=build_context(ex); q=ex["question"]
        t0=time.perf_counter()
        ans=chat(model, GEN_PROMPT.format(ctx=ctx,q=q))
        lat.append(time.perf_counter()-t0)
        if ans is None: continue
        pred=parse_final(ans); correct=ans_correct(pred, ex["answer"])
        jtext=chat(JUDGE, JUDGE_PROMPT.format(ctx=ctx[:4000],q=q,
            ev=" ".join(ex["gold_evidence"]),gold=ex["answer"],ans=ans[:2000]),
            temperature=0.0, max_tokens=60)
        sc=parse_scores(jtext)
        if sc: faith.append(sc[0]); clar.append(sc[1])
        acc.append(correct)
        records.append(dict(q=q,gold=ex["answer"],pred=pred,correct=correct,
            faith=sc[0] if sc else None, clar=sc[1] if sc else None))
        print(f"  [{model[:22]}] {j+1}/{N} acc={correct} faith={sc[0] if sc else '?'} clar={sc[1] if sc else '?'}")
        time.sleep(1.0)
    per_model[model]=dict(faith=faith,clar=clar,acc=acc)
    rows.append(dict(Model=model,
        Faithfulness=round(float(np.mean(faith)),3) if faith else None,
        Clarity=round(float(np.mean(clar)),3) if clar else None,
        AnswerAccuracy=round(float(np.mean(acc)),3) if acc else None,
        AvgLatency_s=round(float(np.mean(lat)),2), N=len(acc)))
    json.dump(records, open(os.path.join(OUT,f"records_{model.split('/')[-1]}.json"),"w"), indent=2)

tab=pd.DataFrame(rows).set_index("Model")
print(tab.to_string()); tab.to_csv(os.path.join(OUT,"results_table.csv"))
json.dump({"judge":JUDGE,"target":TARGET,"baseline":BASELINE,"n":N,
    "thresholds":{"faithfulness":3.5,"clarity":4.0}}, open(os.path.join(OUT,"summary.json"),"w"), indent=2)

# Fig 1: Faithfulness & Clarity grouped bar with thresholds
labels=[TARGET.split("/")[-1], BASELINE.split("/")[-1]]
fa=[np.mean(per_model[TARGET]["faith"]), np.mean(per_model[BASELINE]["faith"])]
cl=[np.mean(per_model[TARGET]["clar"]), np.mean(per_model[BASELINE]["clar"])]
x=np.arange(len(labels)); w=0.35
plt.figure(figsize=(8,4.4))
plt.bar(x-w/2, fa, w, label="Faithfulness", color="#4c78a8")
plt.bar(x+w/2, cl, w, label="Clarity", color="#54a24b")
plt.axhline(3.5, ls="--", color="#4c78a8", alpha=.7, label="Faithfulness target 3.5")
plt.axhline(4.0, ls="--", color="#54a24b", alpha=.7, label="Clarity target 4.0")
plt.xticks(x, labels, rotation=8); plt.ylim(0,5); plt.ylabel("LLM-judge score (1-5)")
plt.title("FinQA XAI quality — LLM-as-a-Judge (judge: Llama-3.3-70B)")
for i,v in enumerate(fa): plt.text(x[i]-w/2, v+0.06, f"{v:.2f}", ha="center", fontsize=9)
for i,v in enumerate(cl): plt.text(x[i]+w/2, v+0.06, f"{v:.2f}", ha="center", fontsize=9)
plt.legend(fontsize=8); plt.tight_layout(); plt.savefig(os.path.join(OUT,"faith_clarity_bar.png"),dpi=140); plt.close()

# Fig 2: score distribution for target
plt.figure(figsize=(7.5,4.2))
data=[per_model[TARGET]["faith"], per_model[TARGET]["clar"]]
bp=plt.boxplot(data, labels=["Faithfulness","Clarity"], patch_artist=True)
for patch,c in zip(bp["boxes"],["#4c78a8","#54a24b"]): patch.set_facecolor(c); patch.set_alpha(.6)
plt.axhline(3.5, ls="--", color="#4c78a8", alpha=.7); plt.axhline(4.0, ls="--", color="#54a24b", alpha=.7)
plt.ylim(0,5.3); plt.ylabel("score"); plt.title(f"{TARGET}: judge-score distribution over {N} FinQA items")
plt.tight_layout(); plt.savefig(os.path.join(OUT,"target_score_dist.png"),dpi=140); plt.close()

# Fig 3: answer accuracy
plt.figure(figsize=(6.5,4))
accs=[np.mean(per_model[TARGET]["acc"]), np.mean(per_model[BASELINE]["acc"])]
plt.bar(labels, accs, color=["#e45756","#b0b0b0"])
plt.ylim(0,1); plt.ylabel("Exact numeric accuracy (±2%)")
plt.title("FinQA final-answer accuracy")
for i,v in enumerate(accs): plt.text(i, v+0.02, f"{v:.2f}", ha="center")
plt.xticks(rotation=8); plt.tight_layout(); plt.savefig(os.path.join(OUT,"answer_accuracy.png"),dpi=140); plt.close()
print("DONE llama ->", OUT)
