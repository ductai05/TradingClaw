import os
import sys
import time
import joblib
import shutil
import hashlib
import json
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException, Security, Depends, UploadFile, File
from fastapi.security.api_key import APIKeyHeader
from pydantic import BaseModel
from typing import List, Dict, Union, Optional, Any

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Add the cloned Kronos repository to system path dynamically
KRONOS_REPO_PATH = os.path.join(BASE_DIR, "Kronos")
if KRONOS_REPO_PATH not in sys.path:
    sys.path.append(KRONOS_REPO_PATH)

app = FastAPI(title="TradingClaw ML Service")

API_KEY = os.getenv("TRADINGCLAW_ML_API_KEY", "TradingClawSecret2026")
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def get_api_key(header_value: str = Depends(api_key_header)):
    if not header_value or header_value != API_KEY:
        raise HTTPException(status_code=403, detail="Could not validate API Key credentials")
    return header_value

MODELS_DIR = os.path.join(BASE_DIR, "models")
os.makedirs(MODELS_DIR, exist_ok=True)
ISOLATION_FOREST_PATH = os.path.join(MODELS_DIR, "isolation_forest.joblib")

# ----------------- SIMPLE MEMORY CACHE -----------------
class SimpleMemoryCache:
    def __init__(self, ttl_seconds: int = 300):
        self.cache = {}
        self.ttl = ttl_seconds
        
    def get(self, key: str):
        if key in self.cache:
            val, timestamp = self.cache[key]
            if time.time() - timestamp < self.ttl:
                return val
            else:
                del self.cache[key]
        return None
        
    def set(self, key: str, value: Any):
        self.cache[key] = (value, time.time())
        
    def clear(self):
        self.cache.clear()

sentiment_cache = SimpleMemoryCache(ttl_seconds=3600)
kronos_cache = SimpleMemoryCache(ttl_seconds=60)

# Global variables for models
kronos_predictor = None
current_kronos_model = None
finbert_session = None
finbert_tokenizer = None
current_finbert_type = None # "quantized" or "standard"
isolation_forest_model = None

def load_kronos_predictor(model_size: str):
    global kronos_predictor, current_kronos_model
    try:
        from model import Kronos, KronosTokenizer, KronosPredictor
    except ImportError as e:
        print(f"Error: Could not import Kronos module: {str(e)}")
        return False
        
    model_id = f"NeoQuasar/Kronos-{model_size}"
    tokenizer_id = "NeoQuasar/Kronos-Tokenizer-2k" if model_size == "mini" else "NeoQuasar/Kronos-Tokenizer-base"
    max_context = 2048 if model_size == "mini" else 512
    
    print(f"Loading Kronos model: {model_id}...")
    try:
        tokenizer = KronosTokenizer.from_pretrained(tokenizer_id)
        model = Kronos.from_pretrained(model_id).to("cpu")
        model.eval()
        
        kronos_predictor = KronosPredictor(model, tokenizer, max_context=max_context)
        current_kronos_model = model_size
        print(f"Loaded {model_id} successfully.")
        return True
    except Exception as e:
        print(f"Error loading {model_id}: {str(e)}")
        return False

def load_finbert_model(model_type: str):
    global finbert_session, finbert_tokenizer, current_finbert_type
    filename = "onnx/model_quantized.onnx" if model_type == "quantized" else "onnx/model.onnx"
    print(f"Loading FinBERT model: {model_type} ({filename})...")
    try:
        import onnxruntime as ort
        from transformers import AutoTokenizer
        from huggingface_hub import hf_hub_download
        
        model_path = hf_hub_download(repo_id="Xenova/finbert", filename=filename)
        finbert_tokenizer = AutoTokenizer.from_pretrained("Xenova/finbert")
        
        sess_options = ort.SessionOptions()
        sess_options.intra_op_num_threads = 2
        sess_options.inter_op_num_threads = 1
        finbert_session = ort.InferenceSession(model_path, sess_options)
        current_finbert_type = model_type
        print(f"FinBERT {model_type} loaded successfully.")
        return True
    except Exception as e:
        print(f"Error loading FinBERT {model_type}: {str(e)}")
        return False

def init_isolation_forest():
    global isolation_forest_model
    print("Loading Isolation Forest model...")
    if os.path.exists(ISOLATION_FOREST_PATH):
        try:
            isolation_forest_model = joblib.load(ISOLATION_FOREST_PATH)
            print("Isolation Forest loaded successfully.")
        except Exception as e:
            print(f"Error loading Isolation Forest: {str(e)}")
    else:
        print("No Isolation Forest model found at path.")

