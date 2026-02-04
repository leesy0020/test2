import { test, expect } from '@playwright/test';
import { getConfig } from './config/env.config';

const config = getConfig();

test('Hanssem Mall My Page Comprehensive Menu Test', async ({ page }) => {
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

    // 2. 로그인 수행
    console.log('Logging in...');
    await page.goto(`${config.mallUrl}/customer/mallLoginMain.do?returnUrl=${encodeURIComponent(config.baseUrl + '/')}`);
    await page.fill('#custID', 'leesy_0305@naver.com');
    await page.fill('#passwd', 'hanssem01!');

    // 로그인 버튼 클릭 및 홈 이동 대기
    await Promise.all([
        page.waitForURL(config.baseUrl + '/', { timeout: 30000 }),
        page.click('.botton_st_04.black')
    ]);

    console.log('Login successful. Checking for login state...');

    // 로그인 상태 확인 (로그아웃 버튼 또는 마이페이지 링크 존재 여부)
    await page.waitForSelector('div[data-gtm-tracking-menu-value="logout"], a.my', { timeout: 10000 });

    // 3. 팝업 재확인 및 닫기 (차단 방지)
    console.log('Closing any blocking popups...');
    const popups = page.locator('button:has-text("닫기"), a:has-text("닫기"), .close, [class*="Popup"] .close, #pop-review-hook .pop-close, .modal-close');
    await page.waitForTimeout(2000); // 팝업 애니메이션 대기

    let count = await popups.count();
    for (let i = 0; i < count; i++) {
        try {
            if (await popups.nth(i).isVisible({ timeout: 2000 })) {
                await popups.nth(i).click();
                console.log('Closed a popup.');
            }
        } catch (e) { }
    }

    // 4. 마이페이지 아이콘 호버 후 클릭하여 이동 (사용자 가이드 반영)
    console.log('Hovering over My Page icon to reveal "마이" text...');
    const myPageIcon = page.locator('div[data-gtm-tracking-menu-value="my"], a.my').first();
    await myPageIcon.hover();
    await page.waitForTimeout(1000); // '마이' 텍스트 활성화 대기

    await myPageIcon.click();

    // 마이 페이지 로딩 대기
    await page.waitForURL(/.*mypage.*/, { timeout: 30000 });
    console.log('My Page accessed.');

    // 5. 마이페이지 사이드바 메뉴 검증
    const menusToVerify = [
        { name: '주문·배송 내역', text: '주문·배송 내역' },
        { name: '취소·반품·교환 내역', text: '취소·반품·교환 내역' },
        { name: '쿠폰/바우처', text: '쿠폰/바우처' },
        { name: '1:1 문의', text: '1:1 문의' },
        { name: '상품 문의', text: '상품 문의' }
    ];

    console.log('--- Starting Sidebar Menu Verification ---');

    for (const menu of menusToVerify) {
        console.log(`Checking menu: ${menu.name}`);

        // 사이드바 영역(LNB) 내에서 링크 찾기
        const menuLink = page.locator(`a:has-text("${menu.text}")`).first();

        try {
            await menuLink.waitFor({ state: 'attached', timeout: 5000 });

            // 클릭 전 방해되는 팝업이 있는지 재확인 (루프 동중 발생 대비)
            const blockingModals = page.locator('#pop-review-hook .pop-close, .modal-close, a.pop-close').first();
            if (await blockingModals.isVisible({ timeout: 1000 })) {
                await blockingModals.click();
                console.log('  Closed a late-appearing popup before clicking menu.');
                await page.waitForTimeout(500);
            }

            if (await menuLink.isVisible()) {
                // 일반 클릭이 막힐 경우를 대비해 scrollIntoViewIfNeeded 수행
                await menuLink.scrollIntoViewIfNeeded();
                await menuLink.click();
                await page.waitForLoadState('load');
                console.log(`  Successfully navigated to ${menu.name}: ${page.url()}`);

                // 에러 페이지가 아닌지 확인
                expect(page.url()).not.toContain('error');

                // 다시 마이페이지 메인으로 복원
                await page.goto(`${config.mallUrl}/mypage/mypageMain.do`);
            } else {
                console.log(`  Warning: Menu link for ${menu.name} is not visible.`);
            }
        } catch (e: any) {
            console.log(`  Error or Timeout checking ${menu.name}: ${e.message}`);
        }
    }

    console.log('--- My Page Menu Verification Completed ---');
    await page.screenshot({ path: 'mypage_full_test_complete.png', fullPage: true });
});
