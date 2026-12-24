import { AsyncPipe } from '@angular/common';
import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { map, timer } from 'rxjs';

@Component({
  selector: 'app-loader',
  imports: [AsyncPipe],
  template: `
    <div role="status" aria-atomic="true" [class.rows]="rows()">
      @if (rows()) {
        @for (row of [1, 2, 3]; track row) {
          <div class="placeholder" aria-hidden="true"></div>
        }
      } @else {
        <div class="loader-mark" aria-hidden="true">Q</div>
      }
      <strong>{{ message() }}</strong>
      @if (slow | async) {
        <span>This is taking a little longer than usual.</span>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    [role=status] {
      display: grid;
      justify-items: center;
      align-content: center;
      min-height: max(180px, calc(100dvh - 250px));
      text-align: center;
      gap: 8px;
    }
    .loader-mark {
      position: relative;
      margin: 10px 0 18px;
      width: 40px;
      border-radius: 12px;
      background: var(--mark);
      color: white;
      font: 700 25px/40px Inter, sans-serif;
    }
    .loader-mark::before {
      content: '';
      position: absolute;
      inset: -10px;
      border: 2px solid #fce1e4;
      border-top-color: var(--mark);
      border-radius: 50%;
      animation: loader-spin 1s linear infinite;
    }
    strong { font-size: 14px; font-weight: 500; }
    span { color: #666; }
    .rows { min-height: 0; margin-top: 24px; gap: 16px; }
    .placeholder {
      width: 100%;
      height: 56px;
      border-bottom: 1px solid var(--line);
      background:
        linear-gradient(#eee 0 0) left 4px / 42% 12px no-repeat,
        linear-gradient(#eee 0 0) left 28px / 60% 10px no-repeat,
        linear-gradient(#eee 0 0) right center / 18% 28px no-repeat;
      animation: pulse 900ms ease-in-out infinite alternate;
    }
    @keyframes pulse { to { opacity: .45; } }
    @media (prefers-reduced-motion: reduce) {
      .loader-mark::before, .placeholder { animation: none; }
    }
  `,
})
export class Loader {
  message = input.required<string>();
  rows = input(false);
  readonly slow = timer(8000).pipe(map(() => true));
}
