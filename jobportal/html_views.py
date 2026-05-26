from django.shortcuts import render

def home(request):        return render(request, 'home.html')
def jobs(request):        return render(request, 'jobs.html')
def job_detail(request, pk): return render(request, 'job_detail.html')
def companies(request):   return render(request, 'companies.html')
def company_detail(request, pk): return render(request, 'company_detail.html')
def login_page(request):  return render(request, 'login.html')
def register_page(request): return render(request, 'register.html')
def dashboard(request):   return render(request, 'dashboard.html')
def applications(request): return render(request, 'applications.html')
def post_job(request):    return render(request, 'post_job.html')
