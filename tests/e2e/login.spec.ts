import { expect, test } from '@playwright/test'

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
