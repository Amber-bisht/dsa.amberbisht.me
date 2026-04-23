FROM gcc:13-bookworm

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/runner

COPY docker/cpp-runner/run.py /opt/runner/run.py

CMD ["sleep", "infinity"]

