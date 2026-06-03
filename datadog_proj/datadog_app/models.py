from django.db import models

# Create your models here.
class SystemLog(models.Model):
    service_name=models.CharField(max_length=255)
    level=models.CharField(max_length=10)
    message=models.TextField()
    metadata=models.JSONField()

    def __str__(self):
        return self.service_name