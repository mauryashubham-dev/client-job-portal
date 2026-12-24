import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { AuthApi, authErrorMessage } from '@core/auth-api';
import { Auth } from '@core/auth';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { emailValidators } from '../email-validators';

@Component({
  selector: 'app-login',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private authApi = inject(AuthApi);
  private auth = inject(Auth);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  formData = this.fb.nonNullable.group({
    email: ['', emailValidators],
    password: ['', Validators.required],
  });

  loading = signal(false);

  submit() {
    if (this.formData.invalid) {
      this.formData.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.authApi.login(this.formData.getRawValue()).subscribe({
      next: (res) => {
        this.auth.login({...res,email:this.formData.getRawValue().email});
        this.router.navigateByUrl(res.role==='ADMIN'?'/users':res.role==='COMPANY'?'/company/dashboard':'/jobs');
      },
      error: (err) => {
        this.showError(authErrorMessage('login', err));
        this.loading.set(false);
      },
      complete: () => {
        this.loading.set(false);
      },
    });
  }

  goToRegistration() {
    this.router.navigate(['/signup']);
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Close', {
      duration: 4000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: ['error-snackbar'],
    });
  }
}
