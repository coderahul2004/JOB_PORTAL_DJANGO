from rest_framework import serializers
from .models import Category, Company, Job, Application


class CategorySerializer(serializers.ModelSerializer):
    job_count = serializers.ReadOnlyField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'icon', 'job_count']


class CompanySerializer(serializers.ModelSerializer):
    open_jobs_count = serializers.ReadOnlyField()

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'description', 'logo', 'website',
            'location', 'size', 'industry', 'founded_year', 'open_jobs_count'
        ]


class CompanyInputSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ['name', 'description', 'logo', 'website', 'location', 'size', 'industry', 'founded_year']


class JobSerializer(serializers.ModelSerializer):
    company = CompanySerializer(read_only=True)
    category = CategorySerializer(read_only=True)
    applications_count = serializers.ReadOnlyField()

    class Meta:
        model = Job
        fields = [
            'id', 'title', 'description', 'company', 'location', 'job_type',
            'category', 'salary_min', 'salary_max', 'skills_required',
            'deadline', 'is_active', 'posted_at', 'applications_count'
        ]


class JobInputSerializer(serializers.ModelSerializer):
    company_id = serializers.IntegerField(write_only=True)
    category_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = Job
        fields = [
            'title', 'description', 'company_id', 'location', 'job_type',
            'category_id', 'salary_min', 'salary_max', 'skills_required', 'deadline'
        ]

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['posted_by'] = request.user if request else None
        return super().create(validated_data)


class JobUpdateSerializer(serializers.ModelSerializer):
    category_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = Job
        fields = [
            'title', 'description', 'location', 'job_type',
            'category_id', 'salary_min', 'salary_max', 'skills_required',
            'deadline', 'is_active'
        ]
        extra_kwargs = {field: {'required': False} for field in fields}


class ApplicationUserSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    email = serializers.EmailField()
    full_name = serializers.CharField()
    user_type = serializers.CharField()
    avatar = serializers.URLField(allow_null=True)
    headline = serializers.CharField(allow_null=True)
    location = serializers.CharField(allow_null=True)
    bio = serializers.CharField(allow_null=True)
    company_id = serializers.SerializerMethodField()

    def get_company_id(self, obj):
        return obj.company_id if obj.company else None


class ApplicationSerializer(serializers.ModelSerializer):
    job = JobSerializer(read_only=True)
    applicant = ApplicationUserSerializer(read_only=True)

    class Meta:
        model = Application
        fields = ['id', 'job', 'applicant', 'cover_letter', 'resume_url', 'status', 'applied_at']


class ApplicationInputSerializer(serializers.ModelSerializer):
    job_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = Application
        fields = ['job_id', 'cover_letter', 'resume_url']

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['applicant'] = request.user
        return super().create(validated_data)


class ApplicationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Application
        fields = ['status']
