let chartInstance = null;

// Helper to show modern toast notifications
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    toast.classList.remove('hidden');
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Fetch analytics breakdown and logs feed
async function fetchAnalyticsData() {
    try {
        const response = await fetch('http://127.0.0.1:8000/api/logs/analytics/');
        const data = await response.json();

        if (data.status === "success") {
            // Update counts on UI
            document.getElementById('total-logs-counter').innerText = data.total_logs;
            
            const rawBreakdown = data.breakdown || {};
            
            // Extract log counts from breakdown (case-insensitive key handling)
            const infoCount = rawBreakdown.INFO || rawBreakdown.info || 0;
            const warningCount = rawBreakdown.WARNING || rawBreakdown.warning || 0;
            const errorCount = rawBreakdown.ERROR || rawBreakdown.error || 0;
            const debugCount = rawBreakdown.DEBUG || rawBreakdown.debug || 0;

            document.getElementById('info-logs-counter').innerText = infoCount;
            document.getElementById('warning-logs-counter').innerText = warningCount;
            document.getElementById('error-logs-counter').innerText = errorCount;

            // Render/refresh the visualization chart
            renderChart(infoCount, warningCount, errorCount, debugCount);
            
            // Render the logs stream feed list
            updateLogsFeed(data.recent_logs || []);
        } else {
            console.error("API returned error status:", data);
        }
    } catch (error) {
        console.error("Failed to parse analytics stream data:", error);
    }
}

// Render dynamic log rows in the feed container
function updateLogsFeed(logs) {
    const feedContainer = document.getElementById('logs-feed');
    if (!feedContainer) return;

    if (logs.length === 0) {
        feedContainer.innerHTML = `
            <div class="empty-feed-state">
                No logs processed yet. Send some logs to see them here!
            </div>`;
        return;
    }

    feedContainer.innerHTML = '';
    logs.forEach(log => {
        const levelClass = `log-level-${(log.level || 'info').toLowerCase()}`;
        const metadataStr = typeof log.metadata === 'object' ? JSON.stringify(log.metadata) : log.metadata;

        const row = document.createElement('div');
        row.className = 'log-row';
        row.innerHTML = `
            <div class="log-row-header">
                <span class="log-badge ${levelClass}">${log.level}</span>
                <span class="log-service">${log.service_name}</span>
            </div>
            <div class="log-message">${log.message}</div>
            ${metadataStr && metadataStr !== '{}' && metadataStr !== '""' ? `
                <div class="log-metadata">
                    <details>
                        <summary>Metadata Context</summary>
                        <pre><code>${metadataStr}</code></pre>
                    </details>
                </div>
            ` : ''}
        `;
        feedContainer.appendChild(row);
    });
}

// Render Chart.js with modern aesthetics
function renderChart(infoCount, warningCount, errorCount, debugCount) {
    const ctx = document.getElementById('analyticsChart').getContext('2d');

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['INFO', 'WARNING', 'ERROR', 'DEBUG'],
            datasets: [{
                label: 'Logs Severity',
                data: [infoCount, warningCount, errorCount, debugCount],
                backgroundColor: [
                    'rgba(0, 240, 255, 0.45)',  // Cyan for INFO
                    'rgba(255, 179, 0, 0.45)',  // Amber for WARNING
                    'rgba(255, 71, 108, 0.45)', // Crimson for ERROR
                    'rgba(163, 73, 255, 0.45)'  // Purple for DEBUG
                ],
                borderColor: [
                    '#00f0ff',
                    '#ffb300',
                    '#ff476c',
                    '#a349ff'
                ],
                borderWidth: 2,
                borderRadius: 6,
                hoverBackgroundColor: [
                    'rgba(0, 240, 255, 0.7)',
                    'rgba(255, 179, 0, 0.7)',
                    'rgba(255, 71, 108, 0.7)',
                    'rgba(163, 73, 255, 0.7)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(34, 37, 46, 0.6)' },
                    ticks: { color: '#8a8f9e', font: { family: 'Plus Jakarta Sans', weight: '500' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#8a8f9e', font: { family: 'Plus Jakarta Sans', weight: '500' } }
                }
            }
        }
    });
}

