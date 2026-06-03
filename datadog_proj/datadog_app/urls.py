from django.urls import path
from .views import IngestLogView, AnalyticsView, FlushLogQueueView, dashboard_view, serve_css, serve_js


urlpatterns = [
    path('', dashboard_view, name='dashboard'),
    path('style.css', serve_css, name='serve-css'),
    path('app.js', serve_js, name='serve-js'),
    
    path('api/logs/ingest/', IngestLogView.as_view(), name='ingest-logs'),
    path('api/logs/analytics/', AnalyticsView.as_view(), name='analytics'),
    path('api/logs/flush/', FlushLogQueueView.as_view(), name='flush-logs'),
]
