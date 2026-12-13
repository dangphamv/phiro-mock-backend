import { expect, test } from '@playwright/test'

test.beforeEach(async ({ request }) => {
  const res = await request.get('/api/assets?limit=1').catch(() => null)
  test.skip(!res?.ok(), 'Backend is not running: start it with `docker compose up -d` in the repo root')
})

test('catalog shows ≥10 products, scrolls forever and searches by name', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.getByText('10,000 products')).toBeVisible()

  const cards = page.getByRole('list', { name: 'Products' }).getByRole('listitem')
  if (info.project.name === 'desktop') {
    const inView = await cards.evaluateAll((els) =>
      els.filter((el) => {
        const r = el.getBoundingClientRect()
        return r.top >= 0 && r.bottom <= window.innerHeight + 1
      }).length,
    )
    expect(inView).toBeGreaterThanOrEqual(10)
  }

  // Infinite scroll: reach past the first page (60) and check the DOM stays small (virtualized).
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, 4000)
    await page.waitForTimeout(400)
  }
  const lastPos = Number(await cards.last().getAttribute('aria-posinset'))
  expect(lastPos).toBeGreaterThan(60)
  expect(await cards.count()).toBeLessThan(120)

  await page.getByRole('searchbox', { name: /search products/i }).fill('canvas 004')
  await expect(page).toHaveURL(/\?q=canvas\+004/)
  await expect(cards.first()).toContainText(/canvas 004/i)
})

test('product page: 360° viewer turns, request a render, then cancel it on the jobs page', async ({ page }, info) => {
  await page.goto('/')
  await page.getByRole('list', { name: 'Products' }).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/products\/ast_\d{5}$/)

  const viewer = page.getByRole('application', { name: /rotated \d+°/ })
  await expect(page.getByRole('progressbar', { name: 'Loading 360° frames' })).toBeHidden({ timeout: 30_000 })
  await page.getByRole('button', { name: /pause/i }).click()
  await page.getByRole('slider', { name: /rotation angle/i }).fill('0')
  await expect(viewer).toHaveAccessibleName(/rotated 0°/)

  const box = (await viewer.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(viewer).not.toHaveAccessibleName(/rotated 0°/)
  await page.screenshot({ path: `test-results/product-${info.project.name}.png` })

  const button = page.getByRole('button', { name: 'Request render' })
  await button.click()
  await expect(page.getByText('Render request received')).toBeVisible()
  await expect(button).toBeEnabled()

  await page.getByRole('link', { name: 'Track it' }).click()
  await expect(page).toHaveURL(/\/jobs$/)
  const job = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Cancel' }) }).first()
  await expect(job.getByText(/Queued|In progress/)).toBeVisible()
  await expect(job.getByRole('progressbar')).toHaveAttribute('aria-valuenow', /[1-9]/, { timeout: 15_000 })

  await job.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText('Cancellation received')).toBeVisible()
  await page.screenshot({ path: `test-results/jobs-${info.project.name}.png` })

  // Finished jobs stay on screen after a reload.
  await page.reload()
  await expect(page.getByText('Cancelled').first()).toBeVisible()
})

test('render button stays disabled while a slow backend accepts the job', async ({ page }) => {
  // The mock API supports ?delay=<ms> on any /api request: make job creation slow.
  await page.route('**/api/jobs', (route) =>
    route.request().method() === 'POST' ? route.continue({ url: `${route.request().url()}?delay=1500` }) : route.continue(),
  )
  await page.goto('/products/ast_00007')
  await page.getByRole('button', { name: 'Request render' }).click()
  const pending = page.getByRole('button', { name: /sending request/i })
  await expect(pending).toBeDisabled()
  await expect(page.getByText('Render request received')).toBeVisible({ timeout: 5000 })
  await expect(page.getByRole('button', { name: 'Request render' })).toBeEnabled()
})

test('touch: double-tap zooms in, double-tap again resets', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'touch gestures')
  await page.goto('/products/ast_00001')
  await expect(page.getByRole('progressbar', { name: 'Loading 360° frames' })).toBeHidden({ timeout: 30_000 })
  const viewer = page.getByRole('application', { name: /rotated/ })
  const b = (await viewer.boundingBox())!
  const centre = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  const zoomBadge = page.getByTestId('viewer-readout')

  await page.touchscreen.tap(centre.x, centre.y)
  await page.waitForTimeout(80)
  await page.touchscreen.tap(centre.x, centre.y)
  await expect(zoomBadge).toContainText('2.5×')

  await page.touchscreen.tap(centre.x, centre.y)
  await page.waitForTimeout(80)
  await page.touchscreen.tap(centre.x, centre.y)
  await expect(zoomBadge).not.toContainText('×')
})
