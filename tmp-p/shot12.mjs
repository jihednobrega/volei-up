import { chromium } from '@playwright/test'

const base = 'http://localhost:3002'
const out = 'C:\\Users\\Jihed\\AppData\\Local\\Temp\\claude\\c--Users-Jihed-Documents-dev-Portfolio-up\\b1aafbad-cebd-45c4-8c41-f113396b0b0d\\scratchpad'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
await page.goto(`${base}/login`, { waitUntil: 'networkidle' })
await page.getByTestId('signin-form-email-input').waitFor({ timeout: 30000 })
await page.getByTestId('signin-form-email-input').fill('sweep-owner@qa.local')
await page.getByTestId('signin-form-password-input').fill('VarreduraQA2026!')
await page.getByTestId('signin-form-submit-button').click()
await page.waitForURL(`${base}/`, { timeout: 20000 })
await page.goto(`${base}/classes`, { waitUntil: 'networkidle' })
await page.getByTestId('class-management-new-button').click()
await page.waitForTimeout(500)
await page.screenshot({ path: `${out}/nova-turma-modal2.png` })
await browser.close()
console.log('done')
