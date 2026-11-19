import { expect, test } from '@playwright/test';

test('buyer1 can login, add a product with variant, checkout with Cash on Delivery, and see the new order', async ({
  page,
}) => {
  // 1. Login as buyer1
  await page.goto('/login');
  await page.fill('input[type="email"]', 'buyer1@jaz.store');
  await page.fill('input[type="password"]', 'Buyer123!');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('http://localhost:3000/');

  // 2. Open a product and choose a variant
  await page.goto('/products');
  await page.waitForLoadState('networkidle');

  const firstProductLink = page.locator('a[href^="/products/"]').first();
  await expect(firstProductLink).toBeVisible();
  await firstProductLink.click();

  const variantRadios = page.locator('input[type="radio"]');
  if ((await variantRadios.count()) > 0) {
    await variantRadios.first().click();
  }

  // 3. Add to cart
  const addToCartBtn = page.locator('button:has-text("Add to cart")');
  await expect(addToCartBtn).toBeVisible();
  await addToCartBtn.click();

  // 4. Checkout with Cash on Delivery
  await page.click('text=Proceed to Checkout');
  await page.waitForURL('**/checkout');

  const codOption = page
    .locator('input[type="radio"]')
    .filter({ hasText: /COD|Cash on Delivery/i });
  if ((await codOption.count()) > 0) {
    await codOption.first().check();
  }

  const placeOrderBtn = page
    .locator(
      'button:has-text("Place Order"), button:has-text("Confirm Order"), button:has-text("Pay")',
    )
    .first();
  await expect(placeOrderBtn).toBeVisible();
  await placeOrderBtn.click();

  // 5. Verify the new order appears in /orders
  await page.waitForURL('**/orders');
  await page.waitForLoadState('networkidle');

  const orderRows = page.locator('tbody tr');
  await expect(orderRows.first()).toBeVisible();
  const orderNumber = await orderRows.first().locator('td').first().textContent();
  expect(orderNumber).toMatch(/JZ-/);
});
