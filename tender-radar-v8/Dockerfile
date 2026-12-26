FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 RADAR_DATA_DIR=/data PORT=8765
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --create-home radar && mkdir /data && chown radar:radar /data
COPY --chown=radar:radar *.py *.html ./
USER radar
EXPOSE 8765
VOLUME ["/data"]
CMD ["python", "app.py", "--host", "0.0.0.0", "--port", "8765"]
