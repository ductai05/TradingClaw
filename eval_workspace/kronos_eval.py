import os, sys, time, json
os.environ.setdefault("HF_HOME", os.path.abspath(".hf_cache"))
sys.path.insert(0, os.path.abspath("eval_workspace/Kronos"))
import numpy as np, pandas as pd, requests
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from model import Kronos, KronosTokenizer, KronosPredictor

OUT = os.path.abspath("docs/evaluation/kronos"); os.makedirs(OUT, exist_ok=True)
SEED = 42; np.random.seed(SEED)
import torch; torch.manual_seed(SEED)

def fetch(symbol, interval="15m", limit=1000):
    for base in ["https://data-api.binance.vision","https://api.binance.com","https://api1.binance.com"]:
        try:
            r=requests.get(base+"/api/v3/klines",
                params=dict(symbol=symbol,interval=interval,limit=limit), timeout=20)
            r.raise_for_status(); return r.json()
        except Exception as e:
            print("fetch fail",base,repr(e)[:80])
    raise SystemExit("no data "+symbol)

def load_df(symbol, interval="15m", limit=1000):
    cols=["ot","open","high","low","close","volume","ct","amount","n","tb","tq","ig"]
    df=pd.DataFrame(fetch(symbol,interval,limit),columns=cols)
    for c in ["open","high","low","close","volume","amount"]: df[c]=df[c].astype(float)
    df["timestamps"]=pd.to_datetime(df["ot"],unit="ms")
    return df[["timestamps","open","high","low","close","volume","amount"]].reset_index(drop=True)

print("loading Kronos-base...")
tok=KronosTokenizer.from_pretrained("NeoQuasar/Kronos-Tokenizer-base")
model=Kronos.from_pretrained("NeoQuasar/Kronos-base")
predictor=KronosPredictor(model, tok, max_context=512, device="cpu")

LOOKBACK=256; PRED_LEN=8; INTERVAL="1h"; SAMPLE_COUNT=3
SYMBOLS=["BTCUSDT","ETHUSDT","SOLUSDT"]
WINDOWS_PER_SYMBOL=30

def dir_seq(anchor, series):
    # directions of consecutive closes, series prefixed by anchor
    prev=anchor; out=[]
    for v in series:
        out.append(np.sign(v-prev)); prev=v
    return np.array(out)

all_true=[]; all_pred_k=[]; all_pred_mom=[]; all_pred_up=[]
hz_true=[]; hz_k=[]; hz_mom=[]; hz_up=[]   # horizon-level direction (last close vs anchor)
latencies=[]; example_saved=False
for sym in SYMBOLS:
    df=load_df(sym, INTERVAL, 1000)
    n=len(df)
    starts=np.linspace(LOOKBACK, n-PRED_LEN-1, WINDOWS_PER_SYMBOL, dtype=int)
    for s in starts:
        ctx=df.iloc[s-LOOKBACK:s]
        x_df=ctx[["open","high","low","close","volume","amount"]].reset_index(drop=True)
        x_ts=ctx["timestamps"].reset_index(drop=True)
        fut=df.iloc[s:s+PRED_LEN]
        y_ts=fut["timestamps"].reset_index(drop=True)
        anchor=float(ctx["close"].iloc[-1])
        last_ret=anchor-float(ctx["close"].iloc[-2])
        t0=time.perf_counter()
        pred=predictor.predict(df=x_df, x_timestamp=x_ts, y_timestamp=y_ts,
            pred_len=PRED_LEN, T=1.0, top_p=0.9, sample_count=SAMPLE_COUNT, verbose=False)
        latencies.append(((time.perf_counter()-t0)*1000)/SAMPLE_COUNT)  # per-sample fwd pass
        pc=pred["close"].to_numpy(float); ac=fut["close"].to_numpy(float)
        td=dir_seq(anchor, ac); kd=dir_seq(anchor, pc)
        md=np.full(PRED_LEN, np.sign(last_ret))   # momentum: repeat last-return sign
        ud=np.full(PRED_LEN, 1.0)                 # always-up
        all_true.append(td); all_pred_k.append(kd); all_pred_mom.append(md); all_pred_up.append(ud)
        hz_true.append(np.sign(ac[-1]-anchor)); hz_k.append(np.sign(pc[-1]-anchor))
        hz_mom.append(np.sign(last_ret)); hz_up.append(1.0)
        if not example_saved and sym=="BTCUSDT":
            hist=ctx["close"].to_numpy(float)[-40:]
            xh=np.arange(-len(hist)+1,1); xf=np.arange(1,PRED_LEN+1)
            plt.figure(figsize=(8,4.3))
            plt.plot(xh,hist,color="#555",label="History (close)")
            plt.plot(np.r_[0,xf],np.r_[anchor,ac],"o-",color="#1f77b4",label="Actual future")
            plt.plot(np.r_[0,xf],np.r_[anchor,pc],"s--",color="#d62728",label="Kronos forecast")
            plt.axvline(0,ls=":",color="gray"); plt.title(f"Kronos-base {sym} {INTERVAL}: {PRED_LEN}-step close forecast")
            plt.xlabel("steps from forecast origin"); plt.ylabel("close price"); plt.legend()
            plt.tight_layout(); plt.savefig(os.path.join(OUT,"kronos_forecast_example.png"),dpi=140); plt.close()
            example_saved=True
    print("done",sym)

