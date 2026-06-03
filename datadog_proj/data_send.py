import requests

# This is the exact same thing as the curl command, but written in pure Python
url = "http://127.0.0.1:8000/api/logs/ingest/"
headers = {"Content-Type": "application/json"}
payload = [
    {
        "service_name": "My-First-Test-App",
        "level": "DEBUG",
        "message": "Testing the Cloud Basket from Windows!",
        "metadata": {"user": "Akhil"}
    }
]

# Send the data to your Django API
response = requests.post(url, json=payload, headers=headers)

# Print the result
print(f"Status Code: {response.status_code}")
print(f"Response: {response.json()}")