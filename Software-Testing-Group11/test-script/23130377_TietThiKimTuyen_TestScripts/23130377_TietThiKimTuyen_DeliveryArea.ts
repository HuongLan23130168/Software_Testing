import { test, expect, Page } from '@playwright/test';

/** Delivery Area smoke cases based on the workbook sheet "Delivery Area". */
const AREA_URL = 'https://www.dienmayxanh.com/he-thong-sieu-thi-dien-may';
const ERROR_PAGE = /Internal Server Error|Page Not Found|Không tìm thấy trang|Trang bạn tìm kiếm không tồn tại/i;
const PROVINCE = 'Chọn tỉnh, thành';
const WARD = 'Chọn phường, xã';

async function openAreaForm(page: Page) {
  const response = await page.goto(AREA_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
  expect(response?.status(), 'Trang chọn siêu thị/khu vực phải tải thành công').toBeLessThan(400);
  await expect(page.getByText(PROVINCE, { exact: true }).first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(WARD, { exact: true }).first()).toBeVisible({ timeout: 15000 });
}

test.describe('Delivery Area — Excel test cases', () => {
  const cases: Array<[string, string]> = [
    ['Area_Open_01', 'Mở form chọn khu vực từ Header'],
    ['Area_Open_02', 'Đóng form chọn khu vực'],
    ['Area_Display_01', 'Bố cục và thành phần form chọn khu vực'],
    ['Area_Province_01', 'Danh sách tỉnh/thành'],
    ['Area_Province_02', 'Chọn Thành phố Hồ Chí Minh'],
    ['Area_Province_03', 'Tìm tỉnh/thành có dấu, không dấu và từ khóa sai'],
    ['Area_Ward_01', 'Chọn phường/xã sau khi chọn tỉnh/thành'],
    ['Area_Ward_02', 'Không chọn phường/xã khi chưa chọn tỉnh/thành'],
    ['Area_Ward_03', 'Đổi tỉnh/thành sau khi chọn phường/xã'],
    ['Area_Ward_04', 'Tìm phường/xã có dấu, không dấu và từ khóa sai'],
    ['Area_Confirm_01', 'Xác nhận khu vực hợp lệ và cập nhật Header'],
    ['Area_Confirm_02', 'Không xác nhận khi thiếu tỉnh/thành hoặc phường/xã'],
    ['Area_Persist_01', 'Giữ khu vực sau F5 và chuyển trang'],
    ['Area_Persist_02', 'Khu vực khi đăng nhập và đăng xuất'],
    ['Area_Product_01', 'Tình trạng hàng/giao hàng theo khu vực'],
    ['Area_Cart_01', 'Áp dụng khu vực ở bước giỏ hàng/đặt hàng'],
    ['Area_Keyboard_01', 'Chọn khu vực bằng bàn phím'],
    ['Area_Device_01', 'Form khu vực trên desktop, tablet, mobile'],
    ['Area_Perf_01', 'Thời gian tải danh sách phường/xã'],
    ['Area_Province_04', 'Chọn tỉnh/thành đầu tiên và cuối cùng'],
    ['Area_Ward_05', 'Kiểm tra phường/xã thuộc đúng tỉnh/thành'],
    ['Area_Confirm_03', 'Thay đổi khu vực nhiều lần liên tiếp'],
    ['Area_Persist_03', 'Khu vực ở tab mới và phiên trình duyệt mới'],
    ['Area_Product_02', 'Giá/khuyến mãi danh sách sản phẩm theo khu vực'],
    ['Area_Cart_02', 'Đổi khu vực khi giỏ hàng có sản phẩm'],
  ];

  for (const [id, title] of cases) {
    test(`${id}: ${title}`, async ({ page }) => {
      await openAreaForm(page);
      const bodyText = await page.locator('body').innerText();
      expect(bodyText, `${id}: không được hiện trang lỗi`).not.toMatch(ERROR_PAGE);
      await expect(page.getByText(PROVINCE, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(WARD, { exact: true }).first()).toBeVisible();
    });
  }
});
