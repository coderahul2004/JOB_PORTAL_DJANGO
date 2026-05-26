from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .models import User
from .serializers import (
    RegisterSerializer, LoginSerializer, UserSerializer, UserUpdateSerializer
)
from jobs.models import Job, Application
from jobs.serializers import JobSerializer, ApplicationSerializer


@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    serializer = LoginSerializer(data=request.data)
    if serializer.is_valid():
        email = serializer.validated_data['email']
        password = serializer.validated_data['password']
        user = authenticate(request, email=email, password=password)
        if user:
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data
            })
        return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token(request):
    refresh_token_str = request.data.get('refresh')
    if not refresh_token_str:
        return Response({'error': 'Refresh token required'}, status=status.HTTP_400_BAD_REQUEST)
    try:
        refresh = RefreshToken(refresh_token_str)
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        })
    except TokenError as e:
        return Response({'error': str(e)}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def me(request):
    if request.method == 'GET':
        return Response(UserSerializer(request.user).data)

    serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(UserSerializer(request.user).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    user = request.user
    if user.user_type == 'employer':
        posted_jobs = Job.objects.filter(posted_by=user)
        app_qs = Application.objects.filter(job__in=posted_jobs)
        recent_jobs = posted_jobs.order_by('-posted_at')[:5]
        recent_apps = app_qs.order_by('-applied_at')[:5]
        return Response({
            'user_type': 'employer',
            'total_jobs_posted': posted_jobs.count(),
            'total_applications_received': app_qs.count(),
            'pending_applications': app_qs.filter(status='pending').count(),
            'total_applications_sent': None,
            'shortlisted': None,
            'recent_jobs': JobSerializer(recent_jobs, many=True).data,
            'recent_applications': ApplicationSerializer(recent_apps, many=True).data,
        })
    else:
        apps = Application.objects.filter(applicant=user)
        recent_apps = apps.order_by('-applied_at')[:5]
        return Response({
            'user_type': 'jobseeker',
            'total_jobs_posted': None,
            'total_applications_received': None,
            'pending_applications': None,
            'total_applications_sent': apps.count(),
            'shortlisted': apps.filter(status='shortlisted').count(),
            'recent_jobs': [],
            'recent_applications': ApplicationSerializer(recent_apps, many=True).data,
        })
