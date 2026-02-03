import { test, expect } from '@playwright/test';

test('Hanssem Mall Furniture Page Navigation and Image Spacing Check', async ({ page }) => {
    // 1. Hanssem Mall 스테이징 페이지 접속 (직접 이동)
    console.log('Navigating to /furnishing...');
    await page.goto('https://stg-store.hanssem.com/furnishing', { waitUntil: 'load' });

    console.log('Current URL:', page.url());
    console.log('Page Title:', await page.title());

    // 팝업이 있다면 무시하고 진행하기 위해 짧게 대기
    await page.waitForTimeout(2000);

    // 상품 리스트까지 스크롤 (이미지 로딩 유도)
    console.log('Scrolling down to load products...');
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(3000);

    // 특정 상품 이미지 셀렉터 시도
    const productImageSelector = 'img[class*="ProductUnit__Image"]';

    // 요소가 보일 때까지 대기
    try {
        await page.waitForSelector(productImageSelector, { state: 'visible', timeout: 10000 });
        console.log('Product images found.');
    } catch (e) {
        console.log('Specific product image selector not found, using generic img.');
    }

    const productImages = page.locator(productImageSelector).or(page.locator('img[alt]'));
    const count = await productImages.count();
    console.log(`Found ${count} candidate images.`);

    const bboxes = [];
    for (let i = 0; i < Math.min(count, 12); i++) {
        const box = await productImages.nth(i).boundingBox();
        // 크기가 적당한 이미지만 체크 (실제 보이는 상품 이미지 위주)
        if (box && box.height > 100 && box.width > 100 && box.y >= 0) {
            bboxes.push(box);
        }
    }

    console.log(`Checking ${bboxes.length} significant images for overlaps.`);

    // 겹침 확인 및 간격 로그 출력
    for (let i = 0; i < bboxes.length; i++) {
        for (let j = i + 1; j < bboxes.length; j++) {
            const b1 = bboxes[i];
            const b2 = bboxes[j];

            const isOverlapping = !(
                b1.x + b1.width <= b2.x ||
                b2.x + b2.width <= b1.x ||
                b1.y + b1.height <= b2.y ||
                b2.y + b2.height <= b1.y
            );

            if (isOverlapping) {
                console.warn(`[Potential Issue] Image at (${b1.x}, ${b1.y}) overlaps with image at (${b2.x}, ${b2.y})`);
            }
        }
    }

    // 추가적으로 스크린샷 캡처
    await page.screenshot({ path: 'furnishing_page.png', fullPage: false });
});
