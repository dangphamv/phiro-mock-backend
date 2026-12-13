import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Automated WCAG 2.1 AA checks on every page, at every viewport.
const pages = [
  { name: 'catalog', path: '/', ready: 'Products' },
  { name: 'product', path: '/products/ast_00042', ready: 'Stella' },
  { name: 'jobs', path: '/jobs', ready: 'Render jobs' },
]

for (const p of pages) {
  test(`${p.name} page has no detectable accessibility violations`, async ({ page }) => {
    await page.goto(p.path)
    await expect(page.getByText(p.ready).first()).toBeVisible()
    await page.waitForTimeout(500)
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target}`)).toEqual([])
  })
}
