import { Component, computed, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-pagination',
  template: `
    <div role="navigation" aria-label="Result pages">
      <span aria-live="polite"
        >Showing {{ total() ? page() * size() + 1 : 0 }}–{{ end() }} of {{ total() }}</span
      >
      <label
        >Rows per page
        <select
          [value]="size()"
          (change)="positionChange.emit({ page: 0, size: +rows.value })"
          #rows
        >
          @for (n of [10, 20, 50, 100]; track n) {
            <option [value]="n" [selected]="n === size()">{{ n }}</option>
          }
        </select>
      </label>
      <div>
        <button aria-label="Previous page" [disabled]="page() === 0" (click)="go(page() - 1)">
          ‹
        </button>
        @for (n of visible(); track $index) {
          @if (n === -1) {
            <span aria-hidden="true">…</span>
          } @else {
            <button
              [attr.aria-current]="page() === n ? 'page' : null"
              [attr.aria-label]="'Page ' + (n + 1)"
              (click)="go(n)"
            >
              {{ n + 1 }}
            </button>
          }
        }
        <button aria-label="Next page" [disabled]="end() >= total()" (click)="go(page() + 1)">
          ›
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: block;
      margin: 16px 0;
    }
    div,
    label {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin: 0;
    }
    [role] {
      gap: 12px;
    }
    [role] > span {
      margin-right: auto;
      font-weight: 500;
    }
    select,
    button {
      min-height: 36px;
      min-width: 34px;
      padding: 0 8px;
    }
    [aria-current] {
      background: var(--ink);
      color: white;
    }
    button[aria-current]:hover {
      background: black;
    }
    @media (max-width: 680px) {
      div {
        gap: 4px;
      }
      [role] {
        justify-content: space-between;
      }
      button {
        padding: 0 6px;
        min-width: 32px;
      }
    }
  `,
})
export class Pagination {
  total = input.required<number>();
  page = input.required<number>();
  size = input.required<number>();
  positionChange = output<{ page: number; size: number }>();
  end = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));
  visible = computed(() => {
    const last = Math.max(0, Math.ceil(this.total() / this.size()) - 1);
    const numbers: number[] = [];
    for (const n of new Set([0, this.page() - 1, this.page(), this.page() + 1, last])) {
      if (n < 0 || n > last) continue;
      if (n > (numbers.at(-1) ?? 0) + 1) numbers.push(-1);
      numbers.push(n);
    }
    return numbers;
  });
  go(page: number) {
    if (page !== this.page()) this.positionChange.emit({ page, size: this.size() });
  }
}
