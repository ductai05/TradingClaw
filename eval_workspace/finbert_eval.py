import os, time, json, sys
os.environ.setdefault("HF_HOME", os.path.abspath(".hf_cache"))
os.environ.setdefault("TRANSFORMERS_OFFLINE","0")
import numpy as np, pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import (f1_score, precision_recall_fscore_support,
    accuracy_score, confusion_matrix, classification_report)
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

OUT = os.path.abspath("docs/evaluation/finbert")
os.makedirs(OUT, exist_ok=True)
SEED = 42

# ---------- Load Financial PhraseBank ----------
def load_phrasebank():
    from datasets import load_dataset
    for cfg in ["sentences_50agree"]:
        for kwargs in [dict(name=cfg, trust_remote_code=True),
                       dict(name=cfg)]:
            try:
                ds = load_dataset("takala/financial_phrasebank", **kwargs)
                print("Loaded takala/financial_phrasebank", cfg, kwargs)
                return ds["train"]
            except Exception as e:
                print("fail", kwargs, repr(e)[:160])
    # fallback mirror (parquet, no script)
    from datasets import load_dataset
    ds = load_dataset("descartes100/enhanced-financial-phrasebank")
    print("Loaded mirror descartes100/enhanced-financial-phrasebank")
    return ds["train"]

train_ds = load_phrasebank()
df = train_ds.to_pandas()
print("cols", df.columns.tolist(), "n", len(df))
# normalize columns
text_col = "sentence" if "sentence" in df.columns else ("text" if "text" in df.columns else df.columns[0])
label_col = "label" if "label" in df.columns else df.columns[-1]
df = df.rename(columns={text_col:"text", label_col:"label"})[["text","label"]].dropna()
# label mapping: PhraseBank -> 0 neg,1 neutral,2 pos (datasets encodes: 0 negative,1 neutral,2 positive)
print(df["label"].value_counts().to_dict())
LABELS = ["negative","neutral","positive"]
df.to_csv(os.path.join(OUT,"phrasebank_used.csv"), index=False)

X_train, X_test, y_train, y_test = train_test_split(
    df["text"].tolist(), df["label"].to_numpy(int),
    test_size=0.2, random_state=SEED, stratify=df["label"])
print("test size", len(X_test))

results = {}

# ---------- Baseline 1: Majority class ----------
from collections import Counter
maj = Counter(y_train).most_common(1)[0][0]
pred_maj = np.full(len(y_test), maj)
results["Majority class"] = pred_maj

# ---------- Baseline 2: TF-IDF + LogisticRegression ----------
vec = TfidfVectorizer(ngram_range=(1,2), min_df=2, max_features=20000)
Xtr = vec.fit_transform(X_train); Xte = vec.transform(X_test)
lr = LogisticRegression(max_iter=2000, C=5.0)
lr.fit(Xtr, y_train)
results["TF-IDF + LogReg"] = lr.predict(Xte)

# ---------- Baseline 3: VADER (general-purpose lexicon) ----------
try:
    from nltk.sentiment import SentimentIntensityAnalyzer
    import nltk
    try: sia = SentimentIntensityAnalyzer()
    except LookupError:
        nltk.download("vader_lexicon"); sia = SentimentIntensityAnalyzer()
    def vader_pred(txts):
        out=[]
        for t in txts:
            c = sia.polarity_scores(t)["compound"]
            out.append(2 if c>=0.05 else (0 if c<=-0.05 else 1))
        return np.array(out)
    results["VADER (general)"] = vader_pred(X_test)
except Exception as e:
    print("VADER skipped", repr(e)[:120])

# ---------- FinBERT (ProsusAI/finbert) zero-shot ----------
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
name="ProsusAI/finbert"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForSequenceClassification.from_pretrained(name)
model.eval()
# ProsusAI/finbert id2label: 0 positive,1 negative,2 neutral  -> map to our 0neg,1neu,2pos
id2label = model.config.id2label
print("FinBERT id2label", id2label)
map_to_ours = {}
for i,lab in id2label.items():
    l=lab.lower()
    map_to_ours[i] = 2 if "pos" in l else (0 if "neg" in l else 1)

