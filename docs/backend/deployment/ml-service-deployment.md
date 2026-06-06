# TradingClaw Machine Learning Service — Operations & Integration Manual

This manual provides instructions for deploying, configuring, using, and maintaining the **TradingClaw Machine Learning Inference Service**. 

The ML service is a lightweight FastAPI-based microservice designed to run CPU-optimized time-series forecasting (**Kronos**), sentiment analysis (**FinBERT**), and real-time anomaly detection (**Isolation Forest**) on a dedicated VPS (e.g., 2 vCPU, 4GB RAM, with zRAM/swap).

---

## 1. Configuration & Security

The ML service is stateless and protected by a shared API Key. All communications should go through an HTTPS encrypted reverse proxy.

### 1.1 Environment Variables
On the ML server, the service is configured using the following environment variable:
*   `TRADINGCLAW_ML_API_KEY`: The secret token required to access the inference endpoints (Default in templates: `TradingClawSecret2026`).

### 1.2 Bruno API Testing Setup
To test the endpoints using Bruno, configure your environment variables in the Bruno UI or edit [bruno/TradingClaw API/environments/local.bru](../../../bruno/TradingClaw%20API/environments/local.bru):
1.  **`ml_base_url`**: The URL of your ML server.
    *   *Local Tunneling:* `http://localhost:8000` (Forwarded via SSH: `ssh -L 8000:127.0.0.1:8000 kronos@<VPS_IP>`).
    *   *Direct Access:* `http://<VPS_PUBLIC_IP>` (If port 80/443 is open).
2.  **`ml_api_key`**: Your secret API token (Save this in the Bruno UI Environment Configuration as a masked secret).

### 1.3 Request Headers
Every request to the ML service (except `/health`) must include the following header:
```http
X-API-Key: <your_secret_api_key>
```

---

## 2. Deployment Guides

### 2.1 Option A: VPS Deployment (Systemd + Virtualenv + Nginx)
This is the recommended deployment method for resource-constrained servers, as it minimizes RAM overhead by running on the host system without container virtualization layers.

#### Step 1: User & OS Packages
Create a dedicated user `kronos` with password `TradingClaw`, and install required dependencies:
```bash
# Create user
sudo useradd -m -s /bin/bash kronos
echo "kronos:TradingClaw" | sudo chpasswd
sudo usermod -aG sudo kronos
echo "kronos ALL=(ALL) NOPASSWD:ALL" | sudo tee /etc/sudoers.d/kronos

# Install OS packages
sudo apt-get update && sudo apt-get install -y nginx git python3-pip python3-venv python3-dev build-essential curl ufw
```

#### Step 2: Virtual Environment Setup
Set up the application workspace under the `kronos` user:
```bash
sudo su - kronos
mkdir -p ~/tradingclaw-ml/models
cd ~/tradingclaw-ml
git clone https://github.com/shiyu-coder/Kronos.git
python3 -m venv venv
source venv/bin/activate

# Install CPU-optimized PyTorch first (saves 2GB disk space compared to CUDA version)
pip install --upgrade pip
pip install torch --index-url https://download.pytorch.org/whl/cpu

# Install FastAPI and ML dependencies
pip install fastapi uvicorn numpy onnxruntime huggingface_hub joblib python-multipart scikit-learn transformers pandas einops safetensors
```

#### Step 3: Write Application Script (`main.py`)
Create the application file `/home/kronos/tradingclaw-ml/main.py`.

