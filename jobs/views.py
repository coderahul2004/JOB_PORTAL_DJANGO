from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly, AllowAny
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.db.models import Q, Count
from django.http import JsonResponse

from .models import Category, Company, Job, Application
from .serializers import (
    CategorySerializer, CompanySerializer, CompanyInputSerializer,
    JobSerializer, JobInputSerializer, JobUpdateSerializer,
    ApplicationSerializer, ApplicationInputSerializer, ApplicationUpdateSerializer
)


def healthz(request):
    return JsonResponse({'status': 'ok'})


class StandardPagination(PageNumberPagination):
    page_size = 12
    page_query_param = 'page'

    def get_paginated_response(self, data):
        return Response({
            'count': self.page.paginator.count,
            'next': self.get_next_link(),
            'previous': self.get_previous_link(),
            'results': data
        })


@api_view(['GET'])
@permission_classes([AllowAny])
def list_categories(request):
    categories = Category.objects.all()
    return Response(CategorySerializer(categories, many=True).data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly])
def companies_list(request):
    if request.method == 'GET':
        qs = Company.objects.all()
        search = request.query_params.get('search')
        industry = request.query_params.get('industry')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        if industry:
            qs = qs.filter(industry__icontains=industry)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(CompanySerializer(page, many=True).data)

    serializer = CompanyInputSerializer(data=request.data)
    if serializer.is_valid():
        company = serializer.save()
        return Response(CompanySerializer(company).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([AllowAny])
def companies_featured(request):
    companies = Company.objects.filter(is_featured=True)[:8]
    return Response(CompanySerializer(companies, many=True).data)


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticatedOrReadOnly])
def company_detail(request, pk):
    try:
        company = Company.objects.get(pk=pk)
    except Company.DoesNotExist:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(CompanySerializer(company).data)

    if request.method == 'PATCH':
        serializer = CompanyInputSerializer(company, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(CompanySerializer(company).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    company.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly])
def jobs_list(request):
    if request.method == 'GET':
        qs = Job.objects.filter(is_active=True).select_related('company', 'category')
        search = request.query_params.get('search')
        category = request.query_params.get('category')
        job_type = request.query_params.get('job_type')
        location = request.query_params.get('location')
        salary_min = request.query_params.get('salary_min')
        salary_max = request.query_params.get('salary_max')
        company = request.query_params.get('company')

        if search:
            qs = qs.filter(
                Q(title__icontains=search) | Q(description__icontains=search) |
                Q(company__name__icontains=search)
            )
        if category:
            qs = qs.filter(category_id=category)
        if job_type:
            qs = qs.filter(job_type=job_type)
        if location:
            qs = qs.filter(location__icontains=location)
        if salary_min:
            qs = qs.filter(salary_min__gte=int(salary_min))
        if salary_max:
            qs = qs.filter(salary_max__lte=int(salary_max))
        if company:
            qs = qs.filter(company_id=company)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(JobSerializer(page, many=True).data)

    serializer = JobInputSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        job = serializer.save()
        return Response(JobSerializer(job).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([AllowAny])
def jobs_featured(request):
    jobs = Job.objects.filter(is_active=True, is_featured=True).select_related('company', 'category')[:9]
    return Response(JobSerializer(jobs, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def jobs_stats(request):
    total_jobs = Job.objects.filter(is_active=True).count()
    total_companies = Company.objects.count()
    total_applications = Application.objects.count()

    by_category = list(
        Category.objects.annotate(count=Count('jobs', filter=Q(jobs__is_active=True)))
        .values('name', 'count').order_by('-count')[:8]
    )
    by_type = list(
        Job.objects.filter(is_active=True).values('job_type')
        .annotate(count=Count('id')).order_by('-count')
    )

    return Response({
        'total_jobs': total_jobs,
        'total_companies': total_companies,
        'total_applications': total_applications,
        'by_category': by_category,
        'by_type': by_type,
    })


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticatedOrReadOnly])
def job_detail(request, pk):
    try:
        job = Job.objects.select_related('company', 'category').get(pk=pk)
    except Job.DoesNotExist:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(JobSerializer(job).data)

    if request.method == 'PATCH':
        serializer = JobUpdateSerializer(job, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(JobSerializer(job).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    job.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def applications_list(request):
    if request.method == 'GET':
        user = request.user
        if user.user_type == 'employer':
            qs = Application.objects.filter(job__posted_by=user).select_related('job', 'applicant')
        else:
            qs = Application.objects.filter(applicant=user).select_related('job', 'applicant')

        job_filter = request.query_params.get('job')
        status_filter = request.query_params.get('status')
        if job_filter:
            qs = qs.filter(job_id=job_filter)
        if status_filter:
            qs = qs.filter(status=status_filter)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(ApplicationSerializer(page, many=True).data)

    serializer = ApplicationInputSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        try:
            app = serializer.save()
            return Response(ApplicationSerializer(app).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def application_detail(request, pk):
    try:
        app = Application.objects.select_related('job', 'applicant').get(pk=pk)
    except Application.DoesNotExist:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(ApplicationSerializer(app).data)

    serializer = ApplicationUpdateSerializer(app, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(ApplicationSerializer(app).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