T=np.concatenate(all_true); K=np.concatenate(all_pred_k)
M=np.concatenate(all_pred_mom); U=np.concatenate(all_pred_up)
hzT=np.array(hz_true); hzK=np.array(hz_k); hzM=np.array(hz_mom); hzU=np.array(hz_up)
def mda(true,pred):
    m=true!=0  # ignore flat actual moves
    return float((np.sign(pred[m])==np.sign(true[m])).mean())
# Primary metric = horizon direction (up/down after PRED_LEN candles) — matches BUY/SELL use
res={
 "Kronos-base": mda(hzT,hzK),
 "Momentum (last-return)": mda(hzT,hzM),
 "Always-up drift": mda(hzT,hzU),
 "Random (theoretical)": 0.5,
}
res_perstep={
 "Kronos-base": mda(T,K),
 "Momentum (last-return)": mda(T,M),
 "Always-up drift": mda(T,U),
 "Random (theoretical)": 0.5,
}
med_lat=float(np.median(latencies))
tab=pd.DataFrame({"MDA_horizon":res,"MDA_perstep":res_perstep}).round(4)
tab["Latency_ms_cpu"]=np.nan; tab.loc["Kronos-base","Latency_ms_cpu"]=round(med_lat,1)
print(tab.to_string())
tab.to_csv(os.path.join(OUT,"results_table.csv"))
json.dump({"n_windows":len(all_true),"n_steps":int(len(T)),"symbols":SYMBOLS,
    "lookback":LOOKBACK,"pred_len":PRED_LEN,"interval":INTERVAL,"sample_count":SAMPLE_COUNT,
    "median_latency_ms_per_sample_cpu":med_lat,"mda_horizon":res,"mda_perstep":res_perstep},
    open(os.path.join(OUT,"summary.json"),"w"), indent=2)

# MDA bar
plt.figure(figsize=(8,4.3))
names=list(res.keys()); vals=[res[n] for n in names]
colors=["#1f77b4" if n=="Kronos-base" else "#b0b0b0" for n in names]
plt.bar(range(len(names)),vals,color=colors)
plt.axhline(0.60,ls="--",color="crimson",label="Target MDA = 0.60")
plt.axhline(0.50,ls=":",color="gray",label="Random = 0.50")
plt.xticks(range(len(names)),names,rotation=15,ha="right"); plt.ylim(0,1)
plt.ylabel("Mean Directional Accuracy"); plt.title(f"Kronos MDA (horizon dir., BTC/ETH/SOL {INTERVAL}, {len(hzT)} windows)")
for i,v in enumerate(vals): plt.text(i,v+0.01,f"{v:.3f}",ha="center",fontsize=9)
plt.legend(); plt.tight_layout(); plt.savefig(os.path.join(OUT,"mda_bar.png"),dpi=140); plt.close()
print("DONE kronos ->",OUT)