def finbert_predict(txts, bs=32):
    preds=[]
    with torch.no_grad():
        for i in range(0,len(txts),bs):
            batch=txts[i:i+bs]
            enc=tok(batch, return_tensors="pt", truncation=True, padding=True, max_length=256)
            logits=model(**enc).logits
            p=logits.argmax(-1).tolist()
            preds.extend(map_to_ours[x] for x in p)
    return np.array(preds)

# latency: per-sentence, batch size 1, median of a sample
def finbert_latency(txts, n=100):
    sample=txts[:n]; times=[]
    with torch.no_grad():
        for t in sample:
            t0=time.perf_counter()
            enc=tok([t],return_tensors="pt",truncation=True,padding=True,max_length=256)
            model(**enc)
            times.append((time.perf_counter()-t0)*1000)
    return float(np.median(times))

t0=time.perf_counter()
results["FinBERT (ProsusAI)"] = finbert_predict(X_test)
print("FinBERT infer sec", round(time.perf_counter()-t0,1))
fb_latency = finbert_latency(X_test)
print("FinBERT median latency ms", round(fb_latency,2))

# ---------- Metrics table ----------
rows=[]
for name_, pred in results.items():
    p,r,f,_ = precision_recall_fscore_support(y_test, pred, average="macro", zero_division=0)
    acc=accuracy_score(y_test, pred)
    rows.append(dict(Model=name_, Accuracy=round(acc,3),
        MacroPrecision=round(p,3), MacroRecall=round(r,3), MacroF1=round(f,3)))
tab=pd.DataFrame(rows).set_index("Model")
tab["Latency_ms"] = np.nan
tab.loc["FinBERT (ProsusAI)","Latency_ms"]=round(fb_latency,3)
print(tab.to_string())
tab.to_csv(os.path.join(OUT,"results_table.csv"))

# per-class report for FinBERT
rep = classification_report(y_test, results["FinBERT (ProsusAI)"],
        target_names=LABELS, digits=3, zero_division=0)
open(os.path.join(OUT,"finbert_classification_report.txt"),"w").write(rep)
print(rep)

# ---------- Figures ----------
# 1) Macro-F1 bar
plt.figure(figsize=(8,4.2))
order=tab.sort_values("MacroF1").index
vals=tab.loc[order,"MacroF1"]
colors=["#4c78a8" if m=="FinBERT (ProsusAI)" else "#b0b0b0" for m in order]
ax=plt.gca(); ax.bar(range(len(order)), vals, color=colors)
ax.set_xticks(range(len(order))); ax.set_xticklabels(order, rotation=15, ha="right")
ax.axhline(0.80, ls="--", color="crimson", label="Target F1 = 0.80")
ax.set_ylim(0,1); ax.set_ylabel("Macro F1"); ax.set_title("Financial sentiment: Macro-F1 by model")
for i,v in enumerate(vals): ax.text(i, v+0.01, f"{v:.3f}", ha="center", fontsize=9)
ax.legend(); plt.tight_layout(); plt.savefig(os.path.join(OUT,"macro_f1_bar.png"), dpi=140); plt.close()

# 2) Confusion matrix FinBERT
cm=confusion_matrix(y_test, results["FinBERT (ProsusAI)"])
plt.figure(figsize=(5,4.2))
sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", xticklabels=LABELS, yticklabels=LABELS)
plt.xlabel("Predicted"); plt.ylabel("True"); plt.title("FinBERT confusion matrix (test split)")
plt.tight_layout(); plt.savefig(os.path.join(OUT,"confusion_matrix_finbert.png"), dpi=140); plt.close()

# 3) grouped per-class P/R/F1 for FinBERT
p,r,f,sup = precision_recall_fscore_support(y_test, results["FinBERT (ProsusAI)"], zero_division=0)
pc=pd.DataFrame({"Precision":p,"Recall":r,"F1":f}, index=LABELS)
ax=pc.plot(kind="bar", figsize=(7,4.2), rot=0, ylim=(0,1))
ax.set_title("FinBERT per-class Precision / Recall / F1"); ax.set_ylabel("Score")
plt.tight_layout(); plt.savefig(os.path.join(OUT,"finbert_per_class.png"), dpi=140); plt.close()

print("DONE finbert; outputs in", OUT)
