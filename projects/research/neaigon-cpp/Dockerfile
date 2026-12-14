FROM ubuntu:22.04 AS builder

ARG DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y \
    build-essential \
    cmake \
    git \
    python3 \
    python3-pip \
    curl \
    pkg-config \
    libsqlite3-dev \
    libboost-graph-dev \
    nlohmann-json3-dev \
    libspdlog-dev \
    libgtest-dev \
    && rm -rf /var/lib/apt/lists/*

# Install ollama and pre-pull model
RUN curl -fsSL https://ollama.com/install.sh | sh
RUN ollama --version
RUN ollama pull llama3.2:3b

WORKDIR /app
COPY . .
RUN cmake -B build -S . && \
    cmake --build build -j$(nproc) && \
    ctest --test-dir build --output-on-failure

FROM ubuntu:22.04

RUN apt-get update && apt-get install -y \
    python3 \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Install ollama runtime
RUN curl -fsSL https://ollama.com/install.sh | sh

COPY --from=builder /app/build/neaigon /usr/local/bin/neaigon
COPY --from=builder /app/neaigon.db /app/neaigon.db
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8080
VOLUME ["/app", "/root/.ollama"]
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
