import { expect, test } from '@playwright/test';

for (const {version, prefix} of [{version:'n',prefix:'nani'}, {version:'h',prefix:'hanlin'}]) {
  test(`首頁 ${version}：二年級各學期保留 12 張正確課卡且不重複`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
    await page.goto('./#/');
    const picker = page.locator(`[data-testid="version-chip"][data-version="${version}"]`);
    await picker.click();
    await expect(picker).toHaveAttribute('aria-pressed', 'true');
    for (const [term, ab] of [['上','a'], ['下','b']]) {
      const heading = page.getByRole('heading', { name: `二年級${term}學期`, exact: true });
      await expect(heading).toHaveCount(1);
      const cards = heading.locator('..').getByTestId('lesson-card');
      const expected = Array.from({length:12}, (_,i) =>
        `${prefix}-g2-${ab}-l${String(i+1).padStart(2,'0')}`);
      await expect(cards).toHaveCount(expected.length);
      expect(await cards.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-lesson')))).toEqual(expected);
    }
    await page.reload();
    await expect(picker).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { name: '二年級上學期', exact: true })).toHaveCount(1);
    await expect(page.getByTestId('lesson-card').and(page.locator(`[data-lesson="${prefix}-g2-a-l01"]`))).toBeEnabled();
  });
}
