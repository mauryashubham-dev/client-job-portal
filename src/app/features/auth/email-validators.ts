import { Validators } from '@angular/forms';

export const emailValidators = [
  Validators.required,
  Validators.email,
  // Angular accepts single-label hosts. Require a domain extension as well.
  Validators.pattern(/\.(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i),
];
