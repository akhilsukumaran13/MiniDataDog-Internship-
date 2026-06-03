from django.db.models.aggregates import Count
from django.shortcuts import render

# Create your views here.

from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from .serializers import SystemLogSerializer
from .models import SystemLog
from .tasks import process_logs_from_redis
import redis
import json

redis_client = redis.StrictRedis.from_url("rediss://default:gQAAAAAAAVTPAAIgcDI0YTg2NWE2NWI3Njg0ZjM0OWFiMmIwYmYxNWQ1ZmRkMQ@present-mantis-87247.upstash.io:6379")

class IngestLogView(APIView):
    def post(self,request):
        logDataList=request.data
        serializer=SystemLogSerializer(data=logDataList, many=True)
        
        if serializer.is_valid():
                for log in serializer.validated_data:
                    logString=json.dumps(log, default=str)
                    redis_client.lpush("logs",logString)
                return Response({"status":"Stored to redis"},status=status.HTTP_202_ACCEPTED)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class AnalyticsView(APIView):
    def get(self,request):
        try:
            total_logs=SystemLog.objects.count()
            level_counts=SystemLog.objects.values('level').annotate(count=Count('level'))
            breakdown={}
            for item in level_counts:
                level=item['level']
                count=item['count']
                breakdown[level]=count
            for level in ["info","warning","error","debug"]:
                if level not in breakdown:
                    breakdown[level]=0
            
            # Retrieve 10 most recent logs
            recent_logs = SystemLog.objects.order_by('-id')[:10]
            recent_serialized = SystemLogSerializer(recent_logs, many=True).data

            return Response({
                "status":"success",
                "total_logs":total_logs,
                "breakdown":breakdown,
                "recent_logs":recent_serialized
            })
        except Exception as e:
            return Response({
                "status":"Error",
                "message":str(e)
            },status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class FlushLogQueueView(APIView):
    def post(self, request):
        try:
            message = process_logs_from_redis()
            return Response({
                "status": "success",
                "message": message
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                "status": "error",
                "message": str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


from django.http import HttpResponse
import os

def dashboard_view(request):
    total_logs = SystemLog.objects.count()
    info_logs = SystemLog.objects.filter(level__iexact='info').count()
    warning_logs = SystemLog.objects.filter(level__iexact='warning').count()
    error_logs = SystemLog.objects.filter(level__iexact='error').count()
    
    context = {
        'total_logs_counter': total_logs,
        'info_logs_counter': info_logs,
        'warning_logs_counter': warning_logs,
        'error_logs_counter': error_logs,
    }
    return render(request, 'index.html', context)

def serve_css(request):
    path = os.path.join(os.path.dirname(__file__), 'templates', 'style.css')
    with open(path, 'r', encoding='utf-8') as f:
        return HttpResponse(f.read(), content_type='text/css')

def serve_js(request):
    path = os.path.join(os.path.dirname(__file__), 'templates', 'app.js')
    with open(path, 'r', encoding='utf-8') as f:
        return HttpResponse(f.read(), content_type='application/javascript')