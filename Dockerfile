FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3-venv && rm -rf /var/lib/apt/lists/*
RUN python3 -m venv /opt/chem && /opt/chem/bin/pip install --no-cache-dir chempy==0.10.2
ENV PYTHON_BIN=/opt/chem/bin/python
WORKDIR /app
COPY package*.json ./
RUN ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci
COPY . .
RUN npm run build
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["npm", "start"]
