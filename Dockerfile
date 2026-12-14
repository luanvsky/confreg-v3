# CONFREG v3 — Dockerfile
# Imagem base com Node.js e Python para os componentes CONFREG
FROM node:20-slim AS base

# Instalar dependências do sistema (Python, PyMuPDF requisitos)
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copiar arquivos de dependência
COPY package.json ./
COPY apps/conformidade-sei/package.json ./apps/conformidade-sei/package.json
COPY apps/conformidade-streamlit/requirements.txt ./apps/conformidade-streamlit/requirements.txt

# Instalar dependências Node.js (SEI)
RUN cd apps/conformidade-sei && npm install

# Instalar dependências Python (Streamlit)
RUN pip3 install --no-cache-dir -r apps/conformidade-streamlit/requirements.txt

# Copiar código da aplicação
COPY apps/ ./apps/
COPY scripts/ ./scripts/
COPY dataset/ ./dataset/

# Expor porta do servidor SEI
EXPOSE 8100

# Comando padrão: servidor SEI
CMD ["node", "apps/conformidade-sei/app/servidor.mjs"]
