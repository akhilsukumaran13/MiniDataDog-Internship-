import requests
import random
import time
from concurrent.futures import ThreadPoolExecutor

URL = "http://127.0.0.1:8000/api/logs/ingest/"
TOTAL_REQUESTS = 80000
CONCURRENT_THREADS = 20  # Number of parallel streams slamming the API at once

LOG_LEVELS = ["INFO", "WARNING", "ERROR"]
SERVICES = ["auth-service", "payment-gateway", "inventory-db", "frontend-router"]
MESSAGES = [
    "User authentication initialized",
    "Database connection latency spike detected",
    "API Gateway timeout on handshake validation",
    "Garbage collection executed successfully",
    "Payment processing gateway handshake failed"
]

def send_single_log(request_id):
    """Generates and fires a single mock telemetry payload."""
    payload = [{
        "service_name": random.choice(SERVICES),
        "level": random.choice(LOG_LEVELS),
        "message": f"[{request_id}] {random.choice(MESSAGES)}",
        "metadata": {"environment": "production", "cpu_load": random.uniform(15.5, 92.4)}
    }]
    try:
        response = requests.post(URL, json=payload, timeout=5)
        if response.status_code == 202:
            print(f"🚀 Log {request_id}: Sent Successfully (202 Queued)")
        else:
            print(f"⚠️ Log {request_id}: Server responded with status {response.status_code}")
    except Exception as e:
        print(f"❌ Log {request_id}: Network transfer failed -> {str(e)}")

if __name__ == "__main__":
    print(f"🔥 STRESS TEST INITIALIZED: Blasting {TOTAL_REQUESTS} logs via {CONCURRENT_THREADS} threads...")
    start_time = time.time()

    # Use ThreadPoolExecutor to handle concurrent asynchronous requests
    with ThreadPoolExecutor(max_workers=CONCURRENT_THREADS) as executor:
        executor.map(send_single_log, range(1, TOTAL_REQUESTS + 1))

    end_time = time.time()
    execution_duration = end_time - start_time
    print("\n🏁 ==========================================")
    print(f"SUCCESS: Finished injecting {TOTAL_REQUESTS} logs!")
    print(f"Total Injection Time: {execution_duration:.2f} seconds")
    print(f"Throughput Velocity: {TOTAL_REQUESTS / execution_duration:.2f} requests/sec")
    print("==============================================")