@app.on_event("startup")
async def startup_event():
    load_finbert_model("quantized")
    init_isolation_forest()
    
    if not os.path.exists(KRONOS_REPO_PATH):
        print(f"Kronos repository not found. Cloning...")
        import subprocess
        subprocess.run(["git", "clone", "https://github.com/shiyu-coder/Kronos.git", KRONOS_REPO_PATH])
        
    success = load_kronos_predictor("base")
    if not success:
        print("Failed to load Kronos-Base. Falling back to Kronos-Small...")
        success = load_kronos_predictor("small")
        if not success:
            print("Failed to load Kronos-Small. Falling back to Kronos-Mini...")
            load_kronos_predictor("mini")

class KronosRequest(BaseModel):
    candles: List[Union[float, Dict[str, Any]]]
    prediction_length: int = 12
    temperature: float = 0.6
    top_p: float = 0.9
    sample_count: int = 10

class SentimentRequest(BaseModel):
    text: str

class AnomalyRequest(BaseModel):
    features: List[float]

# Combined config switch request
class SwitchModelRequest(BaseModel):
    kronos: Optional[str] = None   # "base", "small", "mini"
    finbert: Optional[str] = None  # "quantized", "standard"

@app.post("/predict/kronos")
async def predict_kronos(request: KronosRequest, api_key: str = Security(get_api_key)):
    global kronos_predictor
    if kronos_predictor is None:
        raise HTTPException(status_code=503, detail="Kronos model is not loaded")
        
    key_data = {
        "candles": request.candles,
        "prediction_length": request.prediction_length,
        "temperature": request.temperature,
        "top_p": request.top_p,
        "sample_count": request.sample_count,
        "model_size": current_kronos_model
    }
    cache_key = hashlib.md5(json.dumps(key_data, sort_keys=True).encode("utf-8")).hexdigest()
    cached_val = kronos_cache.get(cache_key)
    if cached_val:
        return cached_val
        
    try:
        records = []
        for i, c in enumerate(request.candles):
            if isinstance(c, dict):
                open_val = float(c.get("open", c.get("o", c.get("close", c.get("c", 1.0)))))
                high_val = float(c.get("high", c.get("h", c.get("close", c.get("c", 1.0)))))
                low_val = float(c.get("low", c.get("l", c.get("close", c.get("c", 1.0)))))
                close_val = float(c.get("close", c.get("c", 1.0)))
                volume_val = float(c.get("volume", c.get("v", 1.0)))
                ts_str = c.get("timestamp", c.get("t", None))
                if ts_str:
                    try:
                        ts = pd.to_datetime(ts_str)
                    except:
                        ts = datetime.utcnow() - timedelta(minutes=len(request.candles) - i)
                else:
                    ts = datetime.utcnow() - timedelta(minutes=len(request.candles) - i)
            else:
                close_val = float(c)
                open_val = close_val
                high_val = close_val
                low_val = close_val
                volume_val = 1.0
                ts = datetime.utcnow() - timedelta(minutes=len(request.candles) - i)
                
            records.append({
                "open": open_val,
                "high": high_val,
                "low": low_val,
                "close": close_val,
                "volume": volume_val,
                "timestamp": ts
            })
            
        df = pd.DataFrame(records)
        df = df.sort_values(by="timestamp").reset_index(drop=True)
        
        x_timestamp = df["timestamp"]
        last_ts = x_timestamp.iloc[-1]
        
        if len(x_timestamp) > 1:
            freq = x_timestamp.diff().median()
        else:
            freq = timedelta(minutes=1)
            
        y_timestamp = pd.Series([last_ts + (j + 1) * freq for j in range(request.prediction_length)])
        
        pred_df = kronos_predictor.predict(
            df=df,
            x_timestamp=x_timestamp,
            y_timestamp=y_timestamp,
            pred_len=request.prediction_length,
            T=request.temperature,
            top_p=request.top_p,
            sample_count=request.sample_count
        )
        
        pred_records = pred_df.to_dict(orient="records")
        for idx, r in enumerate(pred_records):
            r["timestamp"] = y_timestamp.iloc[idx].isoformat()
                
        result = {
            "model_size": current_kronos_model,
            "predictions": pred_records,
            "prediction_length": request.prediction_length
        }
        
        kronos_cache.set(cache_key, result)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Kronos inference failed: {str(e)}")

