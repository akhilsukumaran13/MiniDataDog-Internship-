from celery import shared_task
import json
import redis
from .models import SystemLog

redis_client=redis.StrictRedis.from_url("rediss://default:gQAAAAAAAVTPAAIgcDI0YTg2NWE2NWI3Njg0ZjM0OWFiMmIwYmYxNWQ1ZmRkMQ@present-mantis-87247.upstash.io:6379")

@shared_task
def process_logs_from_redis():
    save_log=[]

    for _ in range(500):
        log_string=redis_client.rpop('logs')
        if not log_string:
            break
        log_data=json.loads(log_string)
        save_log.append(
            SystemLog(
                service_name=log_data['service_name'],
                level=log_data['level'],
                message=log_data['message'],
                metadata=log_data.get('metadata', {})
            )
        )

    if save_log:
        SystemLog.objects.bulk_create(save_log,batch_size=1000)
        return f"Succesfully saved {len(save_log)} logs to database"

    return "No logs in queue"

