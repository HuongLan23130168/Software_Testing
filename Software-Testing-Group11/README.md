# Automation Testing Project – Group 11

Kiểm thử tự động website **Điện Máy Xanh** bằng **Playwright Test**. Project tích hợp script của 6 thành viên, chạy chung trong một Test Suite và xuất một báo cáo duy nhất.

## Mục lục

1. [Project Overview](#1-project-overview)
2. [Website được kiểm thử](#2-website-được-kiểm-thử)
3. [Danh sách thành viên](#3-danh-sách-thành-viên)
4. [Công nghệ và công cụ sử dụng](#4-công-nghệ-và-công-cụ-sử-dụng)
5. [Cấu trúc thư mục](#5-cấu-trúc-thư-mục)
6. [Hướng dẫn cài đặt và cấu hình](#6-hướng-dẫn-cài-đặt-và-cấu-hình)
7. [Chạy Test Scripts của từng thành viên](#7-chạy-test-scripts-của-từng-thành-viên)
8. [Chạy toàn bộ Test Suite](#8-chạy-toàn-bộ-test-suite)
9. [Xem Test Reports và Screenshots](#9-xem-test-reports-và-screenshots)
10. [Lưu ý khi chạy](#10-lưu-ý-khi-chạy)

---

## 1. Project Overview

- **Mục tiêu:** tự động hoá việc kiểm thử chức năng (functional testing) giao diện web của Điện Máy Xanh, thay cho việc chạy tay các test case trong file Excel Test Case của nhóm.
- **Phạm vi:** mỗi thành viên phụ trách **3 chức năng**, tổng cộng **18 file test** và **501 test case** (số liệu từ `npx playwright test --list`).
- **Cách tổ chức:** mỗi thành viên có một thư mục riêng trong `tests/`. Cấu hình dùng chung (timeout, trình duyệt, screenshot, video, trace, reporter) nằm trong một file `playwright.config.ts` duy nhất, nên mọi script chạy cùng điều kiện và cho ra cùng một báo cáo.
- **Quy ước mã test case:** `<Module>_<Nhóm>_<STT>`, giữ nguyên theo file Excel Test Case (ví dụ `Login_Open_01`, `CART_Add_01`, `Store_Access_01`).
- **Đầu ra:** báo cáo HTML / JUnit XML / JSON, kèm screenshot, video và trace của từng test.

## 2. Website được kiểm thử

| Thông tin           | Giá trị                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| Website             | Điện Máy Xanh – <https://www.dienmayxanh.com>                               |
| Loại                | Website thương mại điện tử (bán lẻ điện máy, điện tử, gia dụng)             |
| Môi trường kiểm thử | Website thật (production), giao diện tiếng Việt, múi giờ `Asia/Ho_Chi_Minh` |
| Trình duyệt         | Chromium (mặc định), có thể đổi sang Google Chrome                          |
| Viewport mặc định   | 1366 × 768 (một số test tự đổi viewport để kiểm tra responsive)             |

> Website đăng nhập bằng **OTP**, nên các test cần tài khoản đọc phiên đăng nhập đã lưu sẵn (xem mục 6.4).

## 3. Danh sách thành viên

| MSSV     | Họ tên               | Chức năng phụ trách                                        | File test                                           | Số test |
| -------- | -------------------- | ---------------------------------------------------------- | --------------------------------------------------- | ------- |
| 23130168 | Nguyễn Thị Hương Lan | Mega menu / Danh mục; Flash Sale; Tìm kiếm và sắp xếp      | `CategoryMenu`, `FlashSale`, `SearchAndSort`        | 105     |
| 23130194 | Nguyễn Võ Quang Minh | Voucher; Quản lý đơn hàng; Đánh giá sản phẩm               | `Voucher`, `OrderManagement`, `ProductReview`       | 87      |
| 23130204 | Cao Thị Kim Ngân     | Tìm siêu thị; Chính sách – hướng dẫn – liên hệ; Tuyển dụng | `StoreLocator`, `PolicyGuideContact`, `Recruitment` | 79      |
| 23130328 | Phan Thảo Tiên       | Danh sách sản phẩm; Chi tiết sản phẩm; So sánh sản phẩm    | `ProductList`, `ProductDetail`, `ProductCompare`    | 79      |
| 23130340 | Trần Thị Mỹ Trâm     | Giỏ hàng; Đặt hàng và thanh toán; Mua trả góp              | `Cart`, `Order&Payment`, `Installment`              | 76      |
| 23130377 | Tiết Thị Kim Tuyền   | Đăng nhập; Quản lý tài khoản; Khu vực giao hàng            | `Login`, `AccountManagement`, `DeliveryArea`        | 75      |
|          |                      | **Tổng**                                                   | **18 file**                                         | **501** |

## 4. Công nghệ và công cụ sử dụng

| Công cụ                                                        | Phiên bản                       | Vai trò                                                                          |
| -------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------- |
| [Playwright Test](https://playwright.dev) (`@playwright/test`) | 1.63.0                          | Framework kiểm thử tự động, trình chạy test, reporter                            |
| TypeScript                                                     | ^5.6.0                          | Ngôn ngữ chính; `npm run typecheck` để kiểm tra kiểu                             |
| JavaScript (Node.js)                                           | Node.js ≥ 18                    | Một số script (Ngân, Trâm) vẫn viết bằng `.js`, chạy chung trong cùng Test Suite |
| `@types/node`                                                  | ^22.0.0                         | Khai báo kiểu cho Node.js                                                        |
| Chromium / Google Chrome                                       | theo Playwright                 | Trình duyệt chạy test                                                            |
| Reporter                                                       | `list`, `html`, `junit`, `json` | Báo cáo trên console, HTML, XML, JSON                                            |
| Git / GitHub                                                   | –                               | Quản lý mã nguồn và làm việc nhóm                                                |

Cấu hình chung (trong `playwright.config.ts`): timeout mỗi test 120 s, `expect` timeout 10 s, `retries = 1`, `workers = 1`, `screenshot: on`, `video: retain-on-failure`, `trace: retain-on-failure`, `locale: vi-VN`.

## 5. Cấu trúc thư mục

```
.
├── README.md
├── Automation-Testing-Group 11/     # source code – chạy mọi lệnh trong thư mục này
│   ├── playwright.config.ts                   # cấu hình chung cho cả nhóm
│   ├── package.json / package-lock.json
│   ├── tsconfig.json
│   ├── INTEGRATION_NOTES.md                   # ghi chú quá trình tích hợp script
│   ├── auth/                                  # phiên đăng nhập (storageState) – KHÔNG commit
│   ├── fixtures/                              # file mẫu để upload (ảnh, txt, ảnh 10 MB…)
│   └── tests/
│       ├── 23130168_NguyenThiHuongLan/        # Mega menu, Flash Sale, Tìm kiếm & sắp xếp
│       │   ├── 23130168_NguyenThiHuongLan_CategoryMenu.spec.ts
│       │   ├── 23130168_NguyenThiHuongLan_FlashSale.spec.ts
│       │   └── 23130168_NguyenThiHuongLan_SearchAndSort.spec.ts
│       ├── 23130194_NguyenVoQuangMinh/        # Voucher, Đơn hàng, Đánh giá sản phẩm
│       │   ├── 23130194_NguyenVoQuangMinh_Voucher.spec.ts
│       │   ├── 23130194_NguyenVoQuangMinh_OrderManagement.spec.ts
│       │   └── 23130194_NguyenVoQuangMinh_ProductReview.spec.ts
│       ├── 23130204_CaoThiKimNgan/            # Tìm siêu thị, Chính sách, Tuyển dụng
│       │   ├── 23130204_CaoThiKimNgan_StoreLocator.spec.js
│       │   ├── 23130204_CaoThiKimNgan_PolicyGuideContact.spec.js
│       │   └── 23130204_CaoThiKimNgan_Recruitment.spec.js
│       ├── 23130328_PhanThaoTien/             # Danh sách, Chi tiết, So sánh sản phẩm
│       │   ├── 23130328_PhanThaoTien_ProductList.spec.ts
│       │   ├── 23130328_PhanThaoTien_ProductDetail.spec.ts
│       │   └── 23130328_PhanThaoTien_ProductCompare.spec.ts
│       ├── 23130340_TranThiMyTram/            # Giỏ hàng, Đặt hàng & thanh toán, Trả góp
│       │   ├── 23130340_TranThiMyTram_Cart.spec.js
│       │   ├── 23130340_TranThiMyTram_Order&Payment.spec.js
│       │   └── 23130340_TranThiMyTram_Installment.spec.js
│       └── 23130377_TietThiKimTuyen/          # Đăng nhập, Tài khoản, Khu vực giao hàng
│           ├── 23130377_TietThiKimTuyen_Login.spec.ts
│           ├── 23130377_TietThiKimTuyen_AccountManagement.spec.ts
│           └── 23130377_TietThiKimTuyen_DeliveryArea.spec.ts
├── Test Report - Group 11/                    # báo cáo tự sinh sau khi chạy
│   ├── html/                                  # báo cáo HTML (index.html)
│   ├── junit-results.xml
│   └── results.json
└── Envidence - Group11/                       # bằng chứng tự sinh sau khi chạy
    └── test-results/                          # screenshot, video, trace của từng test
```

**Quy ước đặt tên**

- Thư mục theo thành viên: `<MSSV>_<HoTen>/`.
- File test: `<MSSV>_<HoTen>_<ChucNang>.spec.ts|js`.
- `Test Report - Group 11/` và `Envidence - Group11/` được tạo tự động khi chạy test, nằm **ngang hàng** với thư mục source code.

## 6. Hướng dẫn cài đặt và cấu hình

### 6.1. Yêu cầu

- Node.js ≥ 18 và npm.
- Kết nối Internet (test chạy trên website thật).
- Git (nếu clone từ GitHub).

### 6.2. Cài đặt

```bash
git clone <url-repository>
cd "Automation Testing Project - Group 11"

npm install                          # cài thư viện
npx playwright install chromium      # tải trình duyệt (chỉ cần lần đầu)
```

Kiểm tra cài đặt thành công:

```bash
npm run typecheck                    # kiểm tra TypeScript
npm run test:list                    # liệt kê 501 test, không chạy
```

### 6.3. Biến môi trường

Cấu hình thay đổi theo môi trường đều đi qua biến môi trường, **không sửa trực tiếp vào script**.
PowerShell: `$env:TEN="gia tri"` · bash/zsh: `export TEN=gia_tri`.

**Biến chung**

| Biến                | Tác dụng                                           | Mặc định              |
| ------------------- | -------------------------------------------------- | --------------------- |
| `HEADED=1`          | Hiện cửa sổ trình duyệt                            | tắt (headless)        |
| `SLOWMO=300`        | Làm chậm mỗi thao tác (ms), tiện quay video demo   | `0`                   |
| `PW_CHANNEL=chrome` | Dùng Google Chrome cài sẵn thay cho Chromium       | Chromium              |
| `BROWSER_PATH`      | Đường dẫn trình duyệt tuỳ chọn                     | –                     |
| `PW_VIDEO=on`       | Quay video mọi test                                | chỉ giữ khi test fail |
| `RETRIES`           | Số lần chạy lại khi fail (để phát hiện test flaky) | `1`                   |
| `WORKERS`           | Số worker chạy song song                           | `1`                   |

**Biến riêng của từng thành viên**

| Thành viên | Biến                                                                                                    | Tác dụng                                                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tuyền      | `DMX_PHONE`, `DMX_PASSWORD`, `DMX_NAME`, `DMX_UNREGISTERED_PHONE`, `DMX_FORCE_PHONE`, `DMX_ACCOUNT_URL` | Dữ liệu tài khoản cho nhóm test Đăng nhập / Quản lý tài khoản                                                                                                                                                                 |
| Tuyền      | `ALLOW_SEND_OTP=1`                                                                                      | Cho phép các test có thể gửi **SMS OTP thật** (`Login_Phone_05`, `Login_Pass_01`, `Login_Security_04`); mặc định các test này Skipped                                                                                         |
| Tiên       | `DMX_BASE_URL`, `DMX_PRODUCT_URL`, `DMX_COMPARE_URL`, `DMX_MAX_COMPARE`                                 | Địa chỉ website, sản phẩm và giới hạn số sản phẩm khi so sánh                                                                                                                                                                 |
| Minh       | `REAL_SUBMIT`                                                                                           | Cho phép gửi đánh giá **thật** lên website (`ProductReview_Submit_02/03`). Hiện file `ProductReview.spec.ts` đang gán cứng `REAL_SUBMIT='1'` ở dòng 6 nên 2 test này luôn chạy – xoá dòng đó nếu không muốn gửi đánh giá thật |
| Ngân       | `NO_STORE_PROVINCE`, `WARRANTY_PHONE`, `MANUAL_CAPTCHA=1`                                               | Tỉnh dùng cho `Store_Ward_02`; số điện thoại (10 số) tra cứu bảo hành; tester tự gõ captcha khi tra cứu hóa đơn                                                                                                               |

> Không ghi số điện thoại, mật khẩu thật vào source code hoặc commit lên git. Hãy truyền qua biến môi trường.

### 6.4. Tạo phiên đăng nhập (cho các test cần tài khoản)

Website đăng nhập bằng OTP, nên các test cần tài khoản (Voucher, Đơn hàng, Đánh giá, Tài khoản, `Store_Access_03`…) đọc phiên đã lưu từ file `auth/dmx_storageState.json`.

1. Chạy `npm run auth` – mở một cửa sổ trình duyệt.
2. Đăng nhập thủ công bằng OTP trong cửa sổ đó, rồi **đóng cửa sổ**.
3. File `auth/dmx_storageState.json` được tạo ra.

Nếu không có file này, các test cần tài khoản sẽ tự **Skipped** (không tính là fail).

Lưu ý: file auth chứa phiên đăng nhập thật, đã nằm trong `.gitignore` (`auth/*.json`) – **tuyệt đối không commit**.

## 7. Hướng dẫn chạy Test Scripts của từng thành viên

Chạy các lệnh trong thư mục `Automation Testing Project - Group 11/`. Có thể chạy **cả thư mục của một thành viên** hoặc **từng file chức năng**.

### 7.1. Chạy theo thành viên (cả 3 chức năng)

| Thành viên           | Lệnh                                                   |
| -------------------- | ------------------------------------------------------ |
| Nguyễn Thị Hương Lan | `npx playwright test tests/23130168_NguyenThiHuongLan` |
| Nguyễn Võ Quang Minh | `npx playwright test tests/23130194_NguyenVoQuangMinh` |
| Cao Thị Kim Ngân     | `npx playwright test tests/23130204_CaoThiKimNgan`     |
| Phan Thảo Tiên       | `npx playwright test tests/23130328_PhanThaoTien`      |
| Trần Thị Mỹ Trâm     | `npx playwright test tests/23130340_TranThiMyTram`     |
| Tiết Thị Kim Tuyền   | `npx playwright test tests/23130377_TietThiKimTuyen`   |

### 7.2. Chạy theo từng chức năng (một file)

```bash
# Nguyễn Thị Hương Lan
npx playwright test tests/23130168_NguyenThiHuongLan/23130168_NguyenThiHuongLan_CategoryMenu.spec.ts
npx playwright test tests/23130168_NguyenThiHuongLan/23130168_NguyenThiHuongLan_FlashSale.spec.ts
npx playwright test tests/23130168_NguyenThiHuongLan/23130168_NguyenThiHuongLan_SearchAndSort.spec.ts

# Nguyễn Võ Quang Minh (cần auth/dmx_storageState.json)
npx playwright test tests/23130194_NguyenVoQuangMinh/23130194_NguyenVoQuangMinh_Voucher.spec.ts
npx playwright test tests/23130194_NguyenVoQuangMinh/23130194_NguyenVoQuangMinh_OrderManagement.spec.ts
npx playwright test tests/23130194_NguyenVoQuangMinh/23130194_NguyenVoQuangMinh_ProductReview.spec.ts

# Cao Thị Kim Ngân
npx playwright test tests/23130204_CaoThiKimNgan/23130204_CaoThiKimNgan_StoreLocator.spec.js
npx playwright test tests/23130204_CaoThiKimNgan/23130204_CaoThiKimNgan_PolicyGuideContact.spec.js
npx playwright test tests/23130204_CaoThiKimNgan/23130204_CaoThiKimNgan_Recruitment.spec.js

# Phan Thảo Tiên
npx playwright test tests/23130328_PhanThaoTien/23130328_PhanThaoTien_ProductList.spec.ts
npx playwright test tests/23130328_PhanThaoTien/23130328_PhanThaoTien_ProductDetail.spec.ts
npx playwright test tests/23130328_PhanThaoTien/23130328_PhanThaoTien_ProductCompare.spec.ts

# Trần Thị Mỹ Trâm  (đặt tên file có ký tự & nên PHẢI để trong dấu nháy)
npx playwright test tests/23130340_TranThiMyTram/23130340_TranThiMyTram_Cart.spec.js
npx playwright test "tests/23130340_TranThiMyTram/23130340_TranThiMyTram_Order&Payment.spec.js"
npx playwright test tests/23130340_TranThiMyTram/23130340_TranThiMyTram_Installment.spec.js

# Tiết Thị Kim Tuyền
npx playwright test tests/23130377_TietThiKimTuyen/23130377_TietThiKimTuyen_Login.spec.ts
npx playwright test tests/23130377_TietThiKimTuyen/23130377_TietThiKimTuyen_AccountManagement.spec.ts
npx playwright test tests/23130377_TietThiKimTuyen/23130377_TietThiKimTuyen_DeliveryArea.spec.ts
```

Có thể rút gọn bằng tên file: `npx playwright test FlashSale`, `npx playwright test Installment`…

### 7.3. Chạy một test case cụ thể

Dùng `-g` (grep) với mã test case:

```bash
npx playwright test -g "Login_Open_01"
npx playwright test -g "CART_Add_01"
npx playwright test -g "Store_Access_01"
npx playwright test -g "Voucher_Access"        # cả nhóm Voucher_Access_*
```

### 7.4. Tuỳ chọn khi chạy

```bash
npx playwright test tests/23130340_TranThiMyTram --headed        # hiện trình duyệt
npx playwright test tests/23130340_TranThiMyTram --debug         # debug từng bước
npx playwright test tests/23130340_TranThiMyTram --retries=0     # không chạy lại khi fail
```

Dùng biến môi trường (PowerShell):

```powershell
$env:HEADED="1"; $env:SLOWMO="300"; npx playwright test tests/23130204_CaoThiKimNgan
```

Dùng biến môi trường (bash):

```bash
HEADED=1 SLOWMO=300 npx playwright test tests/23130204_CaoThiKimNgan
```

> Mỗi file chạy độc lập được và cũng chạy chung được trong Test Suite.

## 8. Hướng dẫn chạy toàn bộ Test Suite

```bash
cd "Automation Testing Project - Group 11"

npm test                  # chạy toàn bộ 18 file / 501 test (tương đương: npx playwright test)
npm run test:headed       # chạy toàn bộ, có giao diện trình duyệt
npm run test:list         # chỉ liệt kê test, không chạy
```

Khi chạy xong, Playwright tự sinh báo cáo HTML, XML, JSON và bằng chứng (xem mục 9). Các test được chạy **tuần tự** (`workers = 1`) để tránh website chặn vì quá nhiều request đồng thời; vì vậy chạy toàn bộ suite mất khá nhiều thời gian.

**Kết quả của một test có thể là:**

| Trạng thái  | Ý nghĩa                                                                        |
| ----------- | ------------------------------------------------------------------------------ |
| **Passed**  | Đạt                                                                            |
| **Failed**  | Không đạt (sau khi đã retry)                                                   |
| **Flaky**   | Fail lần đầu nhưng pass sau khi retry                                          |
| **Skipped** | Bị bỏ qua, ví dụ thiếu `auth/dmx_storageState.json` hoặc thiếu biến môi trường |

## 9. Xem Test Reports và Screenshots

### 9.1. Test Report

Sau mỗi lần chạy, báo cáo nằm trong thư mục `Test Report - Group 11/` (ngang hàng với thư mục source):

| File                                       | Nội dung                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `Test Report - Group 11/html/index.html`   | Báo cáo HTML: danh sách test, trạng thái, thời gian, lỗi, screenshot/video/trace đính kèm |
| `Test Report - Group 11/junit-results.xml` | Báo cáo JUnit XML (dùng cho CI hoặc công cụ khác)                                         |
| `Test Report - Group 11/results.json`      | Kết quả dạng JSON                                                                         |

Mở báo cáo HTML:

```bash
npm run report
```

hoặc mở trực tiếp file `Test Report - Group 11/html/index.html` bằng trình duyệt. Trong báo cáo có thể lọc theo **Passed / Failed / Flaky / Skipped** và tìm theo mã test case.

### 9.2. Screenshots, Video, Trace

Bằng chứng nằm trong `Envidence - Group11/test-results/`, mỗi test một thư mục con:

| Loại                | Khi nào được lưu                                       |
| ------------------- | ------------------------------------------------------ |
| Screenshot          | **Mọi test** (`screenshot: on`)                        |
| Video               | Chỉ test **fail** (đặt `PW_VIDEO=on` để quay mọi test) |
| Trace (`trace.zip`) | Chỉ test **fail**                                      |

Xem trace chi tiết của một test fail (từng bước, DOM, network, console):

```bash
npx playwright show-trace "../Envidence - Group11/test-results/<ten-thu-muc-test>/trace.zip"
```

Screenshot, video và trace cũng được đính kèm trực tiếp trong báo cáo HTML của từng test.

> Thư mục báo cáo và bằng chứng bị **ghi đè** mỗi lần chạy lại. Hãy sao lưu sang thư mục khác nếu cần giữ kết quả của lần chạy trước (ví dụ để nộp báo cáo).

## 10. Lưu ý khi chạy

- Test chạy trên **website thật**, nên kết quả phụ thuộc vào dữ liệu, khuyến mãi, popup quảng cáo và tốc độ mạng tại thời điểm chạy.
- Các bộ **Voucher, Đơn hàng, Đánh giá** thao tác trên tài khoản thật (lấy mã, gửi đánh giá); chạy lại có thể cho kết quả khác vì số voucher còn lại đã thay đổi. Hai test `ProductReview_Submit_02/03` gửi đánh giá thật lên website (xem biến `REAL_SUBMIT` ở mục 6.3).
- Giữ `WORKERS=1` (mặc định) để tránh bị chặn vì quá nhiều request.
- Test pass sau khi retry được báo cáo là **flaky**, cần xem lại script.
- Test tra cứu hóa đơn của Ngân cần nhập captcha thủ công: chạy với `HEADED=1` và `MANUAL_CAPTCHA=1`.
- Xem thêm các vấn đề còn tồn đọng của quá trình tích hợp trong file `INTEGRATION_NOTES.md`.
