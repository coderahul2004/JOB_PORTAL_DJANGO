from django.contrib import admin
from .models import Category, Company, Job, Application


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug']
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ['name', 'industry', 'location', 'is_featured']
    list_filter = ['industry', 'is_featured']
    search_fields = ['name']


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ['title', 'company', 'job_type', 'location', 'is_active', 'is_featured', 'posted_at']
    list_filter = ['job_type', 'is_active', 'is_featured', 'category']
    search_fields = ['title', 'company__name']


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ['applicant', 'job', 'status', 'applied_at']
    list_filter = ['status']
