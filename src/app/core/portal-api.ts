import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfig } from './config';

export interface Account {
  id: number;
  name: string;
  email: string;
  role: string;
  disabled: boolean;
  skills: string;
  experience: string;
  companyId: number;
  resumeAvailable: boolean;
}
export interface Company {
  id: number;
  name: string;
  industry: string;
  location: string;
  description: string;
  rating: number;
  openJobCount: number;
  reviewCount: number;
  logoUrl: string;
}
export interface Job {
  salary?: { display: string };
  id: number;
  title: string;
  description: string;
  location: string;
  jobType: string;
  employmentType: string;
  minSalary: string;
  maxSalary: string;
  experience: { minYears: number; maxYears: number; label: string };
  skills: string[];
  postedAt: string;
  closed: boolean;
  company?: Company;
}
export interface Review {
  id: number;
  company: Company;
  title: string;
  description: string;
  rating: number;
  authorId: number;
  createdAt: string;
  pros: string;
  cons: string;
}
export interface Submission {
  id: number;
  jobId: number;
  title: string;
  companyName: string;
  letter: string;
  name: string;
  email: string;
  skills: string;
  experience: string;
  status: string;
  createdAt: string;
}
export interface Notice {
  id: number;
  createdAt: string;
  message: string;
  seen: boolean;
}
@Injectable({ providedIn: 'root' })
export class PortalApi {
  private http = inject(HttpClient);
  private base = inject(AppConfig).apiUrl;
  get<T>(path: string) {
    return firstValueFrom(this.http.get<T>(this.base + path));
  }
  async list<T>(path: string) {
    return (await this.get<{ data: T[] }>(path)).data;
  }
  write(method: string, path: string, body: unknown) {
    return firstValueFrom(this.http.request(method, this.base + path, { body }));
  }
  async download(path: string) {
    const file = await firstValueFrom(this.http.get(this.base + path, { responseType: 'blob' }));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'resume.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
}
