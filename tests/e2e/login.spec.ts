import { expect, test } from '@playwright/test'

test('signed-out users are redirected from every protected route with the requested path preserved', async ({ page }) => {
  const protectedRoutes = [
    '/',
    '/settings',
    '/settings/appearance',
    '/people',
    '/people/new',
    '/people/00000000-0000-4000-8000-000000000001',
    '/people/00000000-0000-4000-8000-000000000001/edit',
    '/subscriptions',
    '/subscriptions/new',
    '/subscriptions/00000000-0000-4000-8000-000000000001',
    '/subscriptions/00000000-0000-4000-8000-000000000001/edit',
    '/tasks',
    '/tasks/new',
    '/tasks/00000000-0000-4000-8000-000000000001',
    '/tasks/00000000-0000-4000-8000-000000000001/edit',
    '/holidays',
    '/holidays/new',
    '/holidays/00000000-0000-4000-8000-000000000001/edit',
    '/templates',
    '/notifications',
    '/search?query=tea',
  ]

  for (const destination of protectedRoutes) {
    await page.goto(destination)

    await expect(page).toHaveURL(/\/login\?/)
    const loginUrl = new URL(page.url())
    expect(loginUrl.searchParams.get('next'), `redirect destination for ${destination}`).toBe(destination)
    await expect(page.getByRole('heading', { name: 'Welcome to RemindME' })).toBeVisible()
  }
})

test('public policy pages remain readable without horizontal overflow', async ({ page }) => {
  const policies = [
    { path: '/terms', title: 'Terms of Service' },
    { path: '/privacy', title: 'Privacy Policy' },
  ]

  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    for (const policy of policies) {
      await page.goto(policy.path)
      await expect(page.getByRole('heading', { level: 1, name: policy.title })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await expect(page.getByText('draft for review', { exact: false }).first()).toBeVisible()
    }
  }
})

test('login stays usable and contained at compact, tablet, and desktop widths', async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/login')

    await expect(page.getByRole('heading', { name: 'Welcome to RemindME' })).toBeVisible()
    await expect(page.getByLabel('Email address')).toHaveAccessibleName('Email address')
    await expect(page.getByRole('textbox', { name: 'Password' })).toHaveAccessibleName('Password')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
})

test('password visibility toggle works with a real browser control', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')

  const password = page.getByRole('textbox', { name: 'Password' })
  const showPassword = page.getByRole('button', { name: 'Show password' })

  await page.getByRole('textbox', { name: 'Email address' }).focus()
  await page.keyboard.press('Tab')
  await expect(password).toBeFocused()
  expect(await password.evaluate((input) => input.matches(':focus-visible'))).toBe(true)

  await expect(password).toHaveAttribute('type', 'password')
  await showPassword.click()
  await expect(page.getByRole('textbox', { name: 'Password' })).toHaveAttribute('type', 'text')
  await expect(page.getByRole('button', { name: 'Hide password' })).toBeVisible()
})

test('shared buttons spring their press scale back after outside release and snap with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')

  const showPassword = page.getByRole('button', { name: 'Show password' })
  const signIn = page.getByRole('button', { name: 'Sign in' })
  const password = page.getByRole('textbox', { name: 'Password' })
  const radius = () => showPassword.evaluate((button) => Number.parseFloat(getComputedStyle(button, '::after').borderTopLeftRadius))
  const iconScale = () => showPassword.evaluate((button) => Number.parseFloat(getComputedStyle(button).getPropertyValue('--m3-icon-button-press-scale')))
  const buttonScale = () => signIn.evaluate((button) => Number.parseFloat(getComputedStyle(button).getPropertyValue('--m3-button-press-scale')))
  const signInBox = await signIn.boundingBox()
  expect(signInBox).not.toBeNull()
  await page.mouse.move(signInBox!.x + signInBox!.width / 2, signInBox!.y + signInBox!.height / 2)
  await page.mouse.down()
  await expect.poll(buttonScale).toBeLessThan(0.98)
  await page.mouse.move(0, 0)
  await page.mouse.up()
  await expect.poll(buttonScale).toBeGreaterThan(0.999)

  const box = await showPassword.boundingBox()
  expect(box).not.toBeNull()

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await expect.poll(radius).toBeLessThan(12)
  await expect.poll(iconScale).toBeLessThan(0.96)
  await page.mouse.move(0, 0)
  await page.mouse.up()
  await expect.poll(radius).toBeGreaterThan(15)
  await expect.poll(iconScale).toBeGreaterThan(0.999)
  await expect(password).toHaveAttribute('type', 'password')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(radius).toBeGreaterThan(15)
  const updatedBox = await showPassword.boundingBox()
  expect(updatedBox).not.toBeNull()
  await page.mouse.move(updatedBox!.x + updatedBox!.width / 2, updatedBox!.y + updatedBox!.height / 2)
  await page.mouse.down()
  await expect.poll(radius).toBeLessThan(12)
  await expect.poll(iconScale).toBeLessThan(0.96)
  await page.mouse.move(0, 0)
  await page.mouse.up()
  await expect.poll(radius).toBeGreaterThan(15)
  await expect.poll(iconScale).toBeGreaterThan(0.999)
  await expect(password).toHaveAttribute('type', 'password')
})

test('login fields and keyboard focus remain visible in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')

  const email = page.getByRole('textbox', { name: 'Email address' })
  await page.keyboard.press('Tab')
  await expect(email).toBeFocused()

  const appearance = await email.evaluate((input) => {
    const field = input as HTMLInputElement
    const style = getComputedStyle(field)
    const label = field.labels?.[0]
    return {
      background: getComputedStyle(document.body).backgroundColor,
      text: getComputedStyle(document.body).color,
      fieldText: style.color,
      fieldBorder: style.borderTopColor,
      fieldOutlineWidth: style.outlineWidth,
      fieldOutlineStyle: style.outlineStyle,
      labelText: label ? getComputedStyle(label).color : '',
    }
  })

  expect(appearance.fieldBorder).not.toBe('rgba(0, 0, 0, 0)')
  expect(Number.parseFloat(appearance.fieldOutlineWidth)).toBeGreaterThanOrEqual(3)
  expect(appearance.fieldOutlineStyle).toBe('solid')
  expect(appearance.fieldText).not.toBe('rgba(0, 0, 0, 0)')
  expect(appearance.labelText).not.toBe('rgba(0, 0, 0, 0)')
  expect(appearance.background).not.toBe(appearance.text)
})

test('login remains reachable in compact landscape and RTL', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/login')

  await expect(page.getByRole('heading', { name: 'Welcome to RemindME' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.evaluate(() => { document.documentElement.dir = 'rtl' })
  await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send magic link' })).toBeVisible()
  expect(await page.locator('html').getAttribute('dir')).toBe('rtl')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.getByRole('textbox', { name: 'Email address' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('textbox', { name: 'Password' })).toBeFocused()
})
