import { test, expect } from '@playwright/test';
import { getConfig } from './config/env.config';

const config = getConfig();

test('Hanssem Mall Login and Logout Test', async ({ page }) => {
    // 1. 한샘몰 홈 접속 (baseURL 사용)
    await page.goto('/');

    // 팝업 닫기
    try {
        const popupClose = page.locator('button:has-text("닫기"), .close, [class*="Popup"] .close').first();
        if (await popupClose.isVisible()) {
            await popupClose.click();
        }
    } catch (e) {
        // 팝업 무시
    }

    // 2. 로그인 페이지로 이동 및 로그인 실행
    console.log('Navigating to login page...');
    await page.goto(`${config.mallUrl}/customer/mallLoginMain.do?returnUrl=${encodeURIComponent(config.baseUrl + '/')}`, { waitUntil: 'load' });

    const userId = 'leesy_0305@naver.com';
    const userPw = 'hanssem01!';

    console.log(`Attempting login with ID: ${userId}`);
    await page.fill('#custID', userId);
    await page.fill('#passwd', userPw);
    await page.click('.botton_st_04.black'); // 로그인 버튼 클릭

    // 로그인 후 홈으로 이동 대기
    await page.waitForURL(config.baseUrl + '/');
    console.log('Login successful.');

    // 3. 로그아웃 수행
    console.log('Attempting logout...');

    // UI 기반 로그아웃 버튼 (GTM 트래킹 값 활용)
    const logoutBtn = page.locator('div[data-gtm-tracking-menu-value="logout"], a:has-text("로그아웃")').first();

    try {
        if (await logoutBtn.isVisible()) {
            await logoutBtn.click();
        } else {
            // 직접 URL 로그아웃 (Fallback)
            console.log('Logout button not visible via UI, using direct URL.');
            await page.goto(`${config.mallUrl}/customer/logout.do`);
        }
    } catch (e) {
        await page.goto(`${config.mallUrl}/customer/logout.do`);
    }

    // 최종적으로 홈 페이지로 이동하여 로그인 버튼이 보이는지 확인
    await page.goto('/');
    const loginBtn = page.locator('div[data-gtm-tracking-menu-value="login"], a:has-text("로그인")').first();
    await expect(loginBtn).toBeVisible({ timeout: 10000 });

    console.log('Login and Logout test completed successfully.');
    await page.screenshot({ path: 'login_logout_complete.png', fullPage: true });
});
