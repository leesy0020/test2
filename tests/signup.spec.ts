import { test, expect } from '@playwright/test';

test('Hanssem Mall User Registration Flow Test', async ({ page }) => {
    // 1. 한샘몰 홈 접속
    await page.goto('https://stg-store.hanssem.com');

    // 팝업 닫기 (있을 경우)
    try {
        const popupClose = page.locator('button:has-text("닫기"), .close, [class*="Popup"] .close').first();
        if (await popupClose.isVisible()) {
            await popupClose.click();
        }
    } catch (e) {
        // 팝업 무시
    }

    // 2. 로그인 페이지 또는 회원가입 약관 페이지로 이동
    try {
        await page.goto('https://stg-store.hanssem.com/member/login');
        // 로그인 페이지 내 팝업 닫기 시도
        const loginPopupClose = page.locator('button:has-text("닫기"), .close').first();
        if (await loginPopupClose.isVisible()) {
            await loginPopupClose.click();
        }

        // 3. 회원가입 버튼 클릭 시도 (직접 이동 대비 로직)
        const signupButton = page.locator('a:has-text("회원가입")').first();
        if (await signupButton.isVisible()) {
            await signupButton.click({ force: true });
        } else {
            console.log('Signup button not visible, navigating directly to agreement page.');
            await page.goto('https://stagemall.hanssem.com/member/signup/agree.do');
        }
    } catch (e) {
        console.log('Error during navigation, attempting direct agreement page access.');
        await page.goto('https://stagemall.hanssem.com/member/signup/agree.do');
    }

    // 4. 약관 동의 페이지 (agree.do) 이동 대기
    try {
        await page.waitForURL(/.*member\/signup\/agree\.do/, { timeout: 10000 });
    } catch (e) {
        console.log('Final fallback to direct URL.');
        await page.goto('https://stagemall.hanssem.com/member/signup/agree.do');
    }

    // 전체 동의 체크
    const allCheck = page.locator('#all-check');
    await allCheck.check();

    // 동의하고 가입하기 버튼 클릭
    const nextButton = page.locator('#btnSignup');
    await nextButton.click();

    // 5. 정보 입력 페이지 (form.do)
    await expect(page).toHaveURL(/.*member\/signup\/form\.do/);

    // 테스트 데이터 생성
    const testId = `testuser1@naver.com`;
    const testPw = 'Test1234!';

    // 이메일(ID) 입력
    await page.fill('#custID', testId);

    // 비밀번호 입력
    await page.fill('#passwd', testPw);
    await page.fill('#rePasswd', testPw);

    // 주소 검색 버튼 존재 확인 (실제 주소 입력은 검색 팝업이 필요하므로 버튼 확인 위주로 진행)
    const addrSearchBtn = page.locator('.btn-addr').first();
    await expect(addrSearchBtn).toBeVisible();

    // 우편번호 및 주소 필드는 보통 읽기 전용이므로 클릭 가능 여부 등만 확인
    await expect(page.locator('input#zipNo').first()).toBeVisible();
    await expect(page.locator('input#zipNoAddr').first()).toBeVisible();

    // 6. 가입 완료 버튼 클릭 시도 및 수동 개입을 위한 일시 정지
    const submitButton = page.locator('#btnSubmit');
    await expect(submitButton).toBeVisible();

    console.log('--- TEST PAUSED ---');
    console.log('가입 양식이 모두 채워졌습니다. 이제 브라우저에서 본인인증을 직접 진행해 주세요.');

    // 사용자가 직접 본인인증을 진행할 수 있도록 일시 정지 (Playwright Inspector)
    await page.pause();

    // 사용자가 Inspector에서 'Resume'을 누르면 아래 단계가 실행될 수 있습니다.
    // await submitButton.click();
    // await page.waitForTimeout(3000);
    // await page.screenshot({ path: 'signup_manual_complete.png', fullPage: true });

    console.log('Manual intervention phase finished.');
});
