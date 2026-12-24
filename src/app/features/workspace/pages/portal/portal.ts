import { Pagination } from '@shared/components/pagination';
import { Loader } from '@shared/components/loader';
import { Component, computed, inject, signal, viewChild, ElementRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Auth } from '@core/auth';
import { PortalApi, Account, Company, Job, Review, Submission, Notice } from '@core/portal-api';

interface Summary {
  active: number;
  saved: number;
  applications: number;
  companies: number;
  own?: Company;
  locations: string[];
  modes: string[];
  types: string[];
  options: Pick<Company, 'id' | 'name'>[];
}

interface Results<T> {
  items: T[];
  total: number;
  page: number;
  unread: number;
  saved: number[];
  applied: number[];
  me?: Account;
  summary?: Summary;
  company?: Company;
  mine?: Review;
}

type Position = { page: number; size: number };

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
  imports: [Pagination, Loader, CommonModule, FormsModule, RouterLink],
  templateUrl: './portal.html',
  changeDetection: ChangeDetectionStrategy.Eager,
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
  size = 10;
  filters = false;
  companyFilter = 0;
  pay = '';
  years = '';
  nextStage = nextStage;
  total = 0;
  loadFailed = false;
  unread = 0;
  summary?: Summary;
  appliedIds: number[] = [];
  private request = 0;
  private delay?: ReturnType<typeof setTimeout>;
  private drawerRequest = 0;
  openings?: Results<Job>;
  feedback?: Results<Review>;
  drawerLoading = signal(false);
  openingSize = 10;
  reviewSize = 10;

  constructor() {
    this.load();
  }
  ngOnDestroy() {
    clearTimeout(this.delay);
    this.request++;
    this.drawerRequest++;
  }
  search() {
    clearTimeout(this.delay);
    this.request++;
    this.page = 0;
    this.loading.set(true);
    this.delay = setTimeout(() => this.refresh(), 400);
  }
  refresh(position: Position = { page: 0, size: this.size }) {
    this.page = position.page;
    this.size = position.size;
    return this.load(!this.me || (this.listings && !this.summary));
  }
  async load(summary = true) {
    clearTimeout(this.delay);
    const request = ++this.request;
    this.loadFailed = false;
    this.loading.set(true);
    this.error.set('');
    const view = this.dashboard
      ? 'dashboard'
      : this.path === 'jobs/saved'
        ? 'saved'
        : this.listings
          ? 'jobs'
          : this.path;
    try {
      const result = await this.api.page<
        Results<Job | Company | Submission | Notice | Account | Review>
      >(view, {
        page: this.page,
        size: this.size,
        summary,
        search: this.filter.trim(),
        oldest: this.order === 'Oldest',
        work: this.work,
        place: this.place,
        kind: this.kind,
        company: this.companyFilter || null,
        stage: this.stage,
        years: this.years === '' ? null : Number(this.years),
        pay: this.pay === '' ? null : Number(this.pay),
      });
      if (request !== this.request) return;
      this.me = result.me ?? this.me;
      this.summary = result.summary ?? this.summary;
      this.unread = result.unread;
      this.total = result.total;
      this.page = result.page;
      this.saved = result.saved;
      this.appliedIds = result.applied;
      if (this.listings) this.jobs = result.items as Job[];
      if (view === 'companies') this.companies = result.items as Company[];
      if (view === 'reviews') this.reviews = result.items as Review[];
      if (view === 'applications') this.apps = result.items as Submission[];
      if (view === 'users') this.users = result.items as Account[];
      if (view === 'notifications') this.notes = result.items as Notice[];
    } catch (e) {
      if (request === this.request) {
        this.loadFailed = true;
        this.fail(e);
      }
    } finally {
      if (request === this.request) this.loading.set(false);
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
    return this.summary?.own;
  }
  get dashboard() {
    return this.path === 'company/dashboard';
  }
  get listings() {
    return this.dashboard || this.path.startsWith('jobs');
  }
  stages = stages;
  get workModes() {
    return ['All', ...(this.summary?.modes ?? [])];
  }
  reset() {
    this.pay = this.years = '';
    this.filter = this.work = this.kind = this.place = this.stage = '';
    this.companyFilter = 0;
    this.order = 'Newest';
    this.refresh();
  }
  applied(id: number) {
    return this.appliedIds.includes(id) || !!this.openings?.applied.includes(id);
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
  async companyDetails(
    id: number,
    view?: 'openings' | 'feedback',
    position: Position = { page: 0, size: 10 },
  ) {
    const request = ++this.drawerRequest;
    if (!view) {
      this.company = undefined;
      this.openings = this.feedback = undefined;
      this.openingSize = this.reviewSize = 10;
      this.show('Company profile');
    }
    this.drawerLoading.set(true);
    this.error.set('');
    try {
      const params = { ...position, company: id };
      const [jobs, reviews] = await Promise.all([
        view === 'feedback'
          ? undefined
          : this.api.page<Results<Job>>('openings', { ...params, summary: !view }),
        view === 'openings' ? undefined : this.api.page<Results<Review>>('feedback', params),
      ]);
      if (request !== this.drawerRequest || this.mode !== 'Company profile') return;
      if (jobs) {
        this.openings = jobs;
        this.openingSize = position.size;
        this.company = jobs.company ?? this.company;
      }
      if (reviews) {
        this.feedback = reviews;
        this.reviewSize = position.size;
      }
    } catch (err) {
      if (request === this.drawerRequest && this.mode === 'Company profile') this.fail(err);
    } finally {
      if (request === this.drawerRequest) this.drawerLoading.set(false);
    }
  }
  reviewForm(company: Company, r?: Review) {
    this.company = company;
    this.review = r;
    this.show(r ? 'Edit review' : 'Write review', { rating: 5, ...r });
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
      this.openings = undefined;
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
