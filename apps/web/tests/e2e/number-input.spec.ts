import { test, expect, type Locator } from '@playwright/test';

// Requirement: a number field must keep the user's in-progress text. Writing the
// parsed number back mid-typing turns "-0.5" into "0.5" and "007" into "7".
test.describe('Number inputs keep what the user types', () => {
  let input: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/structuring/model-1');
    input = page.locator('input[type="number"]').first();
    await expect(input).not.toHaveValue('');
    await input.fill('');
  });

  test('replacing the first digit keeps the trailing zeros', async () => {
    await input.pressSequentially('500000');
    await input.press('Home');
    await input.press('Delete');
    await input.pressSequentially('3');
    await expect(input).toHaveValue('300000');
  });

  for (const typed of ['-0.5', '007', '1e3']) {
    test(`typing ${typed} is left as typed`, async () => {
      await input.pressSequentially(typed);
      await expect(input).toHaveValue(typed);
    });
  }
});
