import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Register } from './register';

describe('Register', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Register]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('blocks incomplete addresses and clears the inline error after correction', async () => {
    const email = component.formData.controls.email;
    component.formData.patchValue({ password: 'test-password', name: 'Test User' });
    const button = fixture.nativeElement.querySelector('button[type="submit"]');
    email.markAsTouched();
    for (const value of ['user@host', 'user@@host.com', 'user@.com', 'a b@host.com', 'user@host.1']) {
      email.setValue(value);
      expect(email.invalid).toBe(true);
    }
    fixture.detectChanges();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Please enter a valid email address.');
    for (const value of ['user@gmail.com', 'user@outlook.com', 'hr+jobs@careers.company.co.in']) {
      email.setValue(value);
      expect(email.valid).toBe(true);
    }
    fixture.detectChanges();
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('Please enter a valid email address.');
  });
});
