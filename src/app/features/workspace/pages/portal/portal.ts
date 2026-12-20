import { Loader } from '@shared/components/loader';
import { Component, computed, inject, signal, viewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '@core/auth';
import { PortalApi, Account, Company, Job, Review, Submission, Notice } from '@core/portal-api';

export const stages = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'SELECTED',
  'REJECTED',
];
export function nextStage(status: string) {
  return stages.indexOf(status) < 4 ? stages[stages.indexOf(status) + 1] : null;
}
@Component({
  selector: 'app-portal',
  imports: [Loader, CommonModule, FormsModule, RouterLink],
  templateUrl: './portal.html',
  styleUrl: './portal.scss',
})
export class Portal {
  api = inject(PortalApi);
  auth = inject(Auth);
  router = inject(Router);
  path = inject(ActivatedRoute).snapshot.routeConfig!.path!;
  role = this.auth.user()!.role;
  candidate = this.role === 'USER';
  employer = this.role === 'COMPANY';
  admin = this.role === 'ADMIN';
  readonly loadingMessages: Record<string, string> = {
    jobs: 'Finding opportunities for you…',
    'jobs/all': 'Loading all jobs…',
    'jobs/saved': 'Fetching your saved jobs…',
    'company/dashboard': 'Preparing your hiring dashboard…',
    applications: this.employer ? 'Loading applicants…' : 'Loading your applications…',
    companies: 'Discovering companies…',
    reviews: 'Fetching reviews…',
    notifications: 'Checking for updates…',
    profile: 'Loading your profile…',
    users: 'Loading workspace…',
  };
  titles: Record<string, string> = {
    jobs: 'Jobs',
    'jobs/all': 'All jobs',
    'jobs/saved': 'Saved jobs',
    'company/dashboard': 'Hiring dashboard',
    applications: this.employer ? 'Applicants' : 'My applications',
    companies: 'Companies',
    reviews: 'Reviews',
    profile: 'My profile',
    notifications: 'Notifications',
    users: 'Users',
  };
  links = Object.keys(this.titles).filter(
    (p) =>
      p !== 'jobs/all' &&
      (p !== 'company/dashboard' || this.employer) &&
      (p !== 'users' || this.admin) &&
      (p !== 'jobs/saved' || this.candidate) &&
      (p !== 'applications' || !this.admin),
  );
  me?: Account;
  jobs: Job[] = [];
  companies: Company[] = [];
  reviews: Review[] = [];
  apps: Submission[] = [];
  users: Account[] = [];
  saved: number[] = [];
  notes: Notice[] = [];
  loading = signal(true);
  pending = signal('');
  busy = computed(() => !!this.pending());
  error = signal('');
  message = signal('');
  drawer = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  mode = '';
  job?: Job;
  company?: Company;
  review?: Review;
  submission?: Submission;
  draft: Record<string, any> = {};
  letter = '';
  confirm = '';
  stage = '';
  filter = '';
  work = '';
  place = '';
  kind = '';
  order = 'Newest';
  page = 0;
  size = 8;
  filters = false;
  companyFilter = 0;
  pay = '';
  years = '';
  nextStage = nextStage;
  constructor() {
    this.load();
  }
  async load() {
    this.loading.set(true);
    try {
      const me = await this.api.get<Account>('/me');
      this.me = me;
      [this.jobs, this.companies, this.reviews, this.saved, this.apps, this.notes, this.users] =
        await Promise.all([
          this.api.list<Job>('/jobs'),
          this.api.list<Company>('/companies'),
          this.api.list<Review>('/reviews'),
          this.candidate ? this.api.list<number>('/saved-jobs/ids') : [],
          this.admin || (this.employer && !me.companyId)
            ? []
            : this.api.get<Submission[]>('/applications').catch((e) => {
                if (e.status === 403 && this.employer) {
                  this.error.set('Ask an administrator to verify your company ownership.');
                  return [];
                }
                throw e;
              }),
          this.api.get<Notice[]>('/notifications'),
          this.admin ? this.api.get<Account[]>('/users') : [],
        ]);
      this.page = Math.min(this.page, Math.max(0, Math.ceil(this.filtered.length / this.size) - 1));
    } catch (e) {
      this.fail(e);
    } finally {
      this.loading.set(false);
    }
  }
  fail(e: any) {
    this.error.set(
      e.error?.error ||
        (
          {
            403: 'You do not have permission for this action.',
            409: 'Already submitted or still in use.',
            400: 'Check the fields and try again.',
            413: 'PDF must be at most 3 MB.',
          } as Record<number, string>
        )[e.status] ||
        'Unable to complete this request. Please retry.',
    );
  }
  get own() {
    return this.companies.find((c) => c.id === this.me?.companyId);
  }
  get dashboard() {
    return this.path === 'company/dashboard';
  }
  get listings() {
    return this.dashboard || this.path.startsWith('jobs');
  }
  get source() {
    return this.jobs.filter((j) =>
      this.dashboard
        ? j.company?.id === this.me?.companyId
        : this.path === 'jobs/saved'
          ? this.saved.includes(j.id)
          : !j.closed || this.admin || (this.employer && j.company?.id === this.me?.companyId),
    );
  }
  get filtered() {
    return this.source
      .filter(
        (j) =>
          this.matches(j.title, j.location, j.company?.name, ...j.skills) &&
          (!this.pay || Number(j.maxSalary || j.minSalary) >= Number(this.pay)) &&
          (this.years === '' ||
            (Number(this.years) >= (j.experience.minYears ?? 0) &&
              Number(this.years) <= (j.experience.maxYears ?? Infinity))) &&
          (!this.work || j.jobType === this.work) &&
          (!this.kind || j.employmentType === this.kind) &&
          (!this.place || j.location === this.place) &&
          (!this.companyFilter || j.company?.id === this.companyFilter),
      )
      .sort(
        (a, b) =>
          ((a.postedAt || '').localeCompare(b.postedAt || '') || a.id - b.id) *
          (this.order === 'Newest' ? -1 : 1),
      );
  }
  options(key: 'location' | 'employmentType' | 'jobType') {
    return [...new Set(this.source.map((j) => j[key]).filter(Boolean))].sort();
  }
  get workModes() {
    return ['All', ...this.options('jobType')];
  }
  get active() {
    return this.source.filter((j) => !j.closed).length;
  }
  get unread() {
    return this.notes.filter((n) => !n.seen).length;
  }
  get submissions() {
    return this.apps.filter(
      (a) =>
        (!this.stage || this.stage === a.status) &&
        this.matches(a.name, a.title, a.companyName, a.email),
    );
  }
  stages = stages;
  matches(...values: unknown[]) {
    return values.join(' ').toLowerCase().includes(this.filter.toLowerCase().trim());
  }
  reset() {
    this.pay = this.years = '';
    this.filter = this.work = this.kind = this.place = this.stage = '';
    this.companyFilter = this.page = 0;
  }
  applied(id: number) {
    return this.apps.some((a) => a.jobId === id);
  }
  manage(j: Job) {
    return this.admin || (this.employer && j.company?.id === this.me?.companyId);
  }
  show(mode: string, data: object = {}) {
    this.mode = mode;
    this.draft = { ...data };
    this.confirm = this.letter = '';
    this.error.set('');
    this.message.set('');
    const panel = this.drawer().nativeElement;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  details(j: Job) {
    this.job = j;
    this.show('Job details');
  }
  editJob(j?: Job) {
    this.job = j;
    this.show(j ? 'Edit job' : 'Post job', {
      jobType: 'Remote',
      employmentType: 'Full-time',
      ...j,
      minExperience: j?.experience?.minYears ?? 0,
      maxExperience: j?.experience?.maxYears ?? 5,
      skills: j?.skills.join(', ') || '',
    });
  }
  companyDetails(id: number) {
    this.company = this.companies.find((c) => c.id === id);
    this.show('Company profile');
  }
  reviewForm(company: Company, r?: Review) {
    this.company = company;
    this.review = r;
    this.show(r ? 'Edit review' : 'Write review', { rating: 5, ...r });
  }
  myReview(id: number) {
    return this.reviews.find((r) => r.company?.id === id && r.authorId === this.me?.id);
  }
  close() {
    this.drawer().nativeElement.close();
    this.error.set('');
    this.mode = '';
  }
  logout() {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
  async save(method: string, path: string, body: unknown = null, notice = 'Changes saved') {
    if (this.busy()) return;
    this.pending.set(path);
    this.error.set('');
    this.message.set('');
    try {
      await this.api.write(method, path, body);
      this.close();
      this.message.set(notice);
      await this.load();
    } catch (e) {
      this.fail(e);
    } finally {
      this.pending.set('');
    }
  }
  submitDetails() {
    if (this.mode === 'Edit profile') return this.save('PUT', '/me', this.draft);
    if (this.mode === 'Edit company')
      return this.save(
        this.company ? 'PUT' : 'POST',
        '/companies' + (this.company ? '/' + this.company.id : ''),
        this.draft,
      );
    return this.save(
      this.review ? 'PUT' : 'POST',
      '/companies/' + this.company!.id + '/reviews' + (this.review ? '/' + this.review.id : ''),
      { ...this.draft, rating: Number(this.draft['rating']) },
    );
  }
  toggleJob(j: Job) {
    return this.save('PUT', '/jobs/' + j.id, {
      ...j,
      minExperience: j.experience.minYears,
      maxExperience: j.experience.maxYears,
      closed: !j.closed,
    });
  }
  digits(event: Event, previous: unknown): string {
    const field = event.target as HTMLInputElement;
    // Reject a mixed paste as a whole so a decimal never silently changes magnitude.
    if (!/^[0-9]*$/.test(field.value)) field.value = String(previous ?? '');
    return field.value;
  }
  saveJob() {
    const d = this.draft;
    if (+d['maxExperience'] < +d['minExperience'] || +d['maxSalary'] < +d['minSalary']) {
      this.error.set('Maximum must be at least the minimum.');
      return;
    }
    this.save(this.job ? 'PUT' : 'POST', '/jobs' + (this.job ? '/' + this.job.id : ''), {
      ...d,
      minExperience: Number(d['minExperience']),
      maxExperience: Number(d['maxExperience']),
      skills: d['skills']
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean),
    });
  }
  bookmark(j: Job) {
    const has = this.saved.includes(j.id);
    this.save(
      has ? 'DELETE' : 'POST',
      '/saved-jobs/' + j.id,
      null,
      has ? 'Removed from saved jobs' : 'Job saved',
    );
  }
  upload(input: HTMLInputElement) {
    const f = input.files?.[0];
    if (!f) return;
    input.value = '';
    if (f.size > 3145728 || f.type !== 'application/pdf') {
      this.error.set('Choose a PDF up to 3 MB.');
      return;
    }
    const data = new FormData();
    data.append('file', f);
    this.save('POST', '/resume', data, 'Résumé uploaded');
  }
  download(path = '/resume') {
    this.api.download(path).catch((e) => this.fail(e));
  }
}
