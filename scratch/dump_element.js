const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('http://localhost:3000');
  
  // Take a screenshot of the page
  await page.screenshot({ path: 'scratch/screenshot_cart.png' });
  console.log('Screenshot saved to scratch/screenshot_cart.png');
  
  await browser.close();
})();