// Ingest custom log via form
async function handleFormSubmit(event) {
    event.preventDefault();

    const serviceName = document.getElementById('service_name').value.trim();
    const logLevel = document.getElementById('log_level').value;
    const message = document.getElementById('message').value.trim();
    const metadataRaw = document.getElementById('metadata').value.trim();

    let metadata = {};
    if (metadataRaw) {
        try {
            metadata = JSON.parse(metadataRaw);
        } catch (e) {
            showToast("Invalid JSON format in Metadata field", "error");
            return;
        }
    }

    const payload = [{
        service_name: serviceName,
        level: logLevel,
        message: message,
        metadata: metadata
    }];

    try {
        const response = await fetch('http://127.0.0.1:8000/api/logs/ingest/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (response.status === 202) {
            showToast("Log successfully stored in Redis!");
            document.getElementById('message').value = '';
            document.getElementById('metadata').value = '';
            // Auto-flush queue so the user sees results immediately
            await flushQueue(true);
        } else {
            const errData = await response.json();
            showToast(JSON.stringify(errData), "error");
        }
    } catch (error) {
        showToast("Network failure ingesting log", "error");
        console.error(error);
    }
}

// Simulate and ingest randomized log entries
async function simulateLog(level) {
    const services = {
        INFO: ['payment-processor', 'user-session', 'cart-checkout', 'cdn-edge'],
        WARNING: ['database-pool', 'auth-service', 'email-gateway', 'cache-redis'],
        ERROR: ['billing-api', 'kubernetes-cluster', 'third-party-oauth', 'stripe-webhook']
    };

    const messages = {
        INFO: [
            "User session established successfully.",
            "Checkout cart items retrieved.",
            "CDN cache hit for asset '/static/js/main.js'.",
            "Payment processed successfully."
        ],
        WARNING: [
            "Connection threshold exceeded 80% on master node.",
            "User login attempt throttled due to rate limits.",
            "High network latency detected on region us-east-1.",
            "Redis cache miss occurred for query identifier."
        ],
        ERROR: [
            "Payment capture failed - invalid card credentials.",
            "Fatal connection failure: db host unreachable.",
            "Uncaught TypeError: Cannot read properties of undefined (reading 'token').",
            "Out of memory exception on service container."
        ]
    };

    const servicePool = services[level] || ['system-daemon'];
    const messagePool = messages[level] || ['Generic system instruction occurred.'];

    const randomService = servicePool[Math.floor(Math.random() * servicePool.length)];
    const randomMessage = messagePool[Math.floor(Math.random() * messagePool.length)];
    
    const randomMetadata = {
        trace_id: Math.random().toString(36).substring(2, 11),
        environment: 'production',
        timestamp: new Date().toISOString()
    };

    const payload = [{
        service_name: randomService,
        level: level,
        message: randomMessage,
        metadata: randomMetadata
    }];

    try {
        const response = await fetch('http://127.0.0.1:8000/api/logs/ingest/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (response.status === 202) {
            showToast(`Simulated ${level} log dispatched!`);
            await flushQueue(true);
        } else {
            showToast("Failed to simulate log", "error");
        }
    } catch (error) {
        showToast("Network failure simulating log", "error");
        console.error(error);
    }
}

// Manually flush the Redis queue into SQLite
async function flushQueue(silent = false) {
    try {
        const response = await fetch('http://127.0.0.1:8000/api/logs/flush/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        const data = await response.json();

        if (response.status === 200) {
            if (!silent) {
                showToast(data.message || "Queue synchronized successfully!");
            }
            await fetchAnalyticsData();
        } else {
            if (!silent) {
                showToast(data.message || "Failed to flush queue", "error");
            }
        }
    } catch (error) {
        if (!silent) {
            showToast("Failed to connect to flush endpoint", "error");
        }
        console.error(error);
    }
}

// Automatically trigger extraction sequence when page boots up
window.onload = () => {
    fetchAnalyticsData();
    setInterval(fetchAnalyticsData, 2000);
};