FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt requirements-nodeps.txt .
# CPU-only torch keeps the image from pulling gigabytes of GPU libraries.
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir -r requirements.txt && pip install --no-cache-dir --no-deps -r requirements-nodeps.txt
COPY app ./app
RUN useradd --system svc
USER svc
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
