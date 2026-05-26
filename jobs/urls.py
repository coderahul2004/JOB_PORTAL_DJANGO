from django.urls import path
from . import views

urlpatterns = [
    path('healthz', views.healthz, name='healthz'),
    path('categories', views.list_categories, name='categories'),
    path('companies', views.companies_list, name='companies_list'),
    path('companies/featured', views.companies_featured, name='companies_featured'),
    path('companies/<int:pk>', views.company_detail, name='company_detail'),
    path('jobs', views.jobs_list, name='jobs_list'),
    path('jobs/featured', views.jobs_featured, name='jobs_featured'),
    path('jobs/stats', views.jobs_stats, name='jobs_stats'),
    path('jobs/<int:pk>', views.job_detail, name='job_detail'),
    path('applications', views.applications_list, name='applications_list'),
    path('applications/<int:pk>', views.application_detail, name='application_detail'),
]
