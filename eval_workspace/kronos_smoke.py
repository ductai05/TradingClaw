import os, sys, time
os.environ.setdefault("HF_HOME", os.path.abspath(".hf_cache"))
sys.path.insert(0, os.path.abspath("eval_workspace/Kronos"))
import pandas as pd, numpy as np, requests
from model import Kronos, KronosTokenizer, KronosPredictor

def fetch(symbol="BTCUSDT", interval="15m", limit=1000):
    for base in ["https://data-api.binance.vision","https://api.binance.com","https://api1.binance.com"]:
        try:
            r=requests.get(base+"/api/v3/klines",
                params=dict(symbol=symbol,interval=interval,limit=limit), timeout=20)
            r.raise_for_status(); d=r.json()
            print("fetched",len(d),"from",base)
            return d
        except Exception as e:
            print("fail",base,repr(e)[:100])
    raise SystemExit("no data")

d=fetch(limit=500)
cols=["ot","open","high","low","close","volume","ct","amount","n","tb","tq","ig"]
df=pd.DataFrame(d,columns=cols)
for c in ["open","high","low","close","volume","amount"]: df[c]=df[c].astype(float)
df["timestamps"]=pd.to_datetime(df["ot"],unit="ms")
df=df[["timestamps","open","high","low","close","volume","amount"]]
print(df.tail(3).to_string())

print("loading tokenizer/model...")
t0=time.time()
tok=KronosTokenizer.from_pretrained("NeoQuasar/Kronos-Tokenizer-base")
model=Kronos.from_pretrained("NeoQuasar/Kronos-base")
print("loaded in",round(time.time()-t0,1),"s")
predictor=KronosPredictor(model, tok, max_context=512, device="cpu")

lookback=256; pred_len=6
x_df=df.iloc[:lookback][["open","high","low","close","volume","amount"]].reset_index(drop=True)
x_ts=df.iloc[:lookback]["timestamps"].reset_index(drop=True)
y_ts=df.iloc[lookback:lookback+pred_len]["timestamps"].reset_index(drop=True)
t0=time.time()
pred=predictor.predict(df=x_df, x_timestamp=x_ts, y_timestamp=y_ts, pred_len=pred_len,
    T=1.0, top_p=0.9, sample_count=1, verbose=False)
print("predict took",round(time.time()-t0,2),"s")
print(pred.head())
print("SMOKE OK")
