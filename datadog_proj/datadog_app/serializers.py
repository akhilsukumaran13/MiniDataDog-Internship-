from rest_framework import serializers
from .models import SystemLog

class SystemLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemLog
        # We tell the guard to accept these exact 4 pieces of data from the internet
        fields = ['service_name', 'level', 'message', 'metadata']