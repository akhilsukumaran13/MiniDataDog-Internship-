# Mini DataDog: Distributed Asynchronous Log Aggregator

A high-throughput, enterprise-grade log ingestion and analytics platform built using a decoupled architecture. This system leverages a cloud-based message broker, asynchronous background workers, and threshold-based bulk database insertion to handle heavy parallel network strain (thundering herd problems) without blocking the client-facing API gateway.

## 🏗️ Architecture Design Overview

The platform is engineered as a distributed system partitioned into five core components:

1. **Ingestion Gateway (Django REST Framework):** A non-blocking REST API endpoint that validates incoming telemetry log structures and offloads payloads instantly to the message broker, returning an immediate `202 Accepted` network status.
2. **Cloud Buffer Broker (Upstash Redis Stream):** An in-memory, secure cloud-based Redis data stream acting as a temporary message queue to absorb extreme high-velocity traffic spikes.
3. **Chronological Scheduler (Celery Beat):** A localized heart-beat daemon ticking strictly every 10 seconds to issue batch execution signals to the background worker cluster.
4. **Asynchronous Processing Engine (Celery Worker):** An isolated, background service running on a solo execution pool that drains the Redis stream and handles heavy analytical computations.
5. **Analytics Dashboard (Vanilla HTML5, CSS3, JavaScript, Chart.js):** A completely decoupled frontend utilizing asynchronous polling (`setInterval`) to fetch processed counts and visually map system performance metrics in real-time.

---

## 🚀 Key Architectural Features

* **Asynchronous Decoupling:** Decouples task invocation from execution, shielding the primary relational database from direct I/O traffic spikes.
* **Dual-Condition Threshold Batching (`bulk_create`):** To optimize network packets and database operations, the worker commits logs under a dual-condition draining loop: whenever it hits a chunk threshold of **500 records** OR **upon queue exhaustion** (ensuring near-real-time updates under low traffic).
* **CORS-Enabled REST Endpoints:** Configured secure cross-origin streaming using `django-cors-headers` to enable decoupled frontend asset consumption.
* **Multi-Threaded Performance Injection:** Includes a parallel testing harness designed to instantiate concurrent worker pools to evaluate real-time backend throughput velocity.

---

## 🛠️ Tech Stack

* **Backend Framework:** Django, Django REST Framework (DRF)
* **Task Queues & Automation:** Celery, Celery Beat (v5.6+)
* **Message Broker:** Upstash Redis (Secure Cloud Instance)
* **Database Interface:** Django ORM (SQLite / PostgreSQL ready)
* **Frontend Analytics:** Native HTML5, CSS3 Variables, JavaScript (ES6+), Chart.js (via CDN)
* **Stress Harness:** Python `concurrent.futures` Threading engine

---

## 📁 Project Structure

```text
Mini data dog/
│
├── env/                         # Python Virtual Environment
├── frontend/                    # Decoupled Web UI Client
│   ├── index.html               # Core Layout Canvas
│   ├── style.css                # Ops-Center Dark Theme Styling
│   └── app.js                   # Async Fetch & Chart.js Engine
│
└── datadog_proj/                # Django Core Engine Root
    ├── manage.py
    ├── stress_test.py           # Multi-Threaded Load Injector Script
    ├── datadog_proj/            # System Configuration Application
    │   ├── settings.py          # Framework & Middleware Matrices
    │   ├── celery.py            # Instance Configuration
    │   └── urls.py              # Core Routing Tables
    └── datadog_app/             # Business Logic Core Application
        ├── admin.py             # Admin Interface Declarations
        ├── models.py            # Telemetry Log Schema Matrix
        ├── tasks.py             # Batch Execution Ingestion Loop
        └── views.py             # REST Gateways & Analytics Endpoints