@app.post("/sentiment/finbert")
async def predict_sentiment(request: SentimentRequest, api_key: str = Security(get_api_key)):
    global finbert_session, finbert_tokenizer
    if finbert_session is None or finbert_tokenizer is None:
        raise HTTPException(status_code=503, detail="FinBERT model is not loaded")
        
    cache_key = f"{current_finbert_type}:{request.text}"
    cached_val = sentiment_cache.get(cache_key)
    if cached_val:
        return cached_val
        
    try:
        inputs = finbert_tokenizer(request.text, return_tensors="np", padding=True, truncation=True, max_length=512)
        onnx_inputs = {
            "input_ids": inputs["input_ids"].astype(np.int64),
            "attention_mask": inputs["attention_mask"].astype(np.int64)
        }
        if "token_type_ids" in inputs:
            onnx_inputs["token_type_ids"] = inputs["token_type_ids"].astype(np.int64)
            
        outputs = finbert_session.run(None, onnx_inputs)
        logits = outputs[0][0]
        
        exp_logits = np.exp(logits - np.max(logits))
        probs = (exp_logits / exp_logits.sum()).tolist()
        
        result = {
            "text": request.text,
            "probabilities": {
                "positive": probs[0],
                "negative": probs[1],
                "neutral": probs[2]
            },
            "sentiment": ["positive", "negative", "neutral"][np.argmax(probs)]
        }
        
        sentiment_cache.set(cache_key, result)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"FinBERT inference failed: {str(e)}")

@app.post("/anomaly/isolation-forest")
async def predict_anomaly(request: AnomalyRequest, api_key: str = Security(get_api_key)):
    global isolation_forest_model
    if isolation_forest_model is None:
        raise HTTPException(status_code=503, detail="Isolation Forest model is not loaded")
    try:
        features_np = np.array(request.features).reshape(1, -1)
        prediction = isolation_forest_model.predict(features_np)[0]
        is_anomaly = 1 if prediction == -1 else 0
        score = float(isolation_forest_model.decision_function(features_np)[0])

        # Severity from the decision_function margin (more negative = more anomalous).
        # Non-breaking: the gateway already tolerates an absent severity.
        if score < -0.15:
            severity = "high"
        elif score < -0.05:
            severity = "medium"
        else:
            severity = "low"

        return {
            "is_anomaly": is_anomaly,
            "score": score,
            "severity": severity,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Isolation Forest inference failed: {str(e)}")

# Combined model config endpoint
@app.post("/config/switch-model")
async def switch_model(request: SwitchModelRequest, api_key: str = Security(get_api_key)):
    results = {}
    
    if request.kronos is not None:
        model_size = request.kronos.lower().strip()
        if model_size not in ["base", "small", "mini"]:
            raise HTTPException(status_code=400, detail="Invalid kronos size. Choose: base, small, mini")
        success = load_kronos_predictor(model_size)
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to switch to Kronos-{model_size}")
        results["kronos"] = current_kronos_model
        
    if request.finbert is not None:
        model_type = request.finbert.lower().strip()
        if model_type not in ["quantized", "standard"]:
            raise HTTPException(status_code=400, detail="Invalid finbert type. Choose: quantized, standard")
        success = load_finbert_model(model_type)
        if not success:
            raise HTTPException(status_code=500, detail=f"Failed to switch to FinBERT-{model_type}")
        results["finbert"] = current_finbert_type
        sentiment_cache.clear()
        
    if not results:
        raise HTTPException(status_code=400, detail="Provide at least 'kronos' or 'finbert' in request body")
        
    return {
        "status": "success",
        "updated_models": results
    }

@app.post("/models/upload-isolation-forest")
async def upload_isolation_forest(file: UploadFile = File(...), api_key: str = Security(get_api_key)):
    global isolation_forest_model
    if not file.filename.endswith((".joblib", ".pkl")):
        raise HTTPException(status_code=400, detail="File must be a .joblib or .pkl file")
    try:
        temp_file_path = ISOLATION_FOREST_PATH + ".tmp"
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        loaded_model = joblib.load(temp_file_path)
        if not hasattr(loaded_model, "predict"):
            os.remove(temp_file_path)
            raise HTTPException(status_code=400, detail="Uploaded file is not a valid scikit-learn model")
            
        if os.path.exists(ISOLATION_FOREST_PATH):
            os.remove(ISOLATION_FOREST_PATH)
        os.rename(temp_file_path, ISOLATION_FOREST_PATH)
        
        isolation_forest_model = loaded_model
        return {"status": "success", "message": "Isolation Forest model updated successfully"}
    except Exception as e:
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        raise HTTPException(status_code=500, detail=f"Failed to update model: {str(e)}")

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "models": {
            "finbert": current_finbert_type if finbert_session is not None else "failed",
            "kronos": current_kronos_model if kronos_predictor is not None else "failed",
            "isolation_forest": "loaded" if isolation_forest_model is not None else "missing"
        }
    }
