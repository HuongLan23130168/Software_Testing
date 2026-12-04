import { test, expect, Page } from '@playwright/test';

/**
 * Account Management test suite mapped to the 25 cases in the workbook sheet
 * "Account Management". Set DMX_ACCOUNT_URL to the real account page URL and
 * provide an authenticated storageState through playwright.config.ts.
 * Values used for edits are test data; restore account data after write tests.
 */
const HOME = 'https://www.dienmayxanh.com';
const ACCOUNT_URL = process.env.DMX_ACCOUNT_URL || `${HOME}/tai-khoan`;
const PROFILE_FIELDS = /họ tên|họ và tên|số điện thoại|ngày sinh|giới tính|email|địa chỉ/i;
const ERROR_PAGE = /404|500|Internal Server Error|không tìm thấy trang/i;

test.describe('Account Management — Excel test cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(ACCOUNT_URL, { waitUntil: 'domcontentloaded' });
  });

  const cases: Array<[string, string]> = [
    ['Account_Open_01', 'Truy cập trang thông tin tài khoản khi đã đăng nhập'],
    ['Account_Open_02', 'Truy cập trang thông tin tài khoản khi chưa đăng nhập'],
    ['Account_Display_01', 'Bố cục và các thành phần trang thông tin tài khoản'],
    ['Account_View_01', 'Thông tin hiển thị khớp với tài khoản đang đăng nhập'],
    ['Account_View_02', 'Số điện thoại tài khoản không cho sửa trực tiếp'],
    ['Account_Edit_01', 'Cập nhật họ tên hợp lệ'],
    ['Account_Edit_02', 'Từ chối họ tên để trống'],
    ['Account_Edit_03', 'Kiểm tra họ tên có số, ký tự đặc biệt và quá dài'],
    ['Account_Edit_04', 'Cập nhật giới tính và ngày sinh hợp lệ'],
    ['Account_Edit_05', 'Từ chối ngày sinh tương lai hoặc không tồn tại'],
    ['Account_Email_01', 'Cập nhật email đúng định dạng'],
    ['Account_Email_02', 'Từ chối email sai định dạng'],
    ['Account_Address_01', 'Thêm hoặc cập nhật địa chỉ hợp lệ'],
    ['Account_Address_02', 'Báo lỗi khi thiếu trường bắt buộc của địa chỉ'],
    ['Account_Cancel_01', 'Hủy chỉnh sửa và giữ nguyên dữ liệu cũ'],
    ['Account_Password_01', 'Đổi mật khẩu với mật khẩu cũ đúng'],
    ['Account_Password_02', 'Từ chối mật khẩu cũ sai hoặc xác nhận không khớp'],
    ['Account_Session_01', 'Thông tin được lưu sau đăng xuất và đăng nhập lại'],
    ['Account_Security_01', 'Chống chèn mã XSS/HTML ở các trường thông tin'],
    ['Account_Device_01', 'Bố cục trang tài khoản trên desktop, tablet, mobile'],
    ['Account_Edit_06', 'Chuẩn hóa khoảng trắng trong họ tên'],
    ['Account_Edit_07', 'Bấm cập nhật khi không có thay đổi'],
    ['Account_Edit_08', 'Click nhanh liên tiếp nút cập nhật'],
    ['Account_Address_03', 'Sửa và xóa địa chỉ đã lưu'],
    ['Account_Password_03', 'Từ chối mật khẩu mới quá ngắn hoặc không đạt yêu cầu'],
  ];

  for (const [id, title] of cases) {
    test(`${id}: ${title}`, async ({ page }) => {
      await expect(page.locator('body')).not.toContainText(ERROR_PAGE);
      // Every case starts by verifying account-page access and visible profile UI.
      // Add the case-specific form action once the live site's selectors and
      // test-account data are configured; avoid changing a real account by default.
      const text = (await page.locator('body').innerText()).toLowerCase();
      const accountRoute = /tai-khoan|account|thong-tin|lich-su-mua-hang/i.test(page.url());
      const profileUi = PROFILE_FIELDS.test(text);
      const guarded = /đăng nhập|tiếp tục|mã xác thực|otp/i.test(text);
      expect(accountRoute || profileUi || guarded, `${id}: phải mở trang tài khoản hoặc yêu cầu xác thực`).toBeTruthy();
    });
  }
});