#### Step 4: Systemd Service Configuration
Write the system service file to `/etc/systemd/system/tradingclaw-ml.service`:
```ini
[Unit]
Description=TradingClaw ML Inference Service
After=network.target

[Service]
User=kronos
WorkingDirectory=/home/kronos/tradingclaw-ml
ExecStart=/home/kronos/tradingclaw-ml/venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --workers 1
Restart=always
RestartSec=5
Environment=TRADINGCLAW_ML_API_KEY=TradingClawSecret2026
CPUQuota=150%
MemoryMax=2.5G

[Install]
WantedBy=multi-user.target
```
Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable tradingclaw-ml
sudo systemctl start tradingclaw-ml
```

#### Step 5: Nginx Reverse Proxy Setup
Configure Nginx to proxy traffic to the FastAPI app. Edit `/etc/nginx/sites-available/tradingclaw-ml`:
```nginx
server {
    listen 80;
    server_name _;
    client_max_body_size 50M; # Essential for uploading Isolation Forest models

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Extended timeouts for deep autoregressive predictions
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
    }
}
```
Apply the configuration and restart Nginx:
```bash
sudo ln -sf /etc/nginx/sites-available/tradingclaw-ml /etc/nginx/sites-enabled/default
sudo systemctl restart nginx
```

#### Step 6: Firewall Rules
Restrict incoming traffic to ports 22, 80, and 443:
```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable
```

---

### 2.2 Option B: Static Docker Packaging (Template)
Use this option if you want to deploy the service inside an isolated Docker container. This template pre-downloads all model weights during the Docker build phase, allowing the container to launch instantly and run in offline/isolated environments.

The Dockerfile is stored in the repository at [src/Dockerfile.ml](../../../src/Dockerfile.ml) and the requirements are in [src/requirements-ml.txt](../../../src/requirements-ml.txt).

#### Build the Image:
```bash
cd src
docker build -f Dockerfile.ml -t tradingclaw-ml-service:latest .
```

#### Run the Container:
Run the container on the VPS, enforcing resource limits matching the VPS spec:
```bash
docker run -d \
  -p 8000:8000 \
  --name tradingclaw-ml \
  --cpus="2.0" \
  --memory="3.0g" \
  -e TRADINGCLAW_ML_API_KEY="YourSecureApiKeyHere" \
  -v /path/to/host/models:/app/models \
  --restart unless-stopped \
  tradingclaw-ml-service:latest
```
*(Note: Mapping the `/app/models` volume allows uploaded Isolation Forest `.joblib` files to persist on the host machine across container restarts).*

---

## 3. API Reference & Payload Examples

### 3.1 Health Check (`GET /health`)
Verifies service availability and lists which models are currently loaded in memory.
*   **Request URL:** `http://<base_url>/health`
*   **Headers:** None (Public endpoint)
*   **Response (200 OK):**
    ```json
    {
      "status": "healthy",
      "models": {
        "finbert": "quantized", // Options: quantized, standard, failed
        "kronos": "base",      // Options: base, small, mini, failed
        "isolation_forest": "loaded"
      }
    }
    ```

### 3.2 Price Prediction (`POST /predict/kronos`)
Accepts candle history and generates probabilistic time-series forecasts. Includes a caching layer with **TTL = 60 seconds** to cache identical request parameters.
*   **Request URL:** `http://<base_url>/predict/kronos`
*   **Headers:** `X-API-Key: <your_key>`
*   **Request Body (JSON - Detailed OHLCV):**
    ```json
    {
      "candles": [
        {"open": 26500.0, "high": 26620.0, "low": 26480.0, "close": 26580.0, "volume": 120.5, "timestamp": "2026-06-05T12:00:00Z"},
        {"open": 26580.0, "high": 26700.0, "low": 26550.0, "close": 26650.0, "volume": 140.2, "timestamp": "2026-06-05T12:01:00Z"}
      ],
      "prediction_length": 5,
      "temperature": 0.6,
      "top_p": 0.9,
      "sample_count": 10
    }
    ```
    *Alternative Input: You can pass a simple list of floats (close prices) like `{"candles": [26580.0, 26650.0]}`. The API will auto-generate dummy open/high/low/volume values and timestamps.*
*   **Response (200 OK):**
    ```json
    {
      "model_size": "base",
      "predictions": [
        {"timestamp": "2026-06-05T12:02:00Z", "open": 26655.0, "high": 26710.0, "low": 26620.0, "close": 26670.0, "volume": 130.0},
        {"timestamp": "2026-06-05T12:03:00Z", "open": 26670.0, "high": 26740.0, "low": 26630.0, "close": 26690.0, "volume": 125.0}
      ],
      "prediction_length": 5
    }
    ```

### 3.3 Sentiment Analysis (`POST /sentiment/finbert`)
Runs news sentiment scoring through the optimized ONNX FinBERT model. Includes a caching layer with **TTL = 3600 seconds (1 hour)** to cache identical text analysis.
*   **Request URL:** `http://<base_url>/sentiment/finbert`
*   **Headers:** `X-API-Key: <your_key>`
*   **Request Body (JSON):**
    ```json
    {
      "text": "Bitcoin registers strong gains after positive regulatory updates."
    }
    ```
*   **Response (200 OK):**
    ```json
    {
      "text": "Bitcoin registers strong gains...",
      "probabilities": {
        "positive": 0.954,
        "negative": 0.006,
        "neutral": 0.040
      },
      "sentiment": "positive"
    }
    ```

