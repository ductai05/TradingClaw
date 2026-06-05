# ==========================================
# Dockerfile for TradingClaw ML Service
# Static Packaging (HF Models Pre-downloaded)
# ==========================================

# Stage 1: Build & Download dependencies
FROM python:3.12-slim AS builder

WORKDIR /app
COPY requirements-ml.txt .

# Install CPU PyTorch and other requirements
RUN pip install --no-cache-dir --user torch --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir --user -r requirements-ml.txt

# Stage 2: Final Production Image
FROM python:3.12-slim

WORKDIR /app

# Copy python dependencies
COPY --from=builder /root/.local /root/.local
ENV PATH=/root/.local/bin:$PATH

# Install Git to clone custom repository
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*

# Clone the custom Kronos repository
RUN git clone https://github.com/shiyu-coder/Kronos.git /app/Kronos

# Copy FastAPI main.py
COPY main.py /app/main.py

# Pre-download weights during build time (Static Packaging)
ENV HF_HOME=/app/hf_cache
RUN python -c "from huggingface_hub import hf_hub_download, snapshot_download; from transformers import AutoTokenizer; hf_hub_download(repo_id='Xenova/finbert', filename='onnx/model_quantized.onnx'); hf_hub_download(repo_id='Xenova/finbert', filename='onnx/model.onnx'); AutoTokenizer.from_pretrained('Xenova/finbert'); snapshot_download(repo_id='NeoQuasar/Kronos-base'); snapshot_download(repo_id='NeoQuasar/Kronos-small'); snapshot_download(repo_id='NeoQuasar/Kronos-mini'); snapshot_download(repo_id='NeoQuasar/Kronos-Tokenizer-base'); snapshot_download(repo_id='NeoQuasar/Kronos-Tokenizer-2k'); print('Static model download complete!')"

# Set up local directories
RUN mkdir -p /app/models

# Optimization environment variables for CPU inference
ENV OMP_NUM_THREADS=2
ENV MKL_NUM_THREADS=2

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1"]
