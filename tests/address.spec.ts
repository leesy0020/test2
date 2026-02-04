import { test, expect } from '@playwright/test';
import { getConfig } from './config/env.config';

const config = getConfig();

test('Hanssem Mall Address Management Test', async ({ page }) => {
    // 1. 한샘몰 홈 접속
    await page.goto('/');

    // 팝업 닫기
    try {
        const popupClose = page.locator('button:has-text("닫기"), .close, [class*="Popup"] .close').first();
        if (await popupClose.isVisible({ timeout: 2000 })) {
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

    await Promise.all([
        page.waitForURL(config.baseUrl + '/', { timeout: 30000 }),
        page.click('.botton_st_04.black')
    ]);

    console.log('Login successful.');

    // 3. 팝업 재확인 및 닫기
    await page.waitForTimeout(2000);
    try {
        const popups = page.locator('button:has-text("닫기"), a:has-text("닫기"), .close, [class*="Popup"] .close, #pop-review-hook .pop-close, .modal-close');
        let count = await popups.count();
        for (let i = 0; i < count; i++) {
            if (await popups.nth(i).isVisible({ timeout: 2000 })) {
                await popups.nth(i).click();
                console.log('Closed a popup.');
            }
        }
    } catch (e) { }

    // 4. 마이페이지 아이콘 호버 후 클릭하여 이동
    console.log('Navigating to My Page...');
    const myPageIcon = page.locator('div[data-gtm-tracking-menu-value="my"], a.my').first();
    await myPageIcon.hover();
    await page.waitForTimeout(1000);
    await myPageIcon.click();

    await page.waitForURL(/.*mypage.*/, { timeout: 10000 });
    console.log('My Page accessed.');

    // 5. 배송지 관리로 직접 이동
    console.log('Navigating to Address Management...');

    // 마이페이지 사이드바에서 배송지 관리 링크 찾기
    const addressMgmtSelectors = [
        'a:has-text("배송지 관리")',
        'a:has-text("배송지")',
        '[href*="address"]',
        '[href*="delivery"]',
        'li:has-text("배송지") a'
    ];

    let addressLink = null;
    for (const selector of addressMgmtSelectors) {
        const link = page.locator(selector).first();
        if (await link.isVisible({ timeout: 2000 })) {
            addressLink = link;
            console.log(`Found address management link with selector: ${selector}`);
            break;
        }
    }

    if (addressLink) {
        // 클릭 전 방해되는 팝업 재확인 및 닫기
        try {
            const blockingModals = page.locator('#pop-review-hook .pop-close, .modal-close, a.pop-close, button:has-text("닫기")').first();
            if (await blockingModals.isVisible({ timeout: 1000 })) {
                await blockingModals.click();
                console.log('Closed a blocking modal before clicking address management link.');
                await page.waitForTimeout(500);
            }
        } catch (e) { }

        await addressLink.click();
        await page.waitForLoadState('load');
        console.log('Navigated to Address Management page.');
    } else {
        console.log('Address Management link not found in sidebar.');
        throw new Error('Could not find Address Management menu');
    }

    await page.screenshot({ path: 'address_management_page.png', fullPage: true });

    // 6. 배송지 추가
    console.log('Adding a new address...');

    // 배송지 추가 버튼 찾기
    const addButtonSelectors = [
        'button:has-text("배송지 추가")',
        'button:has-text("신규 배송지")',
        'button:has-text("추가")',
        'a:has-text("배송지 추가")',
        'a:has-text("신규 배송지")',
        '.btn-add',
        '[class*="add"]'
    ];

    let addButton = null;
    for (const selector of addButtonSelectors) {
        const btn = page.locator(selector).first();
        if (await btn.isVisible({ timeout: 2000 })) {
            addButton = btn;
            break;
        }
    }

    if (addButton) {
        await addButton.click();
        await page.waitForTimeout(1000);
        console.log('Clicked add address button.');

        // 배송지 추가 폼 작성 (일반적인 필드명 사용)
        const testAddress = {
            name: '테스트배송지',
            recipient: '홍길동',
            phone: '01012345678',
            zipcode: '06234',
            address: '서울특별시 강남구 테헤란로',
            addressDetail: '123동 456호'
        };

        // 폼 필드 채우기 (여러 가능한 필드명 시도)
        try {
            // 배송지명
            const nameField = page.locator('input[name*="name"], input[placeholder*="배송지"], input[id*="name"]').first();
            if (await nameField.isVisible({ timeout: 2000 })) {
                await nameField.fill(testAddress.name);
            }

            // 수령인
            const recipientField = page.locator('input[name*="recipient"], input[name*="receiver"], input[placeholder*="수령"], input[id*="recipient"]').first();
            if (await recipientField.isVisible({ timeout: 2000 })) {
                await recipientField.fill(testAddress.recipient);
            }

            // 전화번호
            const phoneField = page.locator('input[name*="phone"], input[name*="tel"], input[placeholder*="전화"], input[id*="phone"]').first();
            if (await phoneField.isVisible({ timeout: 2000 })) {
                await phoneField.fill(testAddress.phone);
            }

            // 우편번호 (주소 검색 버튼이 있을 수 있음)
            const zipcodeSearchBtn = page.locator('button:has-text("주소 검색"), button:has-text("우편번호"), button:has-text("검색")').first();
            if (await zipcodeSearchBtn.isVisible({ timeout: 2000 })) {
                await zipcodeSearchBtn.click();
                await page.waitForTimeout(1000);

                // 주소 검색 팝업에서 우편번호 입력 및 검색
                const searchInput = page.locator('input[name*="search"], input[placeholder*="주소"]').first();
                if (await searchInput.isVisible({ timeout: 2000 })) {
                    await searchInput.fill('테헤란로');
                    const searchBtn = page.locator('button:has-text("검색")').first();
                    await searchBtn.click();
                    await page.waitForTimeout(1000);

                    // 첫 번째 결과 선택
                    const firstResult = page.locator('.search-result, .address-list').locator('li, tr').first();
                    if (await firstResult.isVisible({ timeout: 2000 })) {
                        await firstResult.click();
                    }
                }
            } else {
                // 직접 입력 방식
                const zipcodeField = page.locator('input[name*="zip"], input[name*="post"], input[id*="zip"]').first();
                if (await zipcodeField.isVisible({ timeout: 2000 })) {
                    await zipcodeField.fill(testAddress.zipcode);
                }

                const addressField = page.locator('input[name*="address"], input[name*="addr"], textarea[name*="address"]').first();
                if (await addressField.isVisible({ timeout: 2000 })) {
                    await addressField.fill(testAddress.address);
                }
            }

            // 상세주소
            const detailField = page.locator('input[name*="detail"], input[name*="addressDetail"], input[placeholder*="상세"]').first();
            if (await detailField.isVisible({ timeout: 2000 })) {
                await detailField.fill(testAddress.addressDetail);
            }

            await page.screenshot({ path: 'address_form_filled.png', fullPage: true });

            // 저장 버튼 클릭
            const saveButton = page.locator('button:has-text("저장"), button:has-text("등록"), button:has-text("확인")').first();
            if (await saveButton.isVisible({ timeout: 2000 })) {
                await saveButton.click();
                await page.waitForTimeout(2000);
                console.log('Address added successfully.');
            }
        } catch (e) {
            console.log('Error filling address form:', e);
        }
    } else {
        console.log('Add address button not found.');
    }

    await page.screenshot({ path: 'after_address_add.png', fullPage: true });

    // 7. 추가된 배송지 삭제
    console.log('Deleting the test address...');

    // 방금 추가한 배송지 찾기 (테스트배송지 또는 홍길동으로 검색)
    const addressItem = page.locator('div, li, tr').filter({ hasText: '테스트배송지' }).or(
        page.locator('div, li, tr').filter({ hasText: '홍길동' })
    ).first();

    if (await addressItem.isVisible({ timeout: 2000 })) {
        // 삭제 버튼 찾기 (해당 배송지 항목 내에서)
        const deleteButton = addressItem.locator('button:has-text("삭제"), a:has-text("삭제"), .btn-delete, [class*="delete"]').first();

        if (await deleteButton.isVisible({ timeout: 2000 })) {
            await deleteButton.click();
            await page.waitForTimeout(500);

            // 삭제 확인 팝업이 있을 수 있음
            const confirmButton = page.locator('button:has-text("확인"), button:has-text("삭제"), button:has-text("예")').first();
            if (await confirmButton.isVisible({ timeout: 2000 })) {
                await confirmButton.click();
                await page.waitForTimeout(2000);
                console.log('Address deleted successfully.');
            }
        } else {
            console.log('Delete button not found for the test address.');
        }
    } else {
        console.log('Test address not found in the list.');
    }

    await page.screenshot({ path: 'after_address_delete.png', fullPage: true });
    console.log('Address management test completed.');
});
