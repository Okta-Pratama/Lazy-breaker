import { describe, expect, it } from 'vitest';
import { buttonVariants } from './button';

describe('buttonVariants', () => {
  it('memakai satu bentuk dan satu ketebalan huruf di semua varian', () => {
    for (const variant of ['default', 'secondary', 'ghost', 'outline', 'destructive'] as const) {
      const classes = buttonVariants({ variant }).split(' ');
      expect(classes).toContain('rounded-md');
      expect(classes).toContain('font-medium');
    }
  });
});
