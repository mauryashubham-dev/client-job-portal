import { CommonModule } from '@angular/common';
import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { AuthApi, authErrorMessage } from '@core/auth-api';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { emailValidators } from '../email-validators';

@Component({
  selector: 'app-register',
  imports: [
    ReactiveFormsModule,
    CommonModule,
    MatCardModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
  ],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './register.scss',
})
export class Register {
  private fb = inject(FormBuilder);
  private authApi = inject(AuthApi);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);

  formData = this.fb.nonNullable.group({
    name: ['', Validators.required],
    email: ['', emailValidators],
    password: ['', [Validators.required,Validators.minLength(8)]],
    role: ['USER', Validators.required],
  });

  loading = signal(false);

  submit(): void {
    if (this.formData.invalid) {
      this.formData.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.authApi.register(this.formData.getRawValue()).subscribe({
      next: () => {
        this.router.navigateByUrl('/login');
      },
      error: (err) => {
        this.showError(authErrorMessage('signup', err));
        this.loading.set(false);
      },
      complete: () => {
        this.loading.set(false);
      },
    });
  }

  goToLogin() {
    this.router.navigate(['/login']);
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
