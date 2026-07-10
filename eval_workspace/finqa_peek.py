import os
os.environ.setdefault("HF_HOME", os.path.abspath(".hf_cache"))
from datasets import load_dataset
for repo in ["ibm-research/finqa","dreamerdeo/finqa"]:
    try:
        ds=load_dataset(repo)
        print("LOADED", repo, {k:len(v) for k,v in ds.items()})
        split = "test" if "test" in ds else list(ds.keys())[0]
        ex=ds[split][0]
        print("KEYS:", list(ex.keys()))
        for k,v in ex.items():
            s=str(v)
            print(f"  {k}: {s[:180]}")
        break
    except Exception as e:
        print("fail",repo,repr(e)[:160])
