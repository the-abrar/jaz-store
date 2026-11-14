import { test, expect } from '@playwright/test';

test('buyer1 can login, add product with variant, checkout with COD, and see order', async ({ page }) => {
  // Step 1: Login as buyer1
  await page.goto('/login');
  await page.fill('input[type="email"]', 'buyer1@jaz.store');
  await page.fill('input[type="password"]', 'Buyer123!');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/');
  await expect(page).toHaveURL('http://localhost:3000/');

  // Step 2: Go to a product page and add to cart
  await page.goto('/products');
  await page.waitForLoadState('networkidle');

  // Find the first product and click it
  const firstProductLink = page.locator('a[href^="/products/"]').first();
  await expect(firstProductLink).toBeVisible();
  const productUrl = await firstProductLink.getAttribute('href');
  await firstProductLink.click();
  await page.waitForURL(`**${productUrl}`);

  // Check if there are variants to select
  const variantRadios = page.locator('input[type="radio"]');
  const variantCount = await variantRadios.count();
  if (variantCount > 0) {
    // Select the first variant option for each variant group
    await variantRadios.first().click();
  }

  // Add to cart
  const addToCartBtn = page.locator('button:has-text("Add to cart")');
  await expect(addToCartBtn).toBeVisible();
  await addToCartBtn.click();

  // Step 3: Proceed to checkout
  await page.click('text=Proceed to Checkout');
  await page.waitForURL('**/checkout');

  // Step 4: Select COD and place order
  const codOption = page.locator('input[type="radio"]').filter({ hasText: /COD|Cash on Delivery/i });
  if (await codOption.count() > 0) {
    await codOption.first().check();
  }

  const placeOrderBtn = page.locator('button:has-text("Place Order"), button:has-text("Confirm Order"), button:has-text("Pay")').first();
  await expect(placeOrderBtn).toBeVisible();
  await placeOrderBtn.click();

  // Step 5: Verify order is visible on orders page
  await page.waitForURL('**/orders');
  await page.waitForLoadState('networkidle');

  // Should see at least one order
  const orderRows = page.locator('tbody tr');
  await expect(orderRows.first()).toBeVisible();
  const orderNumber = await orderRows.first().locator('td').first().textContent();
  expect(orderNumber).toMatch(/JZ-/);
});