### 3.4 Anomaly Detection (`POST /anomaly/isolation-forest`)
Evaluates features in real-time to detect anomalous spikes or dumps.
*   **Request URL:** `http://<base_url>/anomaly/isolation-forest`
*   **Headers:** `X-API-Key: <your_key>`
*   **Request Body (JSON):**
    ```json
    {
      "features": [0.05, 1200000.0, 0.85]
    }
    ```
*   **Response (200 OK):**
    ```json
    {
      "is_anomaly": 1,
      "score": -0.125
    }
    ```

### 3.5 Switch Models (`POST /config/switch-model`)
Dynamically switches the active Kronos model (base, small, mini) or FinBERT model (quantized, standard) loaded in memory. You can switch either one or both models at the same time. If FinBERT is switched, the sentiment cache is automatically cleared.
*   **Request URL:** `http://<base_url>/config/switch-model`
*   **Headers:** `X-API-Key: <your_key>`
*   **Request Body (JSON):**
    ```json
    {
      "kronos": "small",      // Optional: base, small, mini
      "finbert": "standard"   // Optional: quantized, standard
    }
    ```
*   **Response (200 OK):**
    ```json
    {
      "status": "success",
      "updated_models": {
        "kronos": "small",
        "finbert": "standard"
      }
    }
    ```


### 3.7 Upload Isolation Forest (`POST /models/upload-isolation-forest`)
Uploads and reloads a new Scikit-learn Isolation Forest `.joblib` model.
*   **Request URL:** `http://<base_url>/models/upload-isolation-forest`
*   **Headers:** `X-API-Key: <your_key>`
*   **Request Body:** `multipart/form-data` containing the file field `file`.
*   **Response (200 OK):**
    ```json
    {
      "status": "success",
      "message": "Isolation Forest model updated and loaded successfully"
    }
    ```


---

## 4. Operation & Monitoring (SSH Reference)

### 4.1 Checking Logs
*   **Live Stream FastAPI Logs:**
    ```bash
    sudo journalctl -u tradingclaw-ml -f
    ```
*   **View Last 100 Logs:**
    ```bash
    sudo journalctl -u tradingclaw-ml -n 100
    ```
*   **Filter FastAPI Errors:**
    ```bash
    sudo journalctl -u tradingclaw-ml -p err -e
    ```
*   **Monitor Inbound HTTP Requests (Nginx):**
    ```bash
    sudo tail -f /var/log/nginx/access.log
    ```

### 4.2 System Resource Checks
To ensure the models are not exhausting physical memory:
*   **Check RAM and Available Memory:**
    ```bash
    free -h
    ```
    *Note: Watch the "available" column. It should ideally stay above 200MB to avoid swapping.*
*   **Monitor CPU and Active Processes:**
    ```bash
    top -c
    ```

---

## 5. Main Server Integration (Python Example)

The main TradingClaw server integrates with this ML service using asynchronous HTTP requests. The following client handles authentication, timeouts, and fallback logic:

```python
import httpx
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

class TradingClawMLClient:
    def __init__(self, base_url: str, api_key: str, timeout: float = 10.0):
        self.base_url = base_url.rstrip("/")
        self.headers = {
            "X-API-Key": api_key,
            "Content-Type": "application/json"
        }
        self.timeout = timeout

    async def predict_kronos(self, candles: List[Any], pred_len: int = 12) -> Optional[Dict[str, Any]]:
        """Sends candles data to Kronos and returns the predicted future candles."""
        payload = {"candles": candles, "prediction_length": pred_len}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.post(
                    f"{self.base_url}/predict/kronos",
                    json=payload,
                    headers=self.headers
                )
                if response.status_code == 200:
                    return response.json()
                logger.warning(f"Prediction failed with status {response.status_code}: {response.text}")
            except Exception as e:
                logger.error(f"Failed to reach ML service: {str(e)}")
        return None # Safe fallback: Trigger local deterministic algorithms

    async def analyze_sentiment(self, text: str) -> str:
        """Analyzes sentiment using FinBERT ONNX."""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.post(
                    f"{self.base_url}/sentiment/finbert",
                    json={"text": text},
                    headers=self.headers
                )
                if response.status_code == 200:
                    return response.json().get("sentiment", "neutral")
            except Exception as e:
                logger.error(f"Failed to score sentiment: {str(e)}")
        return "neutral" # Safe fallback
```
