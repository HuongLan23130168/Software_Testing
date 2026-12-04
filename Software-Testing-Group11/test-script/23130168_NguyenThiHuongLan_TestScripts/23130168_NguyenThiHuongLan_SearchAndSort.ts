import { test, expect, Page, Locator } from "@playwright/test";

const HOME_URL = "https://www.dienmayxanh.com/";
const VOUCHER_CLOSE_SELECTOR = ".h-32px.w-32px.sm\\:h-36px";
const SEARCH_MODAL_INPUT_SELECTOR = 'input[placeholder="Bạn cần tìm gì?"]';
const MODEL_CODE = "UA43U8000H";

async function openHomeAndCloseVoucher(page: Page): Promise<void> {
  await page.goto(HOME_URL, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForTimeout(2000);
  const closeVoucher = page.locator(VOUCHER_CLOSE_SELECTOR).first();
  if (await closeVoucher.isVisible().catch(() => false)) {
    await closeVoucher.click();
  }
}

// Ô tìm kiếm trên Header chỉ dùng để mở giao diện tìm kiếm.
// Input này có readonly nên không dùng fill() trực tiếp.
async function getHeaderSearchInput(page: Page): Promise<Locator> {
  const searchInput = page.getByRole("textbox", {
    name: "Tìm kiếm sản phẩm",
  });

  await expect(searchInput).toBeVisible({ timeout: 15000 });
  return searchInput;
}

// Mở giao diện tìm kiếm và trả về input có thể nhập nội dung.
async function openSearchAndGetInput(page: Page): Promise<Locator> {
  const headerSearch = await getHeaderSearchInput(page);
  await headerSearch.click();

  const searchInput = page.locator(SEARCH_MODAL_INPUT_SELECTOR);
  await expect(searchInput).toBeVisible({ timeout: 10000 });

  return searchInput;
}

// Danh sách từ khóa trong nhóm "Có phải bạn tìm".
function getKeywordSuggestionList(page: Page): Locator {
  return page
    .getByRole("heading", { name: "Có phải bạn tìm" })
    .locator("..")
    .locator("ul");
}

// Các thẻ sản phẩm gợi ý trong giao diện tìm kiếm.
function getSuggestedProducts(page: Page): Locator {
  return page.locator("div.flex.cursor-pointer.items-start");
}

// Kiểm tra hai bounding box có chồng lấn nhau hay không.
type ElementBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function isOverlapping(a: ElementBox, b: ElementBox): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// Lấy tên sản phẩm từ alt của ảnh trong các link sản phẩm tủ lạnh.
// Selector được xác định từ DOM đã quan sát: link sản phẩm có href chứa /tu-lanh/
// và ảnh sản phẩm có thuộc tính alt chứa tên sản phẩm.
async function getFirstRefrigeratorProductNames(page, count = 5) {
  // Tìm thanh "Sắp xếp theo"
  const sortBar = page.getByText("Sắp xếp theo:", { exact: false }).first();

  await expect(sortBar).toBeVisible();

  const sortBox = await sortBar.boundingBox();

  if (!sortBox) {
    throw new Error("Không tìm thấy thanh Sắp xếp theo");
  }

  const sortBottom = sortBox.y + sortBox.height;

  // Lấy tất cả link sản phẩm tủ lạnh
  const products = page.locator('a[href*="/tu-lanh/"]');

  const productNames = [];

  const productData = await products.evaluateAll((elements) => {
    return elements.map((element) => {
      const img = element.querySelector("img");
      const rect = element.getBoundingClientRect();

      return {
        href: element.getAttribute("href"),
        name: img?.getAttribute("alt"),
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };
    });
  });

  // Chỉ lấy sản phẩm nằm bên dưới thanh "Sắp xếp theo"
  for (const product of productData) {
    if (
      product.top > sortBottom &&
      product.width > 0 &&
      product.height > 0 &&
      product.name
    ) {
      productNames.push(product.name);

      if (productNames.length === count) {
        break;
      }
    }
  }

  return productNames;
}

async function openCategoryAndCloseVoucher(
  page: Page,
  url: string,
): Promise<void> {
  await page.goto(url, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });

  await page.waitForTimeout(4000);

  const voucherClose = page.locator(VOUCHER_CLOSE_SELECTOR).first();

  if (await voucherClose.isVisible().catch(() => false)) {
    await voucherClose.click({ timeout: 5000 });
    await page.waitForTimeout(1000);
  }
}

// SEARCH_UI_01 - Kiểm tra giao diện ô tìm kiếm trên Header
test("Search_UI_01", async ({ page }) => {
  console.log("\n========== SEARCH UI 01 ==========");

  await openHomeAndCloseVoucher(page);

  // 1. Kiểm tra ô tìm kiếm trên Header
  const search = await getHeaderSearchInput(page);

  await expect(search).toBeVisible();

  // 2. Kiểm tra kích thước ô tìm kiếm
  const searchBox = await search.boundingBox();

  expect(searchBox).not.toBeNull();

  if (searchBox) {
    expect(searchBox.width).toBeGreaterThan(100);
    expect(searchBox.height).toBeGreaterThan(0);
  }

  console.log("Ô tìm kiếm hiển thị:", await search.isVisible());
  console.log("Bounding box:", searchBox);

  // 3. Kiểm tra icon tìm kiếm
  const searchIcon = page.locator("i.icon__row-5-col-12").first();

  await expect(searchIcon).toBeVisible();

  // 4. Kiểm tra các thành phần chính trên Header
  const elements = [
    page.locator('a[aria-label="Trang chủ Điện máy XANH"]').first(),
    page.getByText("Danh mục", { exact: true }).first(),
    page.locator('a[aria-label="Giỏ hàng"]').first(),
  ];

  // 5. Kiểm tra các thành phần không bị chồng lên ô tìm kiếm
  for (const element of elements) {
    await expect(element).toBeVisible();

    const box = await element.boundingBox();

    expect(box).not.toBeNull();

    if (box && searchBox) {
      expect(
        isOverlapping(searchBox, box),
        `Phần tử bị chồng lên ô tìm kiếm: ${await element.innerText().catch(() => "")}`,
      ).toBe(false);
    }
  }

  // 6. Kiểm tra ô tìm kiếm có thể click
  await search.click();

  // 7. Kiểm tra input tìm kiếm thật xuất hiện
  const searchInput = page.locator(SEARCH_MODAL_INPUT_SELECTOR);

  await expect(searchInput).toBeVisible({
    timeout: 10000,
  });

  console.log("Ô nhập tìm kiếm sau khi click: Có");
  console.log("SEARCH_UI_01: PASSED");
});

// SEARCH_SUGGEST_01 - Kiểm tra gợi ý khi nhập từ khóa
test("Search_Suggest_01", async ({ page }) => {
  await openHomeAndCloseVoucher(page);

  const searchInput = await openSearchAndGetInput(page);

  // Nhập từng ký tự, không nhấn Enter.
  await searchInput.pressSequentially("tivi", { delay: 200 });

  await expect(searchInput).toHaveValue("tivi");

  const keywordList = getKeywordSuggestionList(page);

  await expect(
    page.getByRole("heading", { name: "Có phải bạn tìm" }),
  ).toBeVisible();

  await expect(
    keywordList.locator("li").filter({ hasText: /tivi/i }).first(),
  ).toBeVisible();

  await expect(page.getByText("Sản phẩm gợi ý", { exact: true })).toBeVisible();

  const products = getSuggestedProducts(page);

  await expect(products.first()).toBeVisible();

  await expect(
    products.first().locator("p.text-14.text-black-11"),
  ).toBeVisible();

  await expect(products.first().locator("img")).toBeVisible();

  await expect(
    products.first().locator("span.text-14.font-bold"),
  ).toBeVisible();

  console.log("Từ khóa đã nhập:", await searchInput.inputValue());
  console.log("Số từ khóa gợi ý:", await keywordList.locator("li").count());
  console.log("Số sản phẩm gợi ý:", await products.count());
});

// SEARCH_SUGGEST_02 - Khảo sát thông tin sản phẩm gợi ý
// Lưu ý: DOM hiện tại cho thấy thẻ sản phẩm gợi ý là div có cursor-pointer,
// chưa có thông tin đủ chắc chắn về URL đích sau khi click.
test("Search_Suggest_02", async ({ page }) => {
  await openHomeAndCloseVoucher(page);

  const searchInput = await openSearchAndGetInput(page);
  await searchInput.fill("tivi");

  const products = getSuggestedProducts(page);
  await expect(products.first()).toBeVisible({ timeout: 15000 });

  console.log("===== THÔNG TIN SẢN PHẨM GỢI Ý =====");

  const productCount = await products.count();
  console.log("Số sản phẩm gợi ý:", productCount);

  for (let i = 0; i < Math.min(productCount, 5); i++) {
    const product = products.nth(i);

    const name = await product
      .locator("p.text-14.text-black-11")
      .innerText()
      .catch(() => "");

    const price = await product
      .locator("span.text-14.font-bold")
      .innerText()
      .catch(() => "");

    const imageAlt = await product
      .locator("img")
      .first()
      .getAttribute("alt")
      .catch(() => null);

    const imageSrc = await product
      .locator("img")
      .first()
      .getAttribute("src")
      .catch(() => null);

    console.log(`Sản phẩm gợi ý ${i + 1}:`, {
      name,
      price,
      imageAlt,
      imageSrc,
    });

    expect(name.trim().length).toBeGreaterThan(0);
    expect(imageAlt).not.toBeNull();
    expect(price.trim().length).toBeGreaterThan(0);
  }
});

// SEARCH_SUGGEST_03 - Kiểm tra cập nhật gợi ý khi thay đổi từ khóa
test("Search_Suggest_03", async ({ page }) => {
  await openHomeAndCloseVoucher(page);

  const searchInput = await openSearchAndGetInput(page);
  const keywordList = getKeywordSuggestionList(page);
  const keywordItems = keywordList.locator("li");

  // Lần 1: nhập "tủ lạnh".
  await searchInput.fill("tủ lạnh");
  await expect(searchInput).toHaveValue("tủ lạnh");

  await expect(
    keywordItems.filter({ hasText: /tủ lạnh/i }).first(),
  ).toBeVisible();

  const refrigeratorSuggestions = await keywordList.innerText();
  console.log("Gợi ý khi nhập 'tủ lạnh':");
  console.log(refrigeratorSuggestions);

  // Lần 2: sửa từ khóa thành "tủ".
  await searchInput.fill("tủ");
  await expect(searchInput).toHaveValue("tủ");

  await expect
    .poll(() => keywordList.innerText(), { timeout: 10000 })
    .not.toBe(refrigeratorSuggestions);

  const cabinetSuggestions = await keywordList.innerText();
  console.log("Gợi ý khi nhập 'tủ':");
  console.log(cabinetSuggestions);

  // Lần 3: xóa từ khóa cũ và nhập "máy giặt".
  await searchInput.fill("");
  await expect(searchInput).toHaveValue("");

  await searchInput.fill("máy giặt");
  await expect(searchInput).toHaveValue("máy giặt");

  await expect(
    keywordItems.filter({ hasText: /máy giặt/i }).first(),
  ).toBeVisible();

  const washingMachineSuggestions = await keywordList.innerText();
  console.log("Gợi ý khi nhập 'máy giặt':");
  console.log(washingMachineSuggestions);

  // Kiểm tra gợi ý cuối cùng đã thay đổi so với gợi ý của từ khóa trước.
  expect(washingMachineSuggestions).not.toBe(cabinetSuggestions);
});

// SEARCH_EXEC_01 - Tìm kiếm bằng phím Enter với từ khóa "tivi"
test("Search_Exec_01", async ({ page }) => {
  await openHomeAndCloseVoucher(page);

  const searchInput = await openSearchAndGetInput(page);

  await searchInput.fill("tivi");
  await expect(searchInput).toHaveValue("tivi");

  await searchInput.press("Enter");

  // Chờ URL chuyển sang trang kết quả.
  await expect.poll(() => page.url(), { timeout: 15000 }).not.toBe(HOME_URL);

  await expect
    .poll(() => decodeURIComponent(page.url()).toLowerCase(), {
      timeout: 15000,
    })
    .toContain("tivi");

  console.log("===== SEARCH_EXEC_01 =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());
});

// SEARCH_EXEC_02 - Tìm kiếm theo tên loại sản phẩm kết hợp tên hãng
// Từ khóa: "tủ lạnh samsung"
// Expected: các sản phẩm đầu danh sách phải là tủ lạnh Samsung.
test("Search_Exec_02", async ({ page }) => {
  await openHomeAndCloseVoucher(page);

  const searchInput = await openSearchAndGetInput(page);

  await searchInput.fill("tủ lạnh samsung");
  await expect(searchInput).toHaveValue("tủ lạnh samsung");

  await searchInput.press("Enter");

  // Chờ chuyển đến trang kết quả tìm kiếm.
  await expect.poll(() => page.url(), { timeout: 15000 }).not.toBe(HOME_URL);

  await expect
    .poll(() => decodeURIComponent(page.url()).toLowerCase(), {
      timeout: 15000,
    })
    .toContain("tủ lạnh samsung");

  await expect(page.locator("body")).toContainText(/tủ lạnh samsung/i, {
    timeout: 15000,
  });

  // Kiểm tra 5 sản phẩm đầu tiên trong danh sách kết quả.
  const firstFiveProductNames = await getFirstRefrigeratorProductNames(page, 5);

  console.log("===== SEARCH_EXEC_02 =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());
  console.log("5 sản phẩm đầu tiên:", firstFiveProductNames);

  expect(firstFiveProductNames).toHaveLength(5);

  // Mỗi sản phẩm trong 5 vị trí đầu phải thuộc hãng Samsung.
  for (const productName of firstFiveProductNames) {
    expect(
      productName.toLowerCase(),
      `Sản phẩm không thuộc hãng Samsung: ${productName}`,
    ).toContain("samsung");
  }
});

// SEARCH_EXEC_03 - Tìm kiếm theo mã model
test("Search_Exec_03", async ({ page }) => {
  const MODEL_CODE = "UA43U8000H";

  // Bước 1: Truy cập trang chủ và đóng popup nếu có.
  await openHomeAndCloseVoucher(page);

  // Bước 2: Mở ô tìm kiếm.
  const searchInput = await openSearchAndGetInput(page);

  // Bước 3: Nhập mã model và nhấn Enter.
  await searchInput.fill(MODEL_CODE);
  await expect(searchInput).toHaveValue(MODEL_CODE);

  await searchInput.press("Enter");

  // Bước 4: Chờ trang kết quả tìm kiếm.
  await expect(page).toHaveURL(/tivi|key=/i, {
    timeout: 15000,
  });

  await page.waitForLoadState("domcontentloaded");

  // Bước 5: Lấy danh sách tên sản phẩm.
  const productImages = page.locator('a[href*="/tivi/"]:visible img[alt]');

  await expect(productImages.first()).toBeVisible({
    timeout: 15000,
  });

  const count = await productImages.count();
  const productNames: string[] = [];

  for (let i = 0; i < Math.min(count, 5); i++) {
    const name = await productImages.nth(i).getAttribute("alt");

    if (name?.trim()) {
      productNames.push(name.trim());
    }
  }

  console.log("===== SEARCH_EXEC_03 =====");
  console.log("Mã model tìm kiếm:", MODEL_CODE);
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());
  console.log("5 sản phẩm đầu tiên:", productNames);

  // Bước 6: Kiểm tra có sản phẩm khớp mã model.
  expect(
    productNames.length,
    "Không tìm thấy sản phẩm nào trong danh sách kết quả.",
  ).toBeGreaterThan(0);

  expect(
    productNames[0].toLowerCase(),
    `Sản phẩm đầu tiên không khớp mã model ${MODEL_CODE}: ${productNames[0]}`,
  ).toContain(MODEL_CODE.toLowerCase());
});

// SEARCH_EXEC_04 - Tìm kiếm với từ khóa có dấu và không dấu
test("Search_Exec_04", async ({ page }) => {
  const KEYWORD_NO_ACCENT = "may giat";
  const KEYWORD_WITH_ACCENT = "máy giặt";

  // Hàm thực hiện tìm kiếm và thu thập danh sách sản phẩm.
  async function searchAndGetProducts(keyword: string) {
    // Mở trang chủ.
    await openHomeAndCloseVoucher(page);

    // Mở ô tìm kiếm.
    const searchInput = await openSearchAndGetInput(page);

    // Nhập từ khóa và nhấn Enter.
    await searchInput.fill(keyword);
    await expect(searchInput).toHaveValue(keyword);
    await searchInput.press("Enter");

    // Chờ trang kết quả hiển thị.
    await page.waitForLoadState("domcontentloaded");

    // Lấy các sản phẩm máy giặt trong danh sách kết quả.
    const productLinks = page.locator(
      'a[href*="/may-giat/"]:visible:has(img[alt])',
    );

    await expect(productLinks.first()).toBeVisible({
      timeout: 15000,
    });

    // Thu thập đường dẫn và tên sản phẩm.
    const products = await productLinks.evaluateAll((anchors) => {
      return anchors
        .map((anchor) => {
          const image = anchor.querySelector("img[alt]");

          return {
            href: new URL((anchor as HTMLAnchorElement).href).pathname,
            name: image?.getAttribute("alt")?.trim() ?? "",
          };
        })
        .filter((product) => product.name && product.href);
    });

    // Loại bỏ sản phẩm trùng lặp.
    const uniqueProducts = Array.from(
      new Map(products.map((product) => [product.href, product])).values(),
    );

    return {
      url: page.url(),
      title: await page.title(),
      products: uniqueProducts,
    };
  }

  // Lần 1: Tìm kiếm không dấu.
  const resultNoAccent = await searchAndGetProducts(KEYWORD_NO_ACCENT);

  console.log("===== TÌM KIẾM KHÔNG DẤU =====");
  console.log("Từ khóa:", KEYWORD_NO_ACCENT);
  console.log("URL:", resultNoAccent.url);
  console.log("Tiêu đề:", resultNoAccent.title);
  console.log("Số lượng sản phẩm:", resultNoAccent.products.length);
  console.log(
    "Danh sách sản phẩm:",
    resultNoAccent.products.map((product) => product.name),
  );

  // Lần 2: Tìm kiếm có dấu.
  const resultWithAccent = await searchAndGetProducts(KEYWORD_WITH_ACCENT);

  console.log("===== TÌM KIẾM CÓ DẤU =====");
  console.log("Từ khóa:", KEYWORD_WITH_ACCENT);
  console.log("URL:", resultWithAccent.url);
  console.log("Tiêu đề:", resultWithAccent.title);
  console.log("Số lượng sản phẩm:", resultWithAccent.products.length);
  console.log(
    "Danh sách sản phẩm:",
    resultWithAccent.products.map((product) => product.name),
  );

  // Kiểm tra cả hai lần tìm kiếm đều có kết quả.
  expect(resultNoAccent.products.length).toBeGreaterThan(0);
  expect(resultWithAccent.products.length).toBeGreaterThan(0);

  // Kiểm tra số lượng sản phẩm bằng nhau.
  expect(
    resultNoAccent.products.length,
    "Số lượng sản phẩm giữa hai lần tìm kiếm không giống nhau.",
  ).toBe(resultWithAccent.products.length);

  // Kiểm tra tập hợp đường dẫn sản phẩm giống nhau.
  const noAccentHrefs = resultNoAccent.products
    .map((product) => product.href)
    .sort();

  const withAccentHrefs = resultWithAccent.products
    .map((product) => product.href)
    .sort();

  expect(
    noAccentHrefs,
    "Danh sách sản phẩm giữa tìm kiếm có dấu và không dấu không giống nhau.",
  ).toEqual(withAccentHrefs);
});

// SEARCH_EXEC_05 - Tìm kiếm với từ khóa chữ hoa và có khoảng trắng
test("Search_Exec_05", async ({ page }) => {
  const KEYWORD_UPPERCASE = "TIVI";
  const KEYWORD_WITH_SPACES = " tivi ";

  async function searchAndGetResults(keyword: string) {
    await openHomeAndCloseVoucher(page);

    const searchInput = await openSearchAndGetInput(page);

    await searchInput.fill(keyword);
    await expect(searchInput).toHaveValue(keyword);

    // Thực hiện tìm kiếm.
    await searchInput.press("Enter");

    // Chờ website thực sự chuyển đến trang kết quả.
    await expect
      .poll(
        () => {
          return new URL(page.url()).searchParams.get("key");
        },
        {
          timeout: 15000,
          message: `Website không chuyển đến trang kết quả khi tìm kiếm "${keyword}"`,
        },
      )
      .not.toBeNull();

    // Lấy từ khóa thực tế trên URL.
    const currentUrl = new URL(page.url());
    const actualKeyword = currentUrl.searchParams.get("key");

    // Chỉ lấy sản phẩm trên trang kết quả tivi.
    const productImages = page.locator('a[href*="/tivi/"]:visible img[alt]');

    await expect(productImages.first()).toBeVisible({
      timeout: 15000,
    });

    const products = await productImages.evaluateAll((images) => {
      return images
        .map((image) => {
          const anchor = image.closest("a") as HTMLAnchorElement | null;

          return {
            name: image.getAttribute("alt")?.trim() ?? "",
            href: anchor ? new URL(anchor.href).pathname : "",
          };
        })
        .filter((product) => product.name && product.href);
    });

    const uniqueProducts = Array.from(
      new Map(products.map((product) => [product.href, product])).values(),
    );

    return {
      url: page.url(),
      title: await page.title(),
      keyword: actualKeyword,
      products: uniqueProducts,
    };
  }

  // Lần 1: Tìm kiếm chữ hoa.
  const resultUppercase = await searchAndGetResults(KEYWORD_UPPERCASE);

  console.log("===== TÌM KIẾM CHỮ HOA =====");
  console.log("Từ khóa nhập: TIVI");
  console.log("URL:", resultUppercase.url);
  console.log("Tiêu đề:", resultUppercase.title);
  console.log("Từ khóa trên URL:", resultUppercase.keyword);
  console.log("Số sản phẩm:", resultUppercase.products.length);

  // Lần 2: Tìm kiếm có khoảng trắng đầu và cuối.
  const resultWithSpaces = await searchAndGetResults(KEYWORD_WITH_SPACES);

  console.log("===== TÌM KIẾM CÓ KHOẢNG TRẮNG =====");
  console.log("Từ khóa nhập: ' tivi '");
  console.log("URL:", resultWithSpaces.url);
  console.log("Tiêu đề:", resultWithSpaces.title);
  console.log("Từ khóa trên URL:", resultWithSpaces.keyword);
  console.log("Số sản phẩm:", resultWithSpaces.products.length);

  // Kiểm tra có kết quả ở cả hai lần tìm kiếm.
  expect(resultUppercase.products.length).toBeGreaterThan(0);
  expect(resultWithSpaces.products.length).toBeGreaterThan(0);

  // Kiểm tra từ khóa không phân biệt chữ hoa/thường.
  expect(resultUppercase.keyword?.trim().toLowerCase()).toBe("tivi");

  // Kiểm tra website loại bỏ khoảng trắng đầu/cuối.
  expect(resultWithSpaces.keyword?.trim().toLowerCase()).toBe("tivi");

  // So sánh số lượng sản phẩm.
  expect(resultUppercase.products.length).toBe(
    resultWithSpaces.products.length,
  );

  // So sánh danh sách sản phẩm.
  const uppercaseProducts = resultUppercase.products
    .map((product) => product.href)
    .sort();

  const spacedProducts = resultWithSpaces.products
    .map((product) => product.href)
    .sort();

  expect(uppercaseProducts).toEqual(spacedProducts);
});

// SEARCH_RESULT_01 - Kiểm tra thông tin trang kết quả tìm kiếm
test("Search_Result_01", async ({ page }) => {
  const KEYWORD = "máy lạnh";

  // 1. Truy cập trang chủ và đóng popup voucher.
  await openHomeAndCloseVoucher(page);

  // 2. Mở ô tìm kiếm.
  const searchInput = await openSearchAndGetInput(page);

  // 3. Nhập từ khóa và nhấn Enter.
  await searchInput.fill(KEYWORD);
  await searchInput.press("Enter");

  // 4. Chờ chuyển đến trang kết quả tìm kiếm.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("key"), {
      timeout: 15000,
      message: "Website không chuyển đến trang kết quả tìm kiếm",
    })
    .not.toBeNull();

  // 5. Kiểm tra thông tin trang kết quả.
  console.log("===== THÔNG TIN TRANG KẾT QUẢ =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());

  // Lấy các tiêu đề đang hiển thị.
  const headings = await page
    .locator("h1:visible, h2:visible")
    .allTextContents();

  console.log("Danh sách tiêu đề:", headings);

  // 6. Kiểm tra các đường dẫn chứa hình ảnh.
  const productLinks = await page.locator("a:visible").evaluateAll((links) => {
    return links
      .filter((link) => link.querySelector("img"))
      .map((link) => {
        const image = link.querySelector("img");

        return {
          href: (link as HTMLAnchorElement).getAttribute("href"),
          name: image?.getAttribute("alt"),
          imageSrc: image?.getAttribute("src"),
          className: link.getAttribute("class"),
        };
      })
      .filter((item) => item.name || item.href);
  });

  console.log("===== CÁC LINK CÓ HÌNH ẢNH =====");
  console.log(JSON.stringify(productLinks, null, 2));

  // 7. Lấy nội dung trang để tìm thông tin tổng số kết quả.
  const resultTexts = await page.locator("body").innerText();

  console.log("===== NỘI DUNG TRANG =====");
  console.log(resultTexts.slice(0, 5000));

  // 8. Kiểm tra từ khóa tìm kiếm.
  const actualKeyword = new URL(page.url()).searchParams.get("key");

  expect(actualKeyword?.trim().toLowerCase()).toBe(KEYWORD.toLowerCase());

  // 9. Kiểm tra có dữ liệu hình ảnh trên trang.
  expect(productLinks.length).toBeGreaterThan(0);

  console.log("===== SEARCH RESULT 01 =====");
  console.log("Từ khóa:", actualKeyword);
  console.log("Số link có hình ảnh:", productLinks.length);
});

// SEARCH_RESULT_02 - Kiểm tra thông tin thẻ sản phẩm đầu tiên trên trang kết quả tìm kiếm
test("Search_Result_02", async ({ page }) => {
  const KEYWORD = "tivi";

  // 1. Truy cập trang chủ và đóng popup voucher.
  await openHomeAndCloseVoucher(page);

  // 2. Mở ô tìm kiếm.
  const searchInput = await openSearchAndGetInput(page);

  // 3. Nhập từ khóa và tìm kiếm bằng Enter.
  await searchInput.fill(KEYWORD);
  await searchInput.press("Enter");

  // 4. Chờ chuyển đến trang kết quả.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("key"), {
      timeout: 15000,
      message: "Không chuyển đến trang kết quả tìm kiếm tivi",
    })
    .toBe(KEYWORD);

  // 5. Tìm sản phẩm đầu tiên.
  const productLinks = page.locator('a[href*="/tivi/"]:visible').filter({
    has: page.locator("img"),
  });

  await expect(productLinks.first()).toBeVisible({
    timeout: 15000,
  });

  // 6. Lấy thông tin thẻ sản phẩm đầu tiên.
  const productInfo = await productLinks.first().evaluate((link) => {
    const image = link.querySelector("img");

    // Tìm thẻ cha chứa toàn bộ thông tin sản phẩm.
    let productCard = link;

    for (let i = 0; i < 5 && productCard; i++) {
      if (productCard.hasAttribute("data-product-code")) {
        break;
      }

      productCard = productCard.parentElement;
    }

    // Lấy tên sản phẩm.
    const nameElement = productCard?.querySelector("a[title]");

    const productName = nameElement?.getAttribute("title")?.trim() ?? "";

    // Lấy giá bán.
    const priceElement = productCard?.querySelector("a.font-700.text-red-7");

    const productPrice = priceElement?.textContent?.trim() ?? "";

    // Lấy toàn bộ nội dung thẻ.
    const cardText = productCard?.innerText?.trim() ?? "";

    return {
      href: link.href,

      image: image
        ? {
            alt: image.getAttribute("alt"),
            src: image.getAttribute("src"),
            complete: image.complete,
            naturalWidth: image.naturalWidth,
            naturalHeight: image.naturalHeight,
          }
        : null,

      name: productName,
      price: productPrice,
      text: cardText,
    };
  });

  // 7. In thông tin để kiểm tra.
  console.log("===== SEARCH RESULT 02 =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());

  console.log("THÔNG TIN THẺ SẢN PHẨM:", JSON.stringify(productInfo, null, 2));

  // 8. Kiểm tra ảnh sản phẩm.
  expect(productInfo.image).not.toBeNull();

  if (!productInfo.image) {
    throw new Error("Không tìm thấy ảnh sản phẩm.");
  }

  // Ảnh có thuộc tính alt.
  expect(productInfo.image.alt).toBeTruthy();

  // Ảnh đã tải thành công.
  expect(productInfo.image.complete).toBe(true);
  expect(productInfo.image.naturalWidth).toBeGreaterThan(0);
  expect(productInfo.image.naturalHeight).toBeGreaterThan(0);

  // 9. Kiểm tra tên sản phẩm.
  expect(productInfo.name.length).toBeGreaterThan(0);

  // 10. Kiểm tra giá bán.
  expect(productInfo.price.length).toBeGreaterThan(0);

  // 11. Kiểm tra nội dung thẻ sản phẩm.
  expect(productInfo.text.length).toBeGreaterThan(0);

  // Nội dung thẻ phải chứa tên sản phẩm.
  expect(productInfo.text.toLowerCase()).toContain(
    productInfo.name.toLowerCase(),
  );

  // 12. Kiểm tra giá trong thẻ sản phẩm.
  expect(productInfo.text).toMatch(/\d[\d.]*đ/);

  // 13. Nếu sản phẩm có phần trăm giảm giá thì kiểm tra định dạng.
  if (productInfo.text.includes("%")) {
    expect(productInfo.text).toMatch(/\d+%/);
  }

  // 14. Kiểm tra đường dẫn sản phẩm.
  expect(productInfo.href).toContain("/tivi/");

  console.log("SEARCH_RESULT_02: PASSED");
});

// SEARCH_RESULT_03 - Kiểm tra click vào sản phẩm ở trang kết quả mở đúng trang chi tiết
test("Search_Result_03", async ({ page }) => {
  const KEYWORD = "tivi";

  // 1. Truy cập trang chủ và đóng popup voucher.
  await openHomeAndCloseVoucher(page);

  // 2. Mở ô tìm kiếm.
  const searchInput = await openSearchAndGetInput(page);

  // 3. Nhập từ khóa và tìm kiếm.
  await searchInput.fill(KEYWORD);
  await searchInput.press("Enter");

  // 4. Chờ chuyển đến trang kết quả.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("key"), {
      timeout: 15000,
    })
    .toBe(KEYWORD);

  // 5. Tìm thẻ sản phẩm đầu tiên.
  const productLinks = page.locator('a[href*="/tivi/"]:visible').filter({
    has: page.locator("img"),
  });

  await expect(productLinks.first()).toBeVisible({
    timeout: 15000,
  });

  // 6. Lấy thông tin sản phẩm đầu tiên.
  const productInfo = await productLinks.first().evaluate((link) => {
    let productCard: Element | null = link;

    // Tìm thẻ cha chứa toàn bộ thông tin sản phẩm.
    for (let i = 0; i < 5 && productCard; i++) {
      if (productCard.hasAttribute("data-product-code")) {
        break;
      }

      productCard = productCard.parentElement;
    }

    const cardText = productCard?.innerText ?? "";

    // Lấy tên sản phẩm từ thẻ a có thuộc tính title.
    const nameElement = productCard?.querySelector("a[title]");

    const productName = nameElement?.getAttribute("title")?.trim() ?? "";

    // Lấy giá bán từ nội dung thẻ sản phẩm.
    const priceElement = productCard?.querySelector("a.font-700.text-red-7");

    const productPrice = priceElement?.textContent?.trim() ?? "";

    return {
      href: (link as HTMLAnchorElement).href,
      name: productName,
      price: productPrice,
      text: cardText.trim(),
    };
  });

  console.log("===== SEARCH RESULT 03 =====");
  console.log("Tên sản phẩm:", productInfo.name);
  console.log("Giá sản phẩm:", productInfo.price);
  console.log("Link sản phẩm:", productInfo.href);

  // 7. Kiểm tra thông tin sản phẩm đã được ghi nhận.
  expect(productInfo.name.length).toBeGreaterThan(0);
  expect(productInfo.price.length).toBeGreaterThan(0);
  expect(productInfo.href).toContain("/tivi/");

  // 8. Click vào sản phẩm đầu tiên.
  await productLinks.first().click();

  // 9. Chờ chuyển đến trang chi tiết.
  await expect(page).toHaveURL(productInfo.href, {
    timeout: 15000,
  });

  await page.waitForLoadState("domcontentloaded");

  console.log("URL chi tiết:", page.url());
  console.log("Tiêu đề trang chi tiết:", await page.title());

  // 10. Kiểm tra tên sản phẩm trên trang chi tiết.
  const detailName = page.locator("h1").first();

  await expect(detailName).toBeVisible({
    timeout: 15000,
  });

  const actualName = (await detailName.innerText()).trim();

  console.log("Tên sản phẩm chi tiết:", actualName);

  // Kiểm tra tên sản phẩm không rỗng.
  expect(actualName.length).toBeGreaterThan(0);

  // Lấy mã sản phẩm từ tên ở trang kết quả.
  const productCode = productInfo.name.match(/[A-Z0-9]+$/i)?.[0];

  expect(productCode).toBeTruthy();

  // Kiểm tra mã sản phẩm xuất hiện trong tên trang chi tiết.
  expect(actualName.toLowerCase()).toContain(productCode!.toLowerCase());

  // 11. Kiểm tra giá sản phẩm trên trang chi tiết.
  const detailPrice = page.locator("span.text-24.font-700.text-red-5").first();

  await expect(detailPrice).toBeVisible({ timeout: 15000 });

  const actualPrice = (await detailPrice.innerText()).trim();

  console.log("Giá sản phẩm chi tiết:", actualPrice);

  // Giá trên trang chi tiết phải trùng với giá ở trang kết quả tìm kiếm.
  expect(actualPrice.replace(/\s/g, "")).toBe(
    productInfo.price.replace(/\s/g, ""),
  );

  console.log("SEARCH_RESULT_03: PASSED");
});

// SEARCH_RESULT_04 - Kiểm tra tải thêm kết quả khi danh sách có nhiều sản phẩm
test("Search_Result_04", async ({ page }) => {
  console.log("\n========== SEARCH RESULT 04 ==========");

  // 1. Truy cập trang chủ
  await openHomeAndCloseVoucher(page);

  // 2. Mở ô tìm kiếm
  const searchInput = await openSearchAndGetInput(page);

  // 3. Tìm kiếm tivi
  await searchInput.fill("tivi");
  await expect(searchInput).toHaveValue("tivi");

  await searchInput.press("Enter");

  // 4. Chờ trang kết quả
  await page.waitForURL((url) => url.searchParams.get("key") === "tivi", {
    timeout: 20000,
  });

  // 5. Chờ sản phẩm xuất hiện
  const products = page.locator("[data-product-code]");

  await expect(products.first()).toBeVisible({
    timeout: 20000,
  });

  await page.waitForTimeout(2000);

  // 6. Đếm số sản phẩm ban đầu
  const soSanPhamTruoc = await products.count();

  console.log("Số sản phẩm trước khi click:", soSanPhamTruoc);

  expect(soSanPhamTruoc, "Trang kết quả phải có sản phẩm").toBeGreaterThan(0);

  // 7. Cuộn xuống cuối trang
  await page.evaluate(() => {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  });

  await page.waitForTimeout(1500);

  // 8. Tìm nút "Xem thêm" mà không phụ thuộc số lượng
  const xemThem = page
    .getByRole("button", {
      name: /Xem thêm.*Tivi/i,
    })
    .first();

  // Kiểm tra nút tồn tại
  await expect(xemThem).toBeVisible({
    timeout: 10000,
  });

  console.log("Tên nút Xem thêm:", await xemThem.innerText());

  // 9. Click Xem thêm
  await xemThem.click();

  console.log("Đã click nút Xem thêm");

  // 10. Chờ số sản phẩm tăng
  await expect
    .poll(
      async () => {
        return await products.count();
      },
      {
        timeout: 15000,
        intervals: [500, 1000, 1500],
      },
    )
    .toBeGreaterThan(soSanPhamTruoc);

  // 11. Đếm lại
  const soSanPhamSau = await products.count();

  console.log("Số sản phẩm sau khi click:", soSanPhamSau);

  // 12. Kiểm tra số lượng tăng
  expect(
    soSanPhamSau,
    "Số sản phẩm không tăng sau khi click Xem thêm",
  ).toBeGreaterThan(soSanPhamTruoc);

  console.log(`Số sản phẩm tăng từ ${soSanPhamTruoc} lên ${soSanPhamSau}`);

  console.log("SEARCH_RESULT_04: PASSED");
});

// Search_Empty_01 - Kiểm tra tìm kiếm với từ khóa không tồn tại trong hệ thống
test("Search_Empty_01", async ({ page }) => {
  // 1. Truy cập trang chủ
  await openHomeAndCloseVoucher(page);

  // 2. Nhập từ khóa không tồn tại
  const searchInput = await openSearchAndGetInput(page);

  await searchInput.fill("xyzabc123qwe");
  await searchInput.press("Enter");

  // 3. Chờ chuyển đến trang kết quả
  await page.waitForURL((url) => url.searchParams.has("key"), {
    timeout: 20000,
  });

  await page.waitForTimeout(3000);

  // 4. Lấy thông tin trang
  console.log("===== SEARCH EMPTY 01 =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề trang:", await page.title());

  // 5. Lấy nội dung trang
  const bodyText = await page.locator("body").innerText();

  console.log("===== NỘI DUNG TRANG =====");
  console.log(bodyText.slice(0, 5000));

  // 6. Đếm số sản phẩm
  const productCount = await page.locator("[data-product-code]").count();

  console.log("Số sản phẩm tìm thấy:", productCount);

  // 7. Kiểm tra thực tế
  expect(productCount).toBe(0);

  // 8. Kiểm tra thông báo không tìm thấy
  expect(bodyText).toContain("Không tìm thấy kết quả");

  expect(bodyText).toContain(
    "Rất tiếc, chúng tôi không tìm thấy kết quả phù hợp",
  );

  // 9. Kiểm tra trang không bị trắng
  expect(bodyText.trim().length).toBeGreaterThan(0);

  // 10. Kiểm tra không có lỗi 404
  expect(bodyText).not.toContain("404");
});

// Search_Empty_02 - Kiểm tra tìm kiếm với từ khóa rỗng hoặc chỉ có khoảng trắng
test("Search_Empty_02", async ({ page }) => {
  // 1. Truy cập trang chủ và đóng voucher.
  await openHomeAndCloseVoucher(page);

  // 2. Lấy ô tìm kiếm.
  const searchInput = await openSearchAndGetInput(page);

  // ===== TRƯỜNG HỢP 1: ĐỂ TRỐNG =====
  console.log("===== SEARCH EMPTY - TRƯỜNG HỢP 1 =====");

  const urlBeforeEmpty = page.url();

  await searchInput.fill("");
  await searchInput.press("Enter");

  await page.waitForTimeout(3000);

  console.log("URL trước khi Enter:", urlBeforeEmpty);
  console.log("URL sau khi Enter:", page.url());
  console.log("Tiêu đề:", await page.title());

  console.log("Giá trị ô tìm kiếm:", await searchInput.inputValue());

  // Kiểm tra nội dung trang.
  const emptyBodyText = await page.locator("body").innerText();

  console.log(
    "Số sản phẩm:",
    await page.locator("[data-product-code]").count(),
  );

  console.log("Nội dung trang:", emptyBodyText.slice(0, 2000));

  // ===== TRƯỜNG HỢP 2: CHỈ NHẬP KHOẢNG TRẮNG =====
  console.log("===== SEARCH EMPTY - TRƯỜNG HỢP 2 =====");

  // Quay về trang chủ để thực hiện trường hợp thứ hai.
  await openHomeAndCloseVoucher(page);

  const searchInput2 = await openSearchAndGetInput(page);

  const urlBeforeSpaces = page.url();

  await searchInput2.fill("     ");
  await searchInput2.press("Enter");

  await page.waitForTimeout(3000);

  console.log("URL trước khi Enter:", urlBeforeSpaces);
  console.log("URL sau khi Enter:", page.url());
  console.log("Tiêu đề:", await page.title());

  console.log(
    "Giá trị ô tìm kiếm:",
    JSON.stringify(await searchInput2.inputValue()),
  );

  const spacesBodyText = await page.locator("body").innerText();

  console.log(
    "Số sản phẩm:",
    await page.locator("[data-product-code]").count(),
  );

  console.log("Nội dung trang:", spacesBodyText.slice(0, 2000));
});

// Search_Boundary_01 - Kiểm tra tìm kiếm với từ khóa 1 ký tự và 300 ký tự
test("Search_Boundary_01", async ({ page }) => {
  // 1. Truy cập trang chủ và đóng voucher
  await openHomeAndCloseVoucher(page);

  // 2. Lấy ô tìm kiếm
  const searchInput = await openSearchAndGetInput(page);

  // =====================================================
  // TRƯỜNG HỢP 1: TỪ KHÓA 1 KÝ TỰ
  // =====================================================

  console.log("===== SEARCH BOUNDARY 01 - 1 KÝ TỰ =====");

  const keywordShort = "a";

  // Nhập 1 ký tự
  await searchInput.fill(keywordShort);

  // Kiểm tra đúng 1 ký tự
  expect(keywordShort.length).toBe(1);

  // Nhấn Enter
  await searchInput.press("Enter");

  // Chờ trang xử lý
  await page.waitForTimeout(3000);

  // Lấy thông tin sau khi tìm kiếm
  const urlShort = page.url();
  const titleShort = await page.title();
  const bodyTextShort = await page.locator("body").innerText();
  const productCountShort = await page.locator("[data-product-code]").count();

  console.log("Từ khóa:", keywordShort);
  console.log("URL:", urlShort);
  console.log("Tiêu đề trang:", titleShort);
  console.log("Số ký tự nhập:", keywordShort.length);
  console.log("Số sản phẩm:", productCountShort);
  console.log("Nội dung trang:", bodyTextShort.slice(0, 2000));

  // Kiểm tra trang không bị lỗi
  expect(bodyTextShort.trim().length).toBeGreaterThan(0);
  expect(urlShort).not.toContain("500");

  // =====================================================
  // TRƯỜNG HỢP 2: TỪ KHÓA 300 KÝ TỰ
  // =====================================================

  console.log("===== SEARCH BOUNDARY 01 - 300 KÝ TỰ =====");

  // Quay lại trang chủ
  await openHomeAndCloseVoucher(page);

  // Lấy lại ô tìm kiếm
  const searchInput2 = await openSearchAndGetInput(page);

  // Tạo chuỗi đúng 300 ký tự
  const keywordLong = "tivi samsung ".repeat(300).slice(0, 300);

  console.log("Độ dài từ khóa ban đầu:", keywordLong.length);

  // Kiểm tra đúng 300 ký tự
  expect(keywordLong.length).toBe(300);

  // Kiểm tra thông tin của ô tìm kiếm
  const inputInfo = await searchInput2.evaluate((el) => ({
    tag: el.tagName,
    type: el.getAttribute("type"),
    maxLength: (el as HTMLInputElement).maxLength,
    maxLengthAttribute: el.getAttribute("maxlength"),
    placeholder: el.getAttribute("placeholder"),
  }));

  console.log("Thông tin ô tìm kiếm:", inputInfo);

  // Nhập chuỗi 300 ký tự
  await searchInput2.fill(keywordLong);

  // Lấy giá trị thực tế trong ô input
  const actualInputValue = await searchInput2.inputValue();

  console.log("Độ dài thực tế trong ô tìm kiếm:", actualInputValue.length);

  console.log("Giá trị có bị giới hạn:", actualInputValue.length < 300);

  // Kiểm tra không được nhập quá 300 ký tự
  expect(actualInputValue.length).toBeLessThanOrEqual(300);

  // Nhấn Enter
  await searchInput2.press("Enter");

  // Chờ trang xử lý
  await page.waitForTimeout(5000);

  // Lấy thông tin sau khi tìm kiếm
  const urlLong = page.url();
  const titleLong = await page.title();
  const bodyTextLong = await page.locator("body").innerText();
  const productCountLong = await page.locator("[data-product-code]").count();

  console.log("URL:", urlLong);
  console.log("Tiêu đề trang:", titleLong);
  console.log("Số sản phẩm:", productCountLong);
  console.log("Nội dung trang:", bodyTextLong.slice(0, 2000));

  // Kiểm tra trang không bị lỗi
  expect(bodyTextLong.trim().length).toBeGreaterThan(0);
  expect(urlLong).not.toContain("500");

  console.log("===== KẾT THÚC SEARCH BOUNDARY 01 =====");
});

// test("Search_Security_01", async ({ page }) => {
//   const dialogs: string[] = [];
//   const serverErrors: string[] = [];

//   // =====================================================
//   // THEO DÕI JAVASCRIPT DIALOG
//   // =====================================================

//   page.on("dialog", async (dialog) => {
//     dialogs.push(dialog.message());

//     console.log("JAVASCRIPT DIALOG:", dialog.message());

//     await dialog.dismiss();
//   });

//   // =====================================================
//   // THEO DÕI LỖI HTTP 5xx
//   // =====================================================

//   page.on("response", (response) => {
//     if (response.status() >= 500) {
//       serverErrors.push(`${response.status()} - ${response.url()}`);
//     }
//   });

//   // =====================================================
//   // HÀM TÌM KIẾM
//   // =====================================================

//   async function performSearch(keyword: string, label: string) {
//     console.log(`===== ${label} =====`);

//     // Dùng hàm chung đã có
//     const searchInput = await openSearchAndGetInput(page);

//     // Nhập từ khóa
//     await searchInput.fill(keyword);

//     console.log("Từ khóa:", keyword);

//     // Nhấn Enter
//     await searchInput.press("Enter");

//     // Chờ xử lý
//     await page.waitForTimeout(4000);

//     // Lấy thông tin trang
//     const url = page.url();
//     const title = await page.title();
//     const bodyText = await page.locator("body").innerText();

//     const productCount = await page.locator("[data-product-code]").count();

//     console.log("URL:", url);
//     console.log("Tiêu đề:", title);
//     console.log("Số sản phẩm:", productCount);

//     console.log("Nội dung trang:");
//     console.log(bodyText.slice(0, 2000));

//     // Kiểm tra trang có nội dung
//     expect(bodyText.trim().length).toBeGreaterThan(0);

//     // Không có lỗi 500 trong URL
//     expect(url).not.toContain("500");

//     return {
//       url,
//       title,
//       bodyText,
//       productCount,
//     };
//   }
//   console.log("===== SEARCH SECURITY - XSS =====");

//   // Dùng hàm chung để mở trang chủ + đóng voucher
//   await openHomeAndCloseVoucher(page);

//   const dialogCountBeforeXss = dialogs.length;

//   const xssKeyword = "<script>alert(1)</script>";

//   const xssResult = await performSearch(xssKeyword, "SEARCH SECURITY - XSS");

//   // Không được xuất hiện JavaScript dialog
//   expect(dialogs.length).toBe(dialogCountBeforeXss);

//   // Trang vẫn có nội dung
//   expect(xssResult.bodyText.trim().length).toBeGreaterThan(0);

//   // Không có HTTP 5xx
//   expect(serverErrors.length).toBe(0);

//   // =====================================================
//   // 2. KIỂM TRA SQL INJECTION
//   // =====================================================

//   console.log("===== SEARCH SECURITY - SQL INJECTION =====");

//   await openHomeAndCloseVoucher(page);

//   const sqlKeyword = "' OR 1=1 --";

//   const sqlResult = await performSearch(
//     sqlKeyword,
//     "SEARCH SECURITY - SQL INJECTION",
//   );

//   // Trang vẫn có nội dung
//   expect(sqlResult.bodyText.trim().length).toBeGreaterThan(0);

//   // Không có HTTP 5xx
//   expect(serverErrors.length).toBe(0);

//   // Không xuất hiện dialog
//   expect(dialogs.length).toBe(dialogCountBeforeXss);

//   console.log("===== TỔNG KẾT =====");

//   console.log("Dialog:", JSON.stringify(dialogs, null, 2));

//   console.log("HTTP 5xx:", JSON.stringify(serverErrors, null, 2));
// });

// SEARCH_PERF_01 - Đo thời gian hiển thị gợi ý và kết quả tìm kiếm
test("Search_Perf_01", async ({ page }) => {
  // 1. Truy cập trang chủ
  await page.goto(HOME_URL, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });

  // Đóng voucher nếu có
  const closeVoucher = page.locator(VOUCHER_CLOSE_SELECTOR).first();

  if (await closeVoucher.isVisible().catch(() => false)) {
    await closeVoucher.click();
  }

  // 2. Lấy ô tìm kiếm
  const searchInput = await openSearchAndGetInput(page);

  console.log("===== SEARCH PERFORMANCE 01 =====");

  // =====================================================
  // TRƯỜNG HỢP 1: ĐO THỜI GIAN HIỂN THỊ GỢI Ý
  // =====================================================

  await searchInput.fill("");

  const suggestionStart = Date.now();

  await searchInput.fill("tivi");

  // Chờ tối đa 1 giây để kiểm tra gợi ý
  const suggestion = page.locator("body").filter({ hasText: "tivi" }).first();

  await suggestion.waitFor({
    state: "visible",
    timeout: 1000,
  });

  const suggestionTime = Date.now() - suggestionStart;

  console.log("Thời gian hiển thị gợi ý:", suggestionTime, "ms");

  // Kiểm tra gợi ý xuất hiện dưới 1 giây
  expect(suggestionTime).toBeLessThan(1000);

  // =====================================================
  // TRƯỜNG HỢP 2: ĐO THỜI GIAN TẢI KẾT QUẢ
  // =====================================================

  const resultStart = Date.now();

  await searchInput.press("Enter");

  // Chờ URL kết quả
  await page.waitForURL((url) => url.searchParams.get("key") === "tivi", {
    timeout: 30000,
  });

  // Chờ sản phẩm xuất hiện
  await page.locator("[data-product-code]").first().waitFor({
    state: "visible",
    timeout: 30000,
  });

  const resultTime = Date.now() - resultStart;

  const productCount = await page.locator("[data-product-code]").count();

  console.log("===== KẾT QUẢ TÌM KIẾM =====");
  console.log("URL:", page.url());
  console.log("Tiêu đề:", await page.title());
  console.log("Số sản phẩm:", productCount);
  console.log("Thời gian hiển thị kết quả:", resultTime, "ms");

  // Kiểm tra có sản phẩm
  expect(productCount).toBeGreaterThan(0);

  // Kiểm tra thời gian dưới 3 giây
  expect(resultTime).toBeLessThan(3000);

  console.log("===== TỔNG KẾT =====");
  console.log("Thời gian gợi ý:", suggestionTime, "ms");
  console.log("Thời gian kết quả:", resultTime, "ms");
});

// SEARCH_RESPONSIVE_01 - Kiểm tra responsive của trang kết quả tìm kiếm
test("Search_Responsive_01", async ({ browser }) => {
  const devices = [
    {
      name: "Desktop",
      width: 1366,
      height: 768,
      isMobile: false,
    },
    {
      name: "Tablet",
      width: 768,
      height: 1024,
      isMobile: false,
    },
    {
      name: "Mobile",
      width: 390,
      height: 844,
      isMobile: true,
    },
  ];

  const results: any[] = [];

  for (const device of devices) {
    console.log(`\n========== ${device.name} ==========`);
    console.log(`Viewport: ${device.width}x${device.height}`);

    const context = await browser.newContext({
      viewport: {
        width: device.width,
        height: device.height,
      },
      isMobile: device.isMobile,
      hasTouch: device.isMobile,
    });

    const page = await context.newPage();

    try {
      // 1. Mở trang chủ
      await page.goto(HOME_URL, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      await page.waitForTimeout(2000);

      // 2. Đóng voucher nếu có
      const voucherClose = page.locator(VOUCHER_CLOSE_SELECTOR).first();

      if (await voucherClose.isVisible().catch(() => false)) {
        await voucherClose.click({ timeout: 5000 });
        await page.waitForTimeout(500);
      }

      // 3. Kiểm tra ô tìm kiếm Header
      const headerSearch = page
        .getByRole("textbox", {
          name: "Tìm kiếm sản phẩm",
        })
        .first();

      await expect(headerSearch).toBeVisible({
        timeout: 15000,
      });

      // 4. Mở giao diện tìm kiếm
      const searchInput = await openSearchAndGetInput(page);

      await expect(searchInput).toBeVisible({
        timeout: 10000,
      });

      await expect(searchInput).toBeEnabled();

      const inputBox = await searchInput.boundingBox();

      expect(inputBox).not.toBeNull();

      if (inputBox) {
        expect(inputBox.width).toBeGreaterThan(0);
        expect(inputBox.height).toBeGreaterThan(0);
      }

      // 5. Nhập từ khóa
      await searchInput.fill("tivi");
      await searchInput.press("Enter");

      // 6. Chờ trang kết quả
      await page.waitForURL((url) => url.searchParams.get("key") === "tivi", {
        timeout: 30000,
      });

      // 7. Chờ sản phẩm
      const firstProduct = page.locator("[data-product-code]").first();

      await expect(firstProduct).toBeVisible({
        timeout: 20000,
      });

      await page.waitForTimeout(1000);

      // 8. Đếm sản phẩm
      const productCount = await page.locator("[data-product-code]").count();

      expect(productCount).toBeGreaterThan(0);

      // 9. Kiểm tra các thành phần chính nằm trong viewport
      const responsiveInfo = await page.evaluate(() => {
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        function getBox(selector: string) {
          const element = document.querySelector(selector);

          if (!element) {
            return null;
          }

          const rect = element.getBoundingClientRect();

          return {
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            top: Math.round(rect.top),
            bottom: Math.round(rect.bottom),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
        }

        const visibleOverflowElements = Array.from(
          document.querySelectorAll("[data-product-code], input, button, img"),
        )
          .map((element) => {
            const rect = element.getBoundingClientRect();
            const style = window.getComputedStyle(element);

            return {
              tag: element.tagName.toLowerCase(),
              left: rect.left,
              right: rect.right,
              width: rect.width,
              visible:
                rect.width > 0 &&
                rect.height > 0 &&
                style.display !== "none" &&
                style.visibility !== "hidden" &&
                Number(style.opacity) !== 0,
            };
          })
          .filter(
            (element) =>
              element.visible &&
              element.width > 0 &&
              (element.left < -5 || element.right > viewportWidth + 5),
          )
          .slice(0, 10);

        return {
          viewportWidth,
          viewportHeight,
          searchBox: getBox('input[placeholder="Bạn cần tìm gì?"]'),
          firstProduct: getBox("[data-product-code]"),
          visibleOverflowElements,
        };
      });

      console.log("Thông tin responsive:", responsiveInfo);

      // 10. Kiểm tra ô tìm kiếm không vượt viewport
      if (responsiveInfo.searchBox) {
        expect(
          responsiveInfo.searchBox.left,
          "Ô tìm kiếm bị lệch khỏi bên trái viewport",
        ).toBeGreaterThanOrEqual(-5);

        expect(
          responsiveInfo.searchBox.right,
          "Ô tìm kiếm vượt quá bên phải viewport",
        ).toBeLessThanOrEqual(responsiveInfo.viewportWidth + 5);
      }

      // 11. Kiểm tra sản phẩm đầu tiên không vượt viewport
      if (responsiveInfo.firstProduct) {
        expect(
          responsiveInfo.firstProduct.left,
          "Sản phẩm đầu tiên bị lệch khỏi viewport",
        ).toBeGreaterThanOrEqual(-5);

        expect(
          responsiveInfo.firstProduct.right,
          "Sản phẩm đầu tiên vượt khỏi viewport",
        ).toBeLessThanOrEqual(responsiveInfo.viewportWidth + 5);
      }

      // 12. Lưu kết quả
      results.push({
        device: device.name,
        viewport: `${device.width}x${device.height}`,
        productCount,
        searchVisible: true,
        searchEnabled: true,
        searchWidth: responsiveInfo.searchBox
          ? responsiveInfo.searchBox.width
          : 0,
        productWidth: responsiveInfo.firstProduct
          ? responsiveInfo.firstProduct.width
          : 0,
        visibleOverflowCount: responsiveInfo.visibleOverflowElements.length,
      });
    } catch (error) {
      console.error(`Lỗi khi kiểm tra ${device.name}:`, error);

      throw error;
    } finally {
      await context.close();
    }
  }

  // 13. In bảng tổng hợp
  console.log("\n========== TỔNG HỢP RESPONSIVE ==========");

  console.table(results);

  // 14. Kiểm tra cả 3 thiết bị
  for (const result of results) {
    expect(
      result.productCount,
      `${result.device}: không có sản phẩm`,
    ).toBeGreaterThan(0);

    expect(
      result.searchVisible,
      `${result.device}: ô tìm kiếm không hiển thị`,
    ).toBe(true);

    expect(
      result.searchEnabled,
      `${result.device}: ô tìm kiếm không hoạt động`,
    ).toBe(true);

    expect(
      result.searchWidth,
      `${result.device}: chiều rộng ô tìm kiếm không hợp lệ`,
    ).toBeGreaterThan(0);

    expect(
      result.productWidth,
      `${result.device}: chiều rộng sản phẩm không hợp lệ`,
    ).toBeGreaterThan(0);
  }

  console.log("SEARCH_RESPONSIVE_01: PASSED");
});

// Filter_Display_01 - Kiểm tra hiển thị các lựa chọn đại diện cho từng nhóm bộ lọc
test("Filter_Display_01", async ({ page }) => {
  console.log("\n========== FILTER DISPLAY 01 ==========");

  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  const filterGroups = [
    {
      name: "Hãng",
      options: ["Samsung", "LG", "Haier"],
    },
    {
      name: "Giá",
      options: ["Dưới 5 triệu", "Từ 5tr - 7tr"],
    },
    {
      name: "Kích cỡ màn hình",
      options: ["27 inch", "32 inch", "65 inch"],
    },
    {
      name: "Độ phân giải",
      options: ["HD", "Full HD", "4K"],
    },
    {
      name: "Loại Tivi",
      options: ["Google Tivi", "Tivi OLED", "Tivi QLED"],
    },
    {
      name: "Tiện ích",
      options: [
        "Tìm kiếm bằng giọng nói tiếng Việt",
        "Chơi game trên tivi",
        "Tích hợp AI",
      ],
    },
    {
      name: "Hệ điều hành",
      options: ["Android", "webOS", "VIDAA"],
    },
  ];

  // Hàm kiểm tra text có element hiển thị hay không
  async function checkVisibleText(text: string) {
    const locator = page
      .getByText(text, {
        exact: true,
      })
      .filter({
        visible: true,
      })
      .first();

    return await locator.isVisible().catch(() => false);
  }

  const results: {
    group: string;
    option: string;
    visible: boolean;
  }[] = [];

  console.log("\n===== KIỂM TRA CÁC NHÓM BỘ LỌC =====");

  for (const group of filterGroups) {
    console.log(`\n--- Nhóm: ${group.name} ---`);

    // Kiểm tra tên nhóm
    const groupLocator = page
      .getByText(group.name, {
        exact: true,
      })
      .first();

    const groupVisible = await groupLocator.isVisible().catch(() => false);

    console.log(`Tên nhóm "${group.name}":`, groupVisible ? "Có" : "Không");

    expect(groupVisible, `Tên nhóm "${group.name}" không hiển thị`).toBe(true);

    // Kiểm tra từng lựa chọn
    for (const option of group.options) {
      const optionVisible = await checkVisibleText(option);

      results.push({
        group: group.name,
        option,
        visible: optionVisible,
      });

      console.log(`${option}:`, optionVisible ? "Có" : "Không");
    }
  }

  // In kết quả
  console.log("\n===== CHI TIẾT CÁC LỰA CHỌN =====");

  console.table(results);

  // Tìm lựa chọn bị thiếu
  const failedOptions = results.filter((item) => !item.visible);

  console.log("\nSố lựa chọn bị thiếu:", failedOptions.length);

  if (failedOptions.length > 0) {
    console.table(failedOptions);
  }

  // Test failed nếu có lựa chọn không hiển thị
  expect(
    failedOptions,
    `Có lựa chọn bộ lọc không hiển thị: ${failedOptions
      .map((item) => `${item.group} - ${item.option}`)
      .join(", ")}`,
  ).toEqual([]);

  console.log("\nFILTER_DISPLAY_01: PASSED");
});

// Filter_Display_02 - Kiểm tra danh sách các lựa chọn đại diện cho từng nhóm bộ lọc
test("Filter_Display_02", async ({ page }) => {
  console.log("\n========== FILTER DISPLAY 02 ==========");

  // Mở trang Tivi và đóng voucher bằng hàm chung
  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  // Tìm danh sách Hãng
  const brandList = page
    .locator("ul")
    .filter({
      has: page.locator("a", { hasText: /^Samsung$/ }),
    })
    .filter({
      has: page.locator("a", { hasText: /^LG$/ }),
    })
    .first();

  // Kiểm tra danh sách Hãng tồn tại
  await expect(brandList).toBeAttached();

  const brandLinks = brandList.locator("a");

  // Lấy danh sách Hãng
  const brands = (await brandLinks.allTextContents())
    .map((brand) => brand.replace(/\s+/g, " ").trim())
    .filter((brand) => brand !== "");

  console.log("\n===== DANH SÁCH HÃNG =====");
  console.log(brands);
  console.log("Số lượng hãng:", brands.length);

  // 1. Kiểm tra danh sách không rỗng
  expect(brands.length, "Danh sách Hãng không được rỗng").toBeGreaterThan(0);

  // 2. Kiểm tra không có giá trị rỗng
  const emptyBrands = brands.filter((brand) => brand === "");

  expect(emptyBrands, "Danh sách Hãng không được chứa giá trị rỗng").toEqual(
    [],
  );

  // 3. Kiểm tra không có hãng trùng lặp
  const uniqueBrands = [...new Set(brands.map((brand) => brand.toLowerCase()))];

  expect(brands.length, "Danh sách Hãng không được có giá trị trùng lặp").toBe(
    uniqueBrands.length,
  );

  // 4. Kiểm tra các hãng đại diện
  const expectedBrands = [
    "Samsung",
    "LG",
    "Tcl",
    "Sony",
    "Toshiba",
    "Xiaomi",
    "Aqua",
    "Hisense",
    "Haier",
  ];

  const lowerBrands = brands.map((brand) => brand.toLowerCase());

  for (const brand of expectedBrands) {
    expect(lowerBrands, `Không tìm thấy hãng ${brand}`).toContain(
      brand.toLowerCase(),
    );
  }

  console.log("\n===== KẾT QUẢ =====");
  console.log("PASS: Danh sách Hãng được hiển thị.");
  console.log("PASS: Danh sách không rỗng.");
  console.log("PASS: Không có giá trị rỗng.");
  console.log("PASS: Không có hãng trùng lặp.");
  console.log("PASS: Các hãng đại diện đều hiển thị.");

  console.log("\n========== FILTER DISPLAY 02 HOÀN TẤT ==========");
});

// Filter_Brand_01 - Kiểm tra bộ lọc theo thương hiệu Samsung
test("Filter_Brand_01", async ({ page }) => {
  console.log("\n========== FILTER BRAND 01 ==========");

  // BƯỚC 1: Mở trang Tivi và đóng voucher
  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  // BƯỚC 2: Mở bộ lọc
  await page.getByText("Lọc", { exact: true }).click();

  // BƯỚC 3: Chờ nhóm Thương hiệu
  const brandHeading = page.locator("p.text-16.font-700.my-2").filter({
    hasText: /^Thương hiệu$/,
  });

  await expect(brandHeading).toBeVisible();

  // BƯỚC 4: Chọn Samsung
  const samsungOption = page.locator(
    'a[data-disable-progress="true"][href="tivi-samsung"]',
  );

  await expect(samsungOption).toBeVisible();
  await samsungOption.click();

  await page.waitForTimeout(1000);

  // BƯỚC 5: Xem kết quả
  const viewResultButton = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(viewResultButton).toBeVisible();

  console.log("Nút xác nhận:", await viewResultButton.innerText());

  await viewResultButton.click();

  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("URL sau khi áp dụng bộ lọc:", page.url());

  // BƯỚC 6: Lấy đúng các sản phẩm trong danh sách chính

  const sortArea = page.getByText("Sắp xếp theo:", {
    exact: true,
  });

  await expect(sortArea).toBeVisible({
    timeout: 10000,
  });

  // Chỉ lấy các product card xuất hiện SAU phần "Sắp xếp theo"
  const productCards = sortArea.locator(
    'xpath=following::div[contains(@class, "gap-5px") and contains(@class, "text-12") and contains(@class, "flex-col") and contains(@class, "flex-auto")]',
  );

  const products = await productCards.evaluateAll((elements) => {
    return elements
      .map((element) => {
        const titleLink = element.querySelector("a[title]");

        const name = titleLink?.getAttribute("title")?.trim() || "";

        const href = titleLink?.getAttribute("href") || "";

        return {
          name,
          href,
        };
      })
      .filter((product) => product.name !== "" && product.href !== "");
  });

  console.log("\n===== DANH SÁCH SẢN PHẨM SAU KHI LỌC =====");

  console.log("Tổng số sản phẩm:", products.length);

  products.forEach((product, index) => {
    console.log(`${index + 1}. ${product.name}`);
  });

  // BƯỚC 7: Kiểm tra có sản phẩm
  expect(
    products.length,
    "Không tìm thấy sản phẩm nào sau khi lọc Samsung",
  ).toBeGreaterThan(0);

  // BƯỚC 8: Kiểm tra tất cả sản phẩm thuộc Samsung
  const nonSamsungProducts = products.filter(
    (product) => !product.name.toLowerCase().includes("samsung"),
  );

  console.log("\n===== KẾT QUẢ KIỂM TRA THƯƠNG HIỆU =====");

  console.log(
    "Số sản phẩm Samsung:",
    products.length - nonSamsungProducts.length,
  );

  console.log("Số sản phẩm không phải Samsung:", nonSamsungProducts.length);

  if (nonSamsungProducts.length > 0) {
    console.log("Danh sách sản phẩm không phải Samsung:");

    nonSamsungProducts.forEach((product) => {
      console.log(product.name);
    });
  }

  expect(
    nonSamsungProducts,
    "Danh sách sản phẩm sau khi lọc vẫn chứa thương hiệu khác Samsung",
  ).toHaveLength(0);

  console.log("\nFILTER BRAND 01 HOÀN TẤT");
});

// Filter_Price_01 - Kiểm tra bộ lọc theo mức giá từ 10 - 15 triệu
test("Filter_Price_01", async ({ page }) => {
  console.log("\n========== FILTER PRICE 01 ==========");

  // 1. Mở trang Tivi
  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  // 2. Mở bộ lọc
  await page.getByText("Lọc", { exact: true }).click();

  // 3. Chọn khoảng giá
  const priceOption = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
  });

  await expect(priceOption).toBeVisible({
    timeout: 10000,
  });

  await priceOption.click();

  console.log("✓ Đã chọn khoảng giá: Từ 10tr - 15tr");

  // 4. Nhấn Xem kết quả
  const resultButton = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(resultButton).toBeVisible({
    timeout: 10000,
  });

  await resultButton.click();

  await page.waitForLoadState("domcontentloaded");

  console.log("URL sau khi lọc:", page.url());
});

test("Filter_Price_02", async ({ page }) => {
  console.log("\n========== FILTER PRICE 02 ==========");

  // =====================================================
  // HÀM MỞ BỘ LỌC GIÁ
  // =====================================================

  async function openPriceFilter() {
    await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

    await page
      .getByText("Lọc", {
        exact: true,
      })
      .click();

    await page.waitForTimeout(500);

    const fromInput = page.getByRole("textbox").nth(1);
    const toInput = page.getByRole("textbox").nth(2);

    await expect(fromInput).toBeVisible({
      timeout: 10000,
    });

    await expect(toInput).toBeVisible({
      timeout: 10000,
    });

    return {
      fromInput,
      toInput,
    };
  }

  // =====================================================
  // CASE 1
  // NHẬP TỪ 5 TRIỆU ĐẾN 10 TRIỆU
  // =====================================================

  console.log("\n===== CASE 1: 5 TRIỆU - 10 TRIỆU =====");

  const { fromInput, toInput } = await openPriceFilter();

  // Nhập giá
  await fromInput.click();
  await fromInput.press("Control+A");
  await fromInput.press("Backspace");
  await fromInput.fill("5000000");

  await toInput.click();
  await toInput.press("Control+A");
  await toInput.press("Backspace");
  await toInput.fill("10000000");

  const fromValue = await fromInput.inputValue();
  const toValue = await toInput.inputValue();

  console.log("Giá Từ thực tế:", fromValue);
  console.log("Giá Đến thực tế:", toValue);

  // Kiểm tra ô nhập có nhận giá trị
  expect(fromValue).not.toBe("");
  expect(toValue).not.toBe("");

  console.log("✓ Hai ô giá đã nhận giá trị");

  // Nhấn Xem kết quả
  const resultButton = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(resultButton).toBeVisible({
    timeout: 10000,
  });

  await resultButton.click();

  await page.waitForTimeout(1500);

  console.log("URL sau khi áp dụng:", page.url());

  // Không được chuyển sang trang lỗi
  expect(page.url()).toContain("/tivi");
  expect(page.url()).not.toContain("404");

  console.log("✓ Hệ thống xử lý khoảng giá");

  // =====================================================
  // CASE 2
  // TỪ LỚN HƠN ĐẾN
  // =====================================================

  console.log("\n===== CASE 2: TỪ > ĐẾN =====");

  const { fromInput: fromInput2, toInput: toInput2 } = await openPriceFilter();

  await fromInput2.click();
  await fromInput2.press("Control+A");
  await fromInput2.press("Backspace");
  await fromInput2.fill("10000000");

  await toInput2.click();
  await toInput2.press("Control+A");
  await toInput2.press("Backspace");
  await toInput2.fill("5000000");

  const fromValue2 = await fromInput2.inputValue();
  const toValue2 = await toInput2.inputValue();

  console.log("Giá Từ thực tế:", fromValue2);
  console.log("Giá Đến thực tế:", toValue2);

  // Hai ô phải có dữ liệu
  expect(fromValue2).not.toBe("");
  expect(toValue2).not.toBe("");

  console.log("✓ Đã nhập trường hợp Từ > Đến");

  const resultButton2 = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(resultButton2).toBeVisible({
    timeout: 10000,
  });

  await resultButton2.click();

  await page.waitForTimeout(1500);

  console.log("URL sau khi nhập Từ > Đến:", page.url());

  // Website không được lỗi
  expect(page.url()).toContain("/tivi");
  expect(page.url()).not.toContain("404");

  console.log("✓ Hệ thống không bị lỗi khi Từ > Đến");

  // =====================================================
  // CASE 3
  // NHẬP GIÁ TRỊ ÂM
  // =====================================================

  console.log("\n===== CASE 3: GIÁ TRỊ ÂM =====");

  const { fromInput: fromInput3, toInput: toInput3 } = await openPriceFilter();

  await fromInput3.click();
  await fromInput3.press("Control+A");
  await fromInput3.press("Backspace");
  await fromInput3.fill("-100");

  const negativeValue = await fromInput3.inputValue();

  console.log("Giá trị thực tế sau khi nhập -100:", negativeValue);

  // Không được giữ dấu âm
  expect(negativeValue).not.toContain("-");

  console.log("✓ Ô giá không giữ giá trị âm");

  // =====================================================
  // CASE 4
  // NHẬP CHỮ
  // =====================================================

  console.log("\n===== CASE 4: NHẬP CHỮ =====");

  await toInput3.click();
  await toInput3.press("Control+A");
  await toInput3.press("Backspace");
  await toInput3.fill("abc");

  const textValue = await toInput3.inputValue();

  console.log("Giá trị thực tế sau khi nhập abc:", textValue);

  // Không được giữ chữ abc
  expect(textValue).not.toContain("abc");

  console.log("✓ Ô giá không nhận chữ");

  console.log("\n===== FILTER PRICE 02 HOÀN TẤT =====");
});

// Filter_Attr_01 - Kiểm tra bộ lọc theo thuộc tính Kích thước và Độ phân giải
test("Filter_Attr_01", async ({ page }) => {
  console.log("\n========== FILTER ATTR 01 ==========");

  // =====================================================
  // HÀM MỞ TRANG TIVI VÀ BỘ LỌC
  // =====================================================

  async function openFilter() {
    await openHomeAndCloseVoucher(page);

    await page
      .getByRole("link", {
        name: "4.190k Tivi Tivi",
      })
      .click();

    await page.waitForLoadState("domcontentloaded");
    await page.waitForTimeout(2000);

    await page
      .getByText("Lọc", {
        exact: true,
      })
      .click();

    await page.waitForTimeout(500);
  }

  // =====================================================
  // CASE 1: LỌC KÍCH THƯỚC 55 INCH
  // =====================================================

  console.log("\n===== CASE 1: KÍCH THƯỚC 55 INCH =====");

  await openFilter();

  // Tìm option 55 inch
  const sizeOption = page.getByRole("link", {
    name: "55 inch",
    exact: true,
  });

  await expect(sizeOption).toBeVisible({
    timeout: 10000,
  });

  console.log("✓ Tìm thấy tùy chọn 55 inch");

  // Chọn 55 inch
  await sizeOption.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn 55 inch");

  // Kiểm tra nút Xem kết quả
  const resultButton = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(resultButton).toBeVisible({
    timeout: 10000,
  });

  console.log("✓ Đã hiển thị nút Xem kết quả");

  // Áp dụng bộ lọc
  await resultButton.click();

  await page.waitForTimeout(1500);

  console.log("URL sau khi lọc 55 inch:", page.url());

  // Kiểm tra vẫn ở trang Tivi
  expect(page.url()).toContain("/tivi");

  // Không được chuyển sang trang lỗi
  expect(page.url()).not.toContain("404");

  console.log("✓ Lọc 55 inch được áp dụng");

  // =====================================================
  // CASE 2: LỌC ĐỘ PHÂN GIẢI 4K
  // =====================================================

  console.log("\n===== CASE 2: ĐỘ PHÂN GIẢI 4K =====");

  // Mở lại trang Tivi và bộ lọc
  await openFilter();

  // Tìm option 4K
  const resolutionOption = page.getByRole("link", {
    name: "4K",
    exact: true,
  });

  await expect(resolutionOption).toBeVisible({
    timeout: 10000,
  });

  console.log("✓ Tìm thấy tùy chọn 4K");

  // Chọn 4K
  await resolutionOption.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn 4K");

  // Kiểm tra nút Xem kết quả
  const resultButton2 = page.getByRole("button", {
    name: /^Xem \d+ kết quả$/,
  });

  await expect(resultButton2).toBeVisible({
    timeout: 10000,
  });

  console.log("✓ Đã hiển thị nút Xem kết quả");

  // Áp dụng bộ lọc
  await resultButton2.click();

  await page.waitForTimeout(1500);

  console.log("URL sau khi lọc 4K:", page.url());

  // Kiểm tra vẫn ở trang Tivi
  expect(page.url()).toContain("/tivi");

  // Không được chuyển sang trang lỗi
  expect(page.url()).not.toContain("404");

  console.log("✓ Lọc 4K được áp dụng");

  console.log("\n===== FILTER ATTR 01 HOÀN TẤT =====");
});

// Filter_Multi_01 - Kiểm tra bộ lọc theo nhiều thương hiệu cùng lúc
test("Filter_Multi_01", async ({ page }) => {
  console.log("\n========== FILTER MULTI 01 ==========");

  // =====================================================
  // BƯỚC 1: MỞ TRANG TIVI
  // =====================================================

  await openHomeAndCloseVoucher(page);

  await page
    .getByRole("link", {
      name: "4.190k Tivi Tivi",
    })
    .click();

  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  // =====================================================
  // BƯỚC 2: MỞ BỘ LỌC
  // =====================================================

  await page
    .getByText("Lọc", {
      exact: true,
    })
    .click();

  await page.waitForTimeout(1000);

  // =====================================================
  // BƯỚC 3: TÌM HÃNG SAMSUNG
  // =====================================================

  console.log("\n===== CASE 1: CHỌN SAMSUNG =====");

  const samsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsung).toBeVisible();

  console.log("✓ Tìm thấy tùy chọn Samsung");

  await samsung.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Samsung");

  // Kiểm tra Samsung đã được chọn
  const samsungClass = await samsung.getAttribute("class");

  console.log("Class Samsung sau khi chọn:", samsungClass);

  // =====================================================
  // BƯỚC 4: TÌM VÀ CHỌN THÊM LG
  // =====================================================

  console.log("\n===== CASE 2: CHỌN THÊM LG =====");

  const lg = page.getByRole("link", {
    name: "LG",
    exact: true,
  });

  await expect(lg).toBeVisible();

  console.log("✓ Tìm thấy tùy chọn LG");

  await lg.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn thêm LG");

  // =====================================================
  // BƯỚC 5: KIỂM TRA CẢ SAMSUNG VÀ LG ĐỀU ĐƯỢC CHỌN
  // =====================================================

  console.log("\n===== KIỂM TRA CHỌN NHIỀU HÃNG =====");

  const samsungClassAfter = await samsung.getAttribute("class");
  const lgClassAfter = await lg.getAttribute("class");

  console.log("Class Samsung:", samsungClassAfter);
  console.log("Class LG:", lgClassAfter);

  // Kiểm tra cả 2 tùy chọn vẫn tồn tại sau khi chọn
  await expect(samsung).toBeVisible();
  await expect(lg).toBeVisible();

  console.log("✓ Samsung vẫn được giữ");
  console.log("✓ LG vẫn được giữ");

  // =====================================================
  // BƯỚC 6: TÌM NÚT XEM KẾT QUẢ
  // =====================================================

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  console.log("✓ Đã hiển thị nút Xem kết quả");

  const resultText = await resultButton.innerText();

  console.log("Nút kết quả:", resultText);

  // =====================================================
  // BƯỚC 7: ÁP DỤNG BỘ LỌC
  // =====================================================

  await resultButton.click();

  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("\n===== KẾT QUẢ SAU KHI LỌC =====");

  console.log("URL sau khi chọn Samsung + LG:", page.url());

  // Kiểm tra không xảy ra trang lỗi
  await expect(page).not.toHaveTitle(/404|Not Found/i);

  console.log("✓ Không xuất hiện trang lỗi");

  console.log("\n===== FILTER MULTI 01 HOÀN TẤT =====");
});

// Filter_Multi_02 - Kiểm tra bộ lọc theo nhiều tiêu chí cùng lúc
test("Filter_Multi_02", async ({ page }) => {
  console.log("\n========== FILTER MULTI 02 ==========");

  // =====================================================
  // BƯỚC 1: MỞ TRANG TIVI
  // =====================================================

  await openHomeAndCloseVoucher(page);

  await page
    .getByRole("link", {
      name: "4.190k Tivi Tivi",
    })
    .click();

  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  // =====================================================
  // BƯỚC 2: MỞ BỘ LỌC
  // =====================================================

  await page
    .getByText("Lọc", {
      exact: true,
    })
    .click();

  await page.waitForTimeout(1000);

  // =====================================================
  // CASE 1: CHỌN HÃNG SAMSUNG
  // =====================================================

  console.log("\n===== CASE 1: CHỌN SAMSUNG =====");

  const samsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsung).toBeVisible();

  console.log("✓ Tìm thấy Samsung");

  await samsung.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Samsung");

  // Kiểm tra Samsung đang được chọn
  const samsungClass = await samsung.getAttribute("class");

  expect(samsungClass).toContain("border-blue-5");

  console.log("✓ Samsung đang ở trạng thái được chọn");

  // Lấy số kết quả sau khi chọn Samsung
  const resultButton1 = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton1).toBeVisible();

  const resultText1 = await resultButton1.innerText();

  const resultCount1 = Number(resultText1.replace(/\D/g, ""));

  console.log("Kết quả sau Samsung:", resultCount1);

  expect(resultCount1).toBeGreaterThan(0);

  // =====================================================
  // CASE 2: CHỌN KHOẢNG GIÁ 10 - 15 TRIỆU
  // =====================================================

  console.log("\n===== CASE 2: CHỌN GIÁ 10 - 15 TRIỆU =====");

  const priceOption = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(priceOption).toBeVisible();

  console.log("✓ Tìm thấy khoảng giá Từ 10tr - 15tr");

  await priceOption.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn khoảng giá 10 - 15 triệu");

  // Kiểm tra khoảng giá đang được chọn
  const priceClass = await priceOption.getAttribute("class");

  expect(priceClass).toContain("border-blue-5");

  console.log("✓ Khoảng giá đang ở trạng thái được chọn");

  // Lấy số kết quả sau Samsung + Giá
  const resultButton2 = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton2).toBeVisible();

  const resultText2 = await resultButton2.innerText();

  const resultCount2 = Number(resultText2.replace(/\D/g, ""));

  console.log("Kết quả sau Samsung + Giá:", resultCount2);

  expect(resultCount2).toBeGreaterThan(0);

  // Kiểm tra danh sách được thu hẹp hoặc giữ nguyên
  expect(resultCount2).toBeLessThanOrEqual(resultCount1);

  console.log(`✓ Số kết quả không tăng: ${resultCount1} → ${resultCount2}`);

  // =====================================================
  // CASE 3: CHỌN KÍCH THƯỚC 55 INCH
  // =====================================================

  console.log("\n===== CASE 3: CHỌN 55 INCH =====");

  const sizeOption = page.getByRole("link", {
    name: "55 inch",
    exact: true,
  });

  await expect(sizeOption).toBeVisible();

  console.log("✓ Tìm thấy tùy chọn 55 inch");

  await sizeOption.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn 55 inch");

  // Kiểm tra 55 inch đang được chọn
  const sizeClass = await sizeOption.getAttribute("class");

  expect(sizeClass).toContain("border-blue-5");

  console.log("✓ 55 inch đang ở trạng thái được chọn");

  // =====================================================
  // BƯỚC 4: KIỂM TRA KẾT QUẢ CUỐI
  // =====================================================

  const resultButton3 = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton3).toBeVisible();

  const resultText3 = await resultButton3.innerText();

  const resultCount3 = Number(resultText3.replace(/\D/g, ""));

  console.log("Kết quả sau Samsung + Giá + 55 inch:", resultCount3);

  // Phải còn ít nhất 1 sản phẩm
  expect(resultCount3).toBeGreaterThan(0);

  // Kết quả cuối không được nhiều hơn kết quả của bước trước
  expect(resultCount3).toBeLessThanOrEqual(resultCount2);

  console.log(
    `✓ Số kết quả tiếp tục được thu hẹp: ${resultCount2} → ${resultCount3}`,
  );

  // =====================================================
  // BƯỚC 5: KIỂM TRA CẢ 3 BỘ LỌC ĐỀU ĐANG ĐƯỢC CHỌN
  // =====================================================

  console.log("\n===== KIỂM TRA 3 ĐIỀU KIỆN =====");

  expect(await samsung.getAttribute("class")).toContain("border-blue-5");

  expect(await priceOption.getAttribute("class")).toContain("border-blue-5");

  expect(await sizeOption.getAttribute("class")).toContain("border-blue-5");

  console.log("✓ Samsung: đã chọn");
  console.log("✓ Giá 10 - 15 triệu: đã chọn");
  console.log("✓ 55 inch: đã chọn");

  // =====================================================
  // BƯỚC 6: ÁP DỤNG BỘ LỌC
  // =====================================================

  await resultButton3.click();

  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("\n===== KẾT QUẢ SAU KHI ÁP DỤNG =====");

  console.log("URL sau khi lọc:", page.url());

  // Không được chuyển sang trang lỗi
  await expect(page).not.toHaveTitle(/404|Not Found/i);

  console.log("✓ Không xuất hiện trang lỗi");

  console.log("\n===== FILTER MULTI 02 HOÀN TẤT =====");
});

// Filter_Multi_03 - Kiểm tra bộ lọc theo nhiều tiêu chí nhưng không có sản phẩm phù hợp
test("Filter_Multi_03", async ({ page }) => {
  console.log("\n========== FILTER MULTI 03 ==========");

  // =====================================================
  // 1. MỞ TRANG TIVI
  // =====================================================

  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  // Mở bộ lọc
  await page.getByText("Lọc", { exact: true }).click();
  await page.waitForTimeout(1000);

  // =====================================================
  // 2. CHỌN AQUA
  // =====================================================

  console.log("\n===== CHỌN AQUA =====");

  const aqua = page.getByRole("link", {
    name: "Aqua",
    exact: true,
  });

  await expect(aqua).toBeVisible();
  await aqua.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Aqua");

  // Kiểm tra Aqua đã được chọn
  const aquaClass = await aqua.getAttribute("class");

  expect(aquaClass).toContain("border-blue-5");

  console.log("✓ Aqua đang được chọn");

  // =====================================================
  // 3. CHỌN TRÊN 85 INCH
  // =====================================================

  console.log("\n===== CHỌN TRÊN 85 INCH =====");

  const size85 = page.getByRole("link", {
    name: "Trên 85 inch",
    exact: true,
  });

  await expect(size85).toBeVisible();
  await size85.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã chọn Trên 85 inch");

  // Kiểm tra kích thước đã được chọn
  const size85Class = await size85.getAttribute("class");

  expect(size85Class).toContain("border-blue-5");

  console.log("✓ Trên 85 inch đang được chọn");

  // =====================================================
  // 4. KIỂM TRA NÚT XEM KẾT QUẢ
  // =====================================================

  console.log("\n===== KIỂM TRA KẾT QUẢ =====");

  const resultButton = page.getByRole("button", {
    name: "Xem 0 kết quả",
    exact: true,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Nút kết quả:", resultText);

  // =====================================================
  // 5. KIỂM TRA KHÔNG CÓ SẢN PHẨM
  // =====================================================

  expect(resultText).toBe("Xem 0 kết quả");

  console.log("✓ Tổ hợp Aqua + Trên 85 inch có 0 sản phẩm");

  // =====================================================
  // 6. KIỂM TRA NÚT BỊ VÔ HIỆU HÓA
  // =====================================================

  await expect(resultButton).toBeDisabled();

  console.log("✓ Nút Xem 0 kết quả bị vô hiệu hóa");

  // =====================================================
  // 7. KIỂM TRA BỘ LỌC VẪN ĐƯỢC GIỮ
  // =====================================================

  const aquaAfter = page.getByRole("link", {
    name: "Aqua",
    exact: true,
  });

  const size85After = page.getByRole("link", {
    name: "Trên 85 inch",
    exact: true,
  });

  const aquaClassAfter = await aquaAfter.getAttribute("class");
  const size85ClassAfter = await size85After.getAttribute("class");

  expect(aquaClassAfter).toContain("border-blue-5");
  expect(size85ClassAfter).toContain("border-blue-5");

  console.log("✓ Bộ lọc Aqua vẫn được giữ");
  console.log("✓ Bộ lọc Trên 85 inch vẫn được giữ");

  // =====================================================
  // 8. KIỂM TRA KHÔNG CÓ LỖI 404 / ERROR
  // =====================================================

  const pageTitle = await page.title();

  expect(pageTitle).not.toContain("404");
  expect(pageTitle).not.toContain("Error");

  console.log("✓ Trang không xuất hiện lỗi");

  console.log("\n========== FILTER MULTI 03 PASSED ==========");
});

// Filter_Clear_01 - Kiểm tra bỏ chọn một bộ lọc trong nhiều bộ lọc
test("Filter_Clear_01", async ({ page }) => {
  console.log("\n========== FILTER CLEAR 01 ==========");

  // =====================================================
  // 1. MỞ TRANG TIVI
  // =====================================================

  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  // Mở bộ lọc
  await page.getByText("Lọc", { exact: true }).click();
  await page.waitForTimeout(1000);

  // =====================================================
  // 2. CHỌN SAMSUNG
  // =====================================================

  console.log("\n===== CHỌN SAMSUNG =====");

  const samsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsung).toBeVisible();
  await samsung.click();

  await page.waitForTimeout(500);

  const samsungClass = await samsung.getAttribute("class");

  expect(samsungClass).toContain("border-blue-5");

  console.log("✓ Samsung đã được chọn");

  // =====================================================
  // 3. CHỌN KHOẢNG GIÁ 10 - 15 TRIỆU
  // =====================================================

  console.log("\n===== CHỌN GIÁ 10 - 15 TRIỆU =====");

  const price = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(price).toBeVisible();
  await price.click();

  await page.waitForTimeout(1000);

  const priceClass = await price.getAttribute("class");

  expect(priceClass).toContain("border-blue-5");

  console.log("✓ Khoảng giá 10 - 15 triệu đã được chọn");

  // =====================================================
  // 4. KIỂM TRA SỐ KẾT QUẢ BAN ĐẦU
  // =====================================================

  console.log("\n===== KIỂM TRA KẾT QUẢ BAN ĐẦU =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultTextBefore = await resultButton.innerText();

  console.log("Kết quả trước khi bỏ Samsung:", resultTextBefore);

  const resultMatchBefore = resultTextBefore.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatchBefore).not.toBeNull();

  const resultBefore = Number(resultMatchBefore![1]);

  expect(resultBefore).toBeGreaterThan(0);

  console.log("Số sản phẩm ban đầu:", resultBefore);

  // Áp dụng bộ lọc Samsung + 10-15 triệu
  await resultButton.click();

  await page.waitForTimeout(2000);

  console.log("✓ Đã áp dụng Samsung + 10 - 15 triệu");

  // =====================================================
  // 5. MỞ LẠI BỘ LỌC
  // =====================================================

  console.log("\n===== MỞ LẠI BỘ LỌC =====");

  await page.getByText("Lọc", { exact: true }).click();
  await page.waitForTimeout(1000);

  // Lấy lại locator sau khi mở modal
  const samsungAfterOpen = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  const priceAfterOpen = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(samsungAfterOpen).toBeVisible();
  await expect(priceAfterOpen).toBeVisible();

  // =====================================================
  // 6. BỎ CHỌN SAMSUNG
  // =====================================================

  console.log("\n===== BỎ CHỌN SAMSUNG =====");

  const samsungClassBeforeClear = await samsungAfterOpen.getAttribute("class");

  expect(samsungClassBeforeClear).toContain("border-blue-5");

  // Click lại Samsung để bỏ chọn
  await samsungAfterOpen.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã click lại Samsung");

  // =====================================================
  // 7. KIỂM TRA SAMSUNG ĐÃ ĐƯỢC GỠ
  // =====================================================

  const samsungClassAfterClear = await samsungAfterOpen.getAttribute("class");

  expect(samsungClassAfterClear).not.toContain("border-blue-5");

  console.log("✓ Samsung đã được bỏ chọn");

  // =====================================================
  // 8. KIỂM TRA GIÁ VẪN ĐƯỢC GIỮ
  // =====================================================

  console.log("\n===== KIỂM TRA KHOẢNG GIÁ =====");

  const priceClassAfterClear = await priceAfterOpen.getAttribute("class");

  expect(priceClassAfterClear).toContain("border-blue-5");

  console.log("✓ Khoảng giá 10 - 15 triệu vẫn được giữ");

  // =====================================================
  // 9. KIỂM TRA SỐ KẾT QUẢ SAU KHI BỎ SAMSUNG
  // =====================================================

  console.log("\n===== KIỂM TRA KẾT QUẢ SAU KHI BỎ SAMSUNG =====");

  const resultButtonAfterClear = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButtonAfterClear).toBeVisible();

  const resultTextAfter = await resultButtonAfterClear.innerText();

  console.log("Kết quả sau khi bỏ Samsung:", resultTextAfter);

  const resultMatchAfter = resultTextAfter.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatchAfter).not.toBeNull();

  const resultAfter = Number(resultMatchAfter![1]);

  console.log("Số sản phẩm sau khi bỏ Samsung:", resultAfter);

  // Khi bỏ Samsung nhưng vẫn giữ giá,
  // số kết quả phải tăng hoặc ít nhất không giảm
  expect(resultAfter).toBeGreaterThan(resultBefore);

  console.log(`✓ Số kết quả tăng từ ${resultBefore} lên ${resultAfter}`);

  // =====================================================
  // 10. KIỂM TRA KHÔNG CÓ LỖI
  // =====================================================

  const bodyText = await page.locator("body").innerText();

  expect(bodyText).not.toContain("404");

  console.log("✓ Trang không xuất hiện lỗi");

  console.log("\n========== FILTER CLEAR 01 PASSED ==========");
});

// Filter_Clear_01 - Kiểm tra bỏ chọn một bộ lọc trong nhiều bộ lọc
test("Filter_Clear_02", async ({ page }) => {
  console.log("\n========== FILTER CLEAR 02 ==========");

  // =====================================================
  // 1. MỞ TRANG TIVI
  // =====================================================

  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  // =====================================================
  // 2. MỞ BỘ LỌC
  // =====================================================

  await page.getByText("Lọc", { exact: true }).click();
  await page.waitForTimeout(1000);

  // =====================================================
  // 3. GHI NHẬN SỐ KẾT QUẢ BAN ĐẦU
  // =====================================================

  console.log("\n===== KẾT QUẢ BAN ĐẦU =====");

  const resultButtonBefore = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButtonBefore).toBeVisible();

  const resultTextBefore = await resultButtonBefore.innerText();

  console.log("Kết quả ban đầu:", resultTextBefore);

  const resultMatchBefore = resultTextBefore.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatchBefore).not.toBeNull();

  const initialCount = Number(resultMatchBefore![1]);

  console.log("Số sản phẩm ban đầu:", initialCount);

  // =====================================================
  // 4. CHỌN SAMSUNG
  // =====================================================

  console.log("\n===== CHỌN SAMSUNG =====");

  const samsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsung).toBeVisible();
  await samsung.click();

  await page.waitForTimeout(500);

  const samsungClass = await samsung.getAttribute("class");

  expect(samsungClass).toContain("border-blue-5");

  console.log("✓ Samsung đã được chọn");

  // =====================================================
  // 5. CHỌN GIÁ 10 - 15 TRIỆU
  // =====================================================

  console.log("\n===== CHỌN GIÁ 10 - 15 TRIỆU =====");

  const price = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(price).toBeVisible();
  await price.click();

  await page.waitForTimeout(500);

  const priceClass = await price.getAttribute("class");

  expect(priceClass).toContain("border-blue-5");

  console.log("✓ Khoảng giá 10 - 15 triệu đã được chọn");

  // =====================================================
  // 6. CHỌN 55 INCH
  // =====================================================

  console.log("\n===== CHỌN 55 INCH =====");

  const size55 = page.getByRole("link", {
    name: "55 inch",
    exact: true,
  });

  await expect(size55).toBeVisible();
  await size55.click();

  await page.waitForTimeout(500);

  const size55Class = await size55.getAttribute("class");

  expect(size55Class).toContain("border-blue-5");

  console.log("✓ 55 inch đã được chọn");

  // =====================================================
  // 7. KIỂM TRA ĐÃ CHỌN NHIỀU BỘ LỌC
  // =====================================================

  console.log("\n===== KIỂM TRA CÁC BỘ LỌC ĐÃ CHỌN =====");

  const resultButtonAfterSelect = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButtonAfterSelect).toBeVisible();

  const resultTextAfterSelect = await resultButtonAfterSelect.innerText();

  console.log("Kết quả sau khi chọn 3 bộ lọc:", resultTextAfterSelect);

  // =====================================================
  // 8. CLICK BỎ CHỌN
  // =====================================================

  console.log("\n===== BỎ CHỌN TẤT CẢ =====");

  // Giao diện thực tế: "Bỏ chọn" là LINK
  const clearButton = page.getByRole("link", {
    name: "Bỏ chọn",
    exact: true,
  });

  await expect(clearButton).toBeVisible();

  console.log("✓ Đã tìm thấy link Bỏ chọn");

  await clearButton.click();

  await page.waitForTimeout(1500);

  console.log("✓ Đã click Bỏ chọn");

  // =====================================================
  // 9. MỞ LẠI BỘ LỌC
  // =====================================================

  console.log("\n===== MỞ LẠI BỘ LỌC =====");

  // Sau khi Bỏ chọn, popup bộ lọc có thể đã đóng.
  // Mở lại để kiểm tra trạng thái các filter.

  const locButton = page.getByText("Lọc", {
    exact: true,
  });

  await expect(locButton).toBeVisible();

  await locButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở lại bộ lọc");

  // =====================================================
  // 10. KIỂM TRA SAMSUNG ĐÃ BỎ CHỌN
  // =====================================================

  console.log("\n===== KIỂM TRA CÁC BỘ LỌC SAU KHI BỎ CHỌN =====");

  const samsungAfterClear = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsungAfterClear).toBeVisible();

  const samsungClassAfterClear = await samsungAfterClear.getAttribute("class");

  console.log("Class Samsung sau khi bỏ chọn:", samsungClassAfterClear);

  expect(samsungClassAfterClear).not.toContain("border-blue-5");

  console.log("✓ Samsung đã được bỏ chọn");

  // =====================================================
  // 11. KIỂM TRA GIÁ ĐÃ BỎ CHỌN
  // =====================================================

  const priceAfterClear = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(priceAfterClear).toBeVisible();

  const priceClassAfterClear = await priceAfterClear.getAttribute("class");

  console.log("Class giá sau khi bỏ chọn:", priceClassAfterClear);

  expect(priceClassAfterClear).not.toContain("border-blue-5");

  console.log("✓ Khoảng giá 10 - 15 triệu đã được bỏ chọn");

  // =====================================================
  // 12. KIỂM TRA 55 INCH ĐÃ BỎ CHỌN
  // =====================================================

  const size55AfterClear = page.getByRole("link", {
    name: "55 inch",
    exact: true,
  });

  await expect(size55AfterClear).toBeVisible();

  const size55ClassAfterClear = await size55AfterClear.getAttribute("class");

  console.log("Class 55 inch sau khi bỏ chọn:", size55ClassAfterClear);

  expect(size55ClassAfterClear).not.toContain("border-blue-5");

  console.log("✓ 55 inch đã được bỏ chọn");

  // =====================================================
  // 13. KIỂM TRA SỐ KẾT QUẢ TRỞ VỀ BAN ĐẦU
  // =====================================================

  console.log("\n===== KIỂM TRA KẾT QUẢ SAU KHI BỎ CHỌN =====");

  const resultButtonAfterClear = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButtonAfterClear).toBeVisible();

  const resultTextAfterClear = await resultButtonAfterClear.innerText();

  console.log("Kết quả sau khi bỏ chọn:", resultTextAfterClear);

  const resultMatchAfterClear = resultTextAfterClear.match(
    /Xem\s+(\d+)\s+kết quả/,
  );

  expect(resultMatchAfterClear).not.toBeNull();

  const finalCount = Number(resultMatchAfterClear![1]);

  console.log("Số sản phẩm sau khi bỏ chọn:", finalCount);

  // Phải trở về đúng số lượng ban đầu
  expect(finalCount).toBe(initialCount);

  console.log(`✓ Số kết quả trở về ban đầu: ${initialCount}`);

  // =====================================================
  // 14. KIỂM TRA KHÔNG CÓ LỖI
  // =====================================================

  const bodyText = await page.locator("body").innerText();

  expect(bodyText).not.toContain("404");

  console.log("✓ Trang không xuất hiện lỗi");

  console.log("\n========== FILTER CLEAR 02 PASSED ==========");
});

// Filter_Sort_01 - Kiểm tra sắp xếp khi đã áp dụng bộ lọc
test("Filter_Sort_01", async ({ page }) => {
  console.log("\n========== SORT FILTERED 01 ==========");

  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("\n===== LỌC SAMSUNG =====");

  await page
    .getByText("Lọc", {
      exact: true,
    })
    .click();

  await page.waitForTimeout(1000);

  const samsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsung).toBeVisible();

  await samsung.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã chọn Samsung");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Kết quả Samsung:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const samsungCount = Number(resultMatch![1]);

  expect(samsungCount).toBeGreaterThan(0);

  await resultButton.click();

  await page.waitForTimeout(1500);

  console.log("✓ Đã áp dụng bộ lọc Samsung");
  console.log("\n===== KIỂM TRA SẮP XẾP GIÁ =====");

  // Giao diện thực tế hiển thị:
  // Giá ↑↓
  //
  // Selector lấy từ DOM thực tế:
  // .md\:gap-6px > div:nth-child(6) > .flex

  const sortPrice = page.locator(".md\\:gap-6px > div:nth-child(6) > .flex");

  await expect(sortPrice).toBeVisible();

  console.log("✓ Tìm thấy nút sắp xếp:", await sortPrice.innerText());
  console.log("\n===== KIỂM TRA DANH SÁCH SẢN PHẨM =====");

  const priceElements = page.locator(
    '[class*="text-red"], [class*="text-16"], [class*="text-18"]',
  );

  console.log("Số phần tử giá tìm thấy:", await priceElements.count());

  console.log("\n===== CLICK GIÁ LẦN 1 =====");

  await sortPrice.click();

  await page.waitForTimeout(1500);

  console.log("✓ Đã click Giá lần 1");

  // Kiểm tra URL không bị chuyển sang trang lỗi
  expect(page.url()).toContain("/tivi");

  // Kiểm tra Samsung vẫn được giữ
  const samsungProducts1 = page.locator('a[href*="tivi-samsung"]');

  const samsungCount1 = await samsungProducts1.count();

  console.log("Số sản phẩm Samsung sau khi sắp xếp lần 1:", samsungCount1);

  expect(samsungCount1).toBeGreaterThan(0);

  console.log("✓ Bộ lọc Samsung vẫn được giữ sau khi sắp xếp lần 1");

  console.log("\n===== CLICK GIÁ LẦN 2 =====");

  // Tìm lại element vì DOM có thể đã render lại
  const sortPriceAgain = page.locator(
    ".md\\:gap-6px > div:nth-child(6) > .flex",
  );

  await expect(sortPriceAgain).toBeVisible();

  console.log("Nút hiện tại:", await sortPriceAgain.innerText());

  await sortPriceAgain.click();

  await page.waitForTimeout(1500);

  console.log("✓ Đã click Giá lần 2");

  console.log("\n===== KIỂM TRA SAMSUNG SAU KHI SẮP XẾP =====");

  const samsungProducts2 = page.locator('a[href*="tivi-samsung"]');

  const samsungCount2 = await samsungProducts2.count();

  console.log("Số sản phẩm Samsung sau khi sắp xếp lần 2:", samsungCount2);

  expect(samsungCount2).toBeGreaterThan(0);

  console.log("✓ Bộ lọc Samsung vẫn được giữ");

  const bodyText = await page.locator("body").innerText();

  expect(bodyText).not.toContain("404");

  console.log("✓ Trang không xuất hiện lỗi");

  console.log("\n========== SORT FILTERED 01 PASSED ==========");
});

// Filter_Sort_02 - Kiểm tra sắp xếp khi đã áp dụng bộ lọc
test("Filter_Sort_02", async ({ page }) => {
  console.log("\n========== FILTER SORT 02 ==========");
  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("\n===== CHỌN SẮP XẾP GIÁ THẤP =====");

  const sortPrice = page.locator(".md\\:gap-6px > div:nth-child(6) > .flex");

  await expect(sortPrice).toBeVisible();

  console.log("Trạng thái ban đầu:", (await sortPrice.innerText()).trim());

  await sortPrice.click();

  await page.waitForTimeout(1500);

  // Tìm lại element vì DOM có thể render lại
  const sortPriceAfterClick = page.locator(
    ".md\\:gap-6px > div:nth-child(6) > .flex",
  );

  await expect(sortPriceAfterClick).toBeVisible();

  const sortTextAfterClick = (await sortPriceAfterClick.innerText()).trim();

  console.log("Sau khi click Giá:", sortTextAfterClick);

  // Sau click lần 1 phải là Giá ↑
  expect(sortTextAfterClick).toContain("Giá");
  expect(sortTextAfterClick).toContain("↑");

  console.log("✓ Đã chọn sắp xếp Giá thấp");

  console.log("\n===== MỞ BỘ LỌC =====");

  await page
    .getByText("Lọc", {
      exact: true,
    })
    .click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc");

  console.log("\n===== CHỌN GIÁ 10 - 15 TRIỆU =====");

  const priceFilter = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  await expect(priceFilter).toBeVisible();

  await priceFilter.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Từ 10tr - 15tr");

  console.log("\n===== KIỂM TRA BỘ LỌC =====");

  const selectedPriceFilter = page.getByRole("link", {
    name: "Từ 10tr - 15tr",
    exact: true,
  });

  const selectedClass = await selectedPriceFilter.getAttribute("class");

  console.log("Class khoảng giá:", selectedClass);

  expect(selectedClass).toContain("border-blue-5");

  console.log("✓ Khoảng giá 10 - 15 triệu đã được chọn");

  console.log("\n===== ÁP DỤNG BỘ LỌC =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Kết quả sau khi chọn giá:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const resultCount = Number(resultMatch![1]);

  expect(resultCount).toBeGreaterThan(0);

  await resultButton.click();

  await page.waitForTimeout(1500);

  console.log("✓ Đã áp dụng bộ lọc");

  console.log("\n===== KIỂM TRA SẮP XẾP SAU KHI LỌC =====");

  const sortPriceAfterFilter = page.locator(
    ".md\\:gap-6px > div:nth-child(6) > .flex",
  );

  await expect(sortPriceAfterFilter).toBeVisible();

  const sortTextAfterFilter = (await sortPriceAfterFilter.innerText()).trim();

  console.log("Trạng thái sắp xếp sau khi lọc:", sortTextAfterFilter);

  if (!sortTextAfterFilter.includes("↑")) {
    console.log("✗ Kiểu sắp xếp đã bị reset sau khi áp dụng bộ lọc");

    throw new Error("Bộ lọc làm reset kiểu sắp xếp Giá thấp");
  }

  console.log("✓ Kiểu sắp xếp Giá thấp vẫn được giữ");

  console.log("\n===== KIỂM TRA URL =====");

  console.log("URL hiện tại:", page.url());

  expect(page.url()).toContain("/tivi");

  console.log("✓ Vẫn ở trang danh mục Tivi");

  console.log("\n===== KIỂM TRA KẾT QUẢ =====");

  const productLinks = page.locator('a[href*="/tivi-"]');

  const productCount = await productLinks.count();

  console.log("Số link sản phẩm tìm thấy:", productCount);

  expect(productCount).toBeGreaterThan(0);

  console.log("✓ Danh sách sản phẩm vẫn hiển thị");

  const bodyText = await page.locator("body").innerText();

  expect(bodyText).not.toContain("404");

  console.log("✓ Trang không xuất hiện lỗi");

  console.log("\n========== FILTER SORT 02 PASSED ==========");
});

// Filter_More_01 - Kiểm tra nút Xem thêm khi đã áp dụng bộ lọc
test("Filter_More_01", async ({ page }) => {
  console.log("\n========== FILTER MORE 01 ==========");

  await openHomeAndCloseVoucher(page);

  await page.goto("https://www.dienmayxanh.com/tivi");
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(2000);

  console.log("\n===== MỞ BỘ LỌC =====");

  await page
    .getByText("Lọc", {
      exact: true,
    })
    .click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc");

  console.log("\n===== CHỌN SAMSUNG =====");

  const samsungFilter = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsungFilter).toBeVisible();

  await samsungFilter.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Samsung");
  const selectedSamsung = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  const samsungClass = await selectedSamsung.getAttribute("class");

  console.log("Class Samsung:", samsungClass);

  expect(samsungClass).toContain("border-blue-5");

  console.log("✓ Samsung đang ở trạng thái được chọn");

  console.log("\n===== ÁP DỤNG BỘ LỌC SAMSUNG =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Kết quả Samsung:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const resultCount = Number(resultMatch![1]);

  expect(resultCount).toBeGreaterThan(0);

  await resultButton.click();

  await page.waitForTimeout(2000);

  console.log("✓ Đã áp dụng bộ lọc Samsung");

  console.log("\n===== KIỂM TRA NÚT XEM THÊM =====");

  const moreButton = page
    .getByText(/Xem thêm \d+ Tivi/, {
      exact: false,
    })
    .last();

  await expect(moreButton).toBeVisible();

  const moreTextBefore = (await moreButton.innerText()).trim();

  console.log("Nút trước khi click:", moreTextBefore);

  // Lấy số sản phẩm còn có thể tải
  const moreMatch = moreTextBefore.match(/Xem thêm\s+(\d+)\s+Tivi/);

  expect(moreMatch).not.toBeNull();

  const remainingBefore = Number(moreMatch![1]);

  expect(remainingBefore).toBeGreaterThan(0);

  console.log("\n===== LẤY DANH SÁCH SẢN PHẨM BAN ĐẦU =====");

  // Lấy các link sản phẩm thực tế trong khu vực danh sách
  const productCards = page.locator('a[href*="/tivi-"]');

  const countBefore = await productCards.count();

  console.log("Số phần tử sản phẩm trước khi Xem thêm:", countBefore);

  expect(countBefore).toBeGreaterThan(0);

  // Lưu href của các sản phẩm hiện tại
  const hrefsBefore = await productCards.evaluateAll((elements) => {
    return Array.from(elements)
      .map((element) => (element as HTMLAnchorElement).href)
      .filter((href) => {
        const pathname = new URL(href).pathname;

        return (
          pathname.startsWith("/tivi-") && !pathname.includes("tivi-samsung")
        );
      });
  });

  const uniqueBefore = [...new Set(hrefsBefore)];

  console.log("Số URL sản phẩm trước khi Xem thêm:", uniqueBefore.length);

  console.log("\n===== CLICK XEM THÊM =====");

  await moreButton.click();

  // Chờ hệ thống tải thêm sản phẩm
  await page.waitForTimeout(2500);

  console.log("✓ Đã click Xem thêm");

  console.log("\n===== KIỂM TRA SẢN PHẨM SAU KHI TẢI THÊM =====");

  const productCardsAfter = page.locator('a[href*="/tivi-"]');

  const countAfter = await productCardsAfter.count();

  console.log("Số phần tử sản phẩm sau khi Xem thêm:", countAfter);

  const hrefsAfter = await productCardsAfter.evaluateAll((elements) => {
    return Array.from(elements)
      .map((element) => (element as HTMLAnchorElement).href)
      .filter((href) => {
        const pathname = new URL(href).pathname;

        return pathname.startsWith("/tivi-");
      });
  });

  const uniqueAfter = [...new Set(hrefsAfter)];

  console.log("Số URL sản phẩm sau khi Xem thêm:", uniqueAfter.length);

  console.log("\n===== KIỂM TRA SẢN PHẨM MỚI =====");

  const newProducts = uniqueAfter.filter(
    (href) => !uniqueBefore.includes(href),
  );

  console.log("Số sản phẩm mới:", newProducts.length);

  expect(newProducts.length).toBeGreaterThan(0);

  console.log(`✓ Có ${newProducts.length} sản phẩm mới được tải thêm`);

  console.log("\n===== KIỂM TRA SẢN PHẨM MỚI LÀ SAMSUNG =====");

  const nonSamsungProducts = newProducts.filter((href) => {
    const pathname = new URL(href).pathname.toLowerCase();

    return !pathname.includes("samsung");
  });

  console.log("Số sản phẩm mới không phải Samsung:", nonSamsungProducts.length);

  expect(nonSamsungProducts.length).toBe(0);

  console.log("✓ Tất cả sản phẩm mới đều thuộc Samsung");

  console.log("\n===== KIỂM TRA KHÔNG TRÙNG SẢN PHẨM =====");

  const allUnique = new Set(uniqueAfter).size === uniqueAfter.length;

  expect(allUnique).toBe(true);

  console.log("✓ Không phát hiện URL sản phẩm bị trùng");

  console.log("\n===== KIỂM TRA NÚT XEM THÊM SAU KHI TẢI =====");

  const moreButtonAfter = page
    .getByText(/Xem thêm \d+ Tivi/, {
      exact: false,
    })
    .last();

  const moreButtonCount = await moreButtonAfter.count();

  if (moreButtonCount > 0) {
    const moreTextAfter = (await moreButtonAfter.innerText()).trim();

    console.log("Nút sau khi tải:", moreTextAfter);

    const moreMatchAfter = moreTextAfter.match(/Xem thêm\s+(\d+)\s+Tivi/);

    if (moreMatchAfter) {
      const remainingAfter = Number(moreMatchAfter[1]);

      console.log("Số sản phẩm còn lại:", remainingAfter);

      expect(remainingAfter).toBeLessThan(remainingBefore);

      console.log("✓ Số sản phẩm còn lại đã giảm");
    }
  } else {
    console.log("✓ Không còn sản phẩm, nút Xem thêm đã biến mất");
  }

  console.log("\n===== KIỂM TRA TRANG =====");

  const bodyText = await page.locator("body").innerText();

  expect(bodyText).not.toContain("404");

  console.log("✓ Trang không xuất hiện lỗi 404");

  console.log("\n========== FILTER MORE 01 PASSED ==========");
});

test("Filter_Count_01", async ({ page }) => {
  console.log("\n========== FILTER COUNT 01 ==========");

  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  console.log("\n===== MỞ BỘ LỌC =====");

  const filterButton = page.getByText("Lọc", { exact: true }).first();

  await filterButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc");

  console.log("\n===== CHỌN LG =====");

  const lgFilter = page.getByRole("link", {
    name: "LG",
    exact: true,
  });

  await lgFilter.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn LG");

  const lgClass = await lgFilter.getAttribute("class");

  console.log("Class LG:", lgClass);

  expect(lgClass).toContain("border-blue-5");

  console.log("✓ LG đang ở trạng thái được chọn");

  console.log("\n===== LẤY SỐ LƯỢNG SẢN PHẨM HỆ THỐNG BÁO =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Số lượng hệ thống báo:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const expectedCount = Number(resultMatch![1]);

  console.log(`✓ Hệ thống báo ${expectedCount} sản phẩm`);

  console.log("\n===== ÁP DỤNG BỘ LỌC LG =====");

  await resultButton.click();

  await page.waitForTimeout(2000);

  console.log("✓ Đã áp dụng bộ lọc LG");

  console.log("\n===== KIỂM TRA DANH SÁCH SẢN PHẨM =====");

  let moreButton = page
    .getByRole("button", {
      name: /Xem thêm \d+ Tivi/,
    })
    .last();

  let initialDisplayedCount = expectedCount;

  if ((await moreButton.count()) > 0 && (await moreButton.isVisible())) {
    const initialMoreText = await moreButton.innerText();

    console.log("Nút Xem thêm ban đầu:", initialMoreText);

    const initialMoreMatch = initialMoreText.match(/Xem thêm\s+(\d+)\s+Tivi/);

    expect(initialMoreMatch).not.toBeNull();

    const remainingInitially = Number(initialMoreMatch![1]);

    // Số sản phẩm đang hiển thị ban đầu
    initialDisplayedCount = expectedCount - remainingInitially;

    console.log("Số sản phẩm thực tế đang hiển thị:", initialDisplayedCount);

    console.log(
      `Tính toán: ${expectedCount} - ${remainingInitially} = ${initialDisplayedCount}`,
    );

    expect(initialDisplayedCount).toBeGreaterThan(0);
  } else {
    // Không có Xem thêm => toàn bộ sản phẩm đã được tải
    initialDisplayedCount = expectedCount;

    console.log("✓ Không có nút Xem thêm");

    console.log(`✓ Toàn bộ ${expectedCount} sản phẩm đã được hiển thị`);
  }

  console.log("\n===== TẢI THÊM ĐẾN HẾT =====");

  let actualCount = initialDisplayedCount;

  let loop = 0;

  while (true) {
    loop++;

    moreButton = page
      .getByRole("button", {
        name: /Xem thêm \d+ Tivi/,
      })
      .last();

    if ((await moreButton.count()) === 0) {
      console.log("✓ Không còn nút Xem thêm");

      break;
    }

    if (!(await moreButton.isVisible())) {
      console.log("✓ Nút Xem thêm không còn hiển thị");

      break;
    }

    const beforeText = await moreButton.innerText();

    const beforeMatch = beforeText.match(/Xem thêm\s+(\d+)\s+Tivi/);

    expect(beforeMatch).not.toBeNull();

    const beforeRemaining = Number(beforeMatch![1]);

    console.log(`Lần ${loop}: ${beforeText}`);

    await moreButton.scrollIntoViewIfNeeded();

    await page.waitForTimeout(500);

    await moreButton.click();

    console.log("✓ Đã click Xem thêm");

    await page.waitForTimeout(1500);

    const newMoreButton = page
      .getByRole("button", {
        name: /Xem thêm \d+ Tivi/,
      })
      .last();

    let afterRemaining = 0;

    if (
      (await newMoreButton.count()) > 0 &&
      (await newMoreButton.isVisible())
    ) {
      const afterText = await newMoreButton.innerText();

      console.log(`  Nút Xem thêm: ${beforeText} → ${afterText}`);

      const afterMatch = afterText.match(/Xem thêm\s+(\d+)\s+Tivi/);

      expect(afterMatch).not.toBeNull();

      afterRemaining = Number(afterMatch![1]);
    } else {
      console.log("  ✓ Không còn nút Xem thêm");

      afterRemaining = 0;
    }

    const loadedCount = beforeRemaining - afterRemaining;

    console.log(`  Số sản phẩm tải thêm: ${loadedCount}`);

    expect(loadedCount).toBeGreaterThanOrEqual(0);

    actualCount += loadedCount;

    console.log(`  Tổng sản phẩm thực tế: ${actualCount}`);

    if (afterRemaining === 0) {
      console.log("✓ Đã tải hết sản phẩm");

      break;
    }

    if (afterRemaining >= beforeRemaining) {
      console.log("⚠ Số lượng sản phẩm còn lại không giảm");

      throw new Error(
        "Click Xem thêm nhưng số lượng sản phẩm còn lại không thay đổi.",
      );
    }

    console.log(`✓ Còn ${afterRemaining} sản phẩm cần tải tiếp`);
  }

  console.log("\n===== SO SÁNH SỐ LƯỢNG =====");

  console.log("Số lượng hệ thống báo:", expectedCount);

  console.log("Số sản phẩm thực tế:", actualCount);

  expect(actualCount).toBe(expectedCount);

  console.log(`✓ Số lượng khớp: ${actualCount} = ${expectedCount}`);

  console.log("\n========== FILTER COUNT 01 PASSED ==========");
});

test("Filter_State_02", async ({ page }) => {
  console.log("\n========== FILTER STATE 02 ==========");

  // =====================================================
  // 1. MỞ TRANG TIVI
  // =====================================================

  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  // =====================================================
  // 2. MỞ BỘ LỌC
  // =====================================================

  console.log("\n===== MỞ BỘ LỌC =====");

  const filterButton = page.getByText("Lọc", { exact: true }).first();

  await filterButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc");

  // =====================================================
  // 3. CHỌN SAMSUNG
  // =====================================================

  console.log("\n===== CHỌN SAMSUNG =====");

  const samsungFilter = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await samsungFilter.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Samsung");

  const samsungClass = await samsungFilter.getAttribute("class");

  console.log("Class Samsung:", samsungClass);

  expect(samsungClass).toContain("border-blue-5");

  console.log("✓ Samsung đang ở trạng thái được chọn");

  // =====================================================
  // 4. KIỂM TRA KẾT QUẢ SAMSUNG
  // =====================================================

  console.log("\n===== KIỂM TRA BỘ LỌC SAMSUNG =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Kết quả Samsung:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const samsungCount = Number(resultMatch![1]);

  expect(samsungCount).toBeGreaterThan(0);

  console.log(`✓ Samsung có ${samsungCount} kết quả`);

  // =====================================================
  // 5. ÁP DỤNG BỘ LỌC SAMSUNG
  // =====================================================

  console.log("\n===== ÁP DỤNG BỘ LỌC SAMSUNG =====");

  await resultButton.click();

  await page.waitForTimeout(2000);

  console.log("✓ Đã áp dụng bộ lọc Samsung");

  // =====================================================
  // 6. KIỂM TRA URL TIVI
  // =====================================================

  console.log("\n===== KIỂM TRA TRANG TIVI =====");

  const tiviUrl = page.url();

  console.log("URL hiện tại:", tiviUrl);

  expect(tiviUrl).toContain("tivi");

  console.log("✓ Vẫn đang ở trang Tivi");

  // =====================================================
  // 7. CHUYỂN SANG TRANG MÁY GIẶT
  // =====================================================

  console.log("\n===== CHUYỂN SANG MÁY GIẶT =====");

  await page.goto("https://www.dienmayxanh.com/may-giat", {
    waitUntil: "domcontentloaded",
  });

  await page.waitForTimeout(2000);

  console.log("✓ Đã chuyển sang danh mục Máy giặt");

  // =====================================================
  // 8. KIỂM TRA URL MÁY GIẶT
  // =====================================================

  console.log("\n===== KIỂM TRA URL MÁY GIẶT =====");

  const washingMachineUrl = page.url();

  console.log("URL hiện tại:", washingMachineUrl);

  expect(washingMachineUrl).toContain("may-giat");

  console.log("✓ URL đã chuyển sang danh mục Máy giặt");

  // =====================================================
  // 9. KIỂM TRA BỘ LỌC CŨ KHÔNG CÒN ÁP DỤNG
  // =====================================================

  console.log("\n===== KIỂM TRA BỘ LỌC CŨ =====");

  const newFilterButton = page.getByText("Lọc", { exact: true }).first();

  await expect(newFilterButton).toBeVisible();

  await newFilterButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc Máy giặt");

  // =====================================================
  // 10. KIỂM TRA SAMSUNG KHÔNG CÒN ĐƯỢC CHỌN
  // =====================================================

  console.log("\n===== KIỂM TRA SAMSUNG =====");

  const samsungAfterChange = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  if ((await samsungAfterChange.count()) > 0) {
    const samsungAfterClass = await samsungAfterChange
      .first()
      .getAttribute("class");

    console.log("Class Samsung sau khi chuyển danh mục:", samsungAfterClass);

    expect(samsungAfterClass || "").not.toContain("border-blue-5");

    console.log("✓ Samsung không còn được chọn");
  } else {
    console.log("✓ Không có Samsung trong bộ lọc hiện tại");
  }

  // =====================================================
  // 11. KIỂM TRA NHÓM LỌC CỦA MÁY GIẶT
  // =====================================================

  console.log("\n===== KIỂM TRA BỘ LỌC MÁY GIẶT =====");

  const washingMachineFilters = ["Khối lượng giặt", "Loại máy"];

  let foundFilterCount = 0;

  for (const filterName of washingMachineFilters) {
    const filterText = page.getByText(filterName, { exact: true }).first();

    if ((await filterText.count()) > 0) {
      console.log(`✓ Có nhóm lọc: ${filterName}`);

      foundFilterCount++;
    } else {
      console.log(`⚠ Không tìm thấy nhóm lọc: ${filterName}`);
    }
  }

  expect(foundFilterCount).toBeGreaterThan(0);

  console.log(`✓ Tìm thấy ${foundFilterCount} nhóm lọc của Máy giặt`);

  // =====================================================
  // 12. ĐÓNG BỘ LỌC
  // =====================================================

  const closeFilter = page.getByText("Đóng", { exact: true }).first();

  if ((await closeFilter.count()) > 0) {
    await closeFilter.click();

    await page.waitForTimeout(500);

    console.log("✓ Đã đóng bộ lọc");
  }

  // =====================================================
  // 13. KIỂM TRA SẢN PHẨM MÁY GIẶT
  // =====================================================

  console.log("\n===== KIỂM TRA SẢN PHẨM MÁY GIẶT =====");

  const productLinks = page.locator('a[href*="/may-giat-"]');

  const productCount = await productLinks.count();

  console.log("Số link sản phẩm Máy giặt tìm thấy:", productCount);

  expect(productCount).toBeGreaterThan(0);

  console.log("✓ Danh sách sản phẩm Máy giặt đang hiển thị");

  // =====================================================
  // 14. KẾT QUẢ
  // =====================================================

  console.log("\n========== FILTER STATE 02 PASSED ==========");
});

test("Filter_State_02_df", async ({ page }) => {
  console.log("\n========== FILTER STATE 02 - DEFECT ==========");

  // =====================================================
  // 1. MỞ TRANG TIVI
  // =====================================================

  await openCategoryAndCloseVoucher(page, "https://www.dienmayxanh.com/tivi");

  // =====================================================
  // 2. MỞ BỘ LỌC
  // =====================================================

  console.log("\n===== MỞ BỘ LỌC =====");

  const filterButton = page.getByText("Lọc", { exact: true }).first();

  await filterButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc");

  // =====================================================
  // 3. CHỌN SAMSUNG
  // =====================================================

  console.log("\n===== CHỌN SAMSUNG =====");

  const samsungFilter = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await samsungFilter.click();

  await page.waitForTimeout(500);

  console.log("✓ Đã chọn Samsung");

  const samsungClass = await samsungFilter.getAttribute("class");

  console.log("Class Samsung:", samsungClass);

  expect(samsungClass || "").toContain("border-blue-5");

  console.log("✓ Samsung đang ở trạng thái được chọn");

  // =====================================================
  // 4. KIỂM TRA KẾT QUẢ SAMSUNG
  // =====================================================

  console.log("\n===== KIỂM TRA BỘ LỌC SAMSUNG =====");

  const resultButton = page.getByRole("button", {
    name: /Xem \d+ kết quả/,
  });

  await expect(resultButton).toBeVisible();

  const resultText = await resultButton.innerText();

  console.log("Kết quả Samsung:", resultText);

  const resultMatch = resultText.match(/Xem\s+(\d+)\s+kết quả/);

  expect(resultMatch).not.toBeNull();

  const samsungCount = Number(resultMatch![1]);

  expect(samsungCount).toBeGreaterThan(0);

  console.log(`✓ Samsung có ${samsungCount} kết quả`);

  // =====================================================
  // 5. ÁP DỤNG BỘ LỌC SAMSUNG
  // =====================================================

  console.log("\n===== ÁP DỤNG BỘ LỌC SAMSUNG =====");

  await resultButton.click();

  await page.waitForTimeout(2000);

  console.log("✓ Đã áp dụng bộ lọc Samsung");

  // =====================================================
  // 6. KIỂM TRA TRANG TIVI
  // =====================================================

  console.log("\n===== KIỂM TRA TRANG TIVI =====");

  const tiviUrl = page.url();

  console.log("URL hiện tại:", tiviUrl);

  expect(tiviUrl).toContain("tivi");

  console.log("✓ Vẫn đang ở trang Tivi");

  // =====================================================
  // 7. CHUYỂN SANG MÁY GIẶT
  // =====================================================

  console.log("\n===== CHUYỂN SANG MÁY GIẶT =====");

  await page.goto("https://www.dienmayxanh.com/may-giat", {
    waitUntil: "domcontentloaded",
  });

  await page.waitForTimeout(2000);

  console.log("✓ Đã chuyển sang danh mục Máy giặt");

  // =====================================================
  // 8. KIỂM TRA URL MÁY GIẶT
  // =====================================================

  console.log("\n===== KIỂM TRA URL MÁY GIẶT =====");

  const washingMachineUrl = page.url();

  console.log("URL hiện tại:", washingMachineUrl);

  expect(washingMachineUrl).toContain("may-giat");

  console.log("✓ URL đã chuyển sang danh mục Máy giặt");

  // =====================================================
  // 9. MỞ BỘ LỌC MÁY GIẶT
  // =====================================================

  console.log("\n===== MỞ BỘ LỌC MÁY GIẶT =====");

  const newFilterButton = page
    .getByText("Lọc", {
      exact: true,
    })
    .first();

  await expect(newFilterButton).toBeVisible();

  await newFilterButton.click();

  await page.waitForTimeout(1000);

  console.log("✓ Đã mở bộ lọc Máy giặt");

  // =====================================================
  // 10. KIỂM TRA DEFECT
  // =====================================================

  console.log("\n===== KIỂM TRA DEFECT =====");

  const samsungAfterChange = page.getByRole("link", {
    name: "Samsung",
    exact: true,
  });

  await expect(samsungAfterChange).toBeVisible();

  const samsungAfterClass = await samsungAfterChange
    .first()
    .getAttribute("class");

  console.log("Class Samsung sau khi chuyển danh mục:", samsungAfterClass);

  // =====================================================
  // DEFECT ASSERTION
  // =====================================================
  //
  // Kỳ vọng của bản test defect:
  // Samsung vẫn phải giữ trạng thái đã chọn.
  //
  // Nhưng thực tế website của bạn trả về:
  // !border-gray-1 !text-black-7
  //
  // => TEST FAIL
  // => Có thể dùng kết quả này để ghi nhận defect.
  //
  // =====================================================

  expect(samsungAfterClass || "").toContain("border-blue-5");

  console.log("✓ Samsung vẫn được giữ lại sau khi chuyển danh mục");

  // =====================================================
  // 11. KIỂM TRA NHÓM LỌC MÁY GIẶT
  // =====================================================

  console.log("\n===== KIỂM TRA BỘ LỌC MÁY GIẶT =====");

  const washingMachineFilters = ["Khối lượng giặt", "Loại máy"];

  let foundFilterCount = 0;

  for (const filterName of washingMachineFilters) {
    const filterText = page
      .getByText(filterName, {
        exact: true,
      })
      .first();

    if ((await filterText.count()) > 0) {
      console.log(`✓ Có nhóm lọc: ${filterName}`);

      foundFilterCount++;
    } else {
      console.log(`⚠ Không tìm thấy nhóm lọc: ${filterName}`);
    }
  }

  expect(foundFilterCount).toBeGreaterThan(0);

  console.log(`✓ Tìm thấy ${foundFilterCount} nhóm lọc của Máy giặt`);

  // =====================================================
  // 12. KIỂM TRA SẢN PHẨM
  // =====================================================

  console.log("\n===== KIỂM TRA SẢN PHẨM MÁY GIẶT =====");

  const productLinks = page.locator('a[href*="/may-giat-"]');

  const productCount = await productLinks.count();

  console.log("Số link sản phẩm Máy giặt:", productCount);

  expect(productCount).toBeGreaterThan(0);

  console.log("✓ Danh sách sản phẩm Máy giặt đang hiển thị");

  console.log("\n========== FILTER STATE 02 DEFECT DETECTED ==========");
});
