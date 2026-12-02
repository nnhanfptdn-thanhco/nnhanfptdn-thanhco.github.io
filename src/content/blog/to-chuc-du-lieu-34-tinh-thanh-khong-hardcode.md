---
title: "Tổ chức danh mục 34 tỉnh thành và trường đại học Việt Nam không hardcode"
description: "Kinh nghiệm tách dữ liệu địa giới hành chính 2 cấp mới, giữ từ khóa quận/huyện cũ để tìm kiếm không gãy, chuẩn hóa tiếng Việt và thiết kế Empty State sạch không dùng dữ liệu ảo."
pubDate: 2026-11-20
category: "Kỹ thuật phần mềm"
readingTime: "6 phút đọc"
featured: false
---

Một lỗi phổ biến khi làm ứng dụng thương mại hoặc đăng tin theo khu vực ở Việt Nam là **gắn cứng danh sách tỉnh thành, quận huyện hoặc trường học ngay trong code UI**. Khi địa giới hành chính thay đổi hoặc cần mở rộng thêm cơ sở mới, lập trình viên phải lục từng file JSX để sửa.

Trong dự án **ChoPass.vn**, toàn bộ danh mục địa giới và trường học được tách ra thành dữ liệu có cấu trúc, tuân thủ **mô hình hành chính 2 cấp từ 01/07/2025 (34 tỉnh/thành phố, bỏ cấp quận/huyện)** nhưng vẫn đảm bảo sinh viên tìm kiếm theo thói quen cũ không bị "lạc".

## Tách dữ liệu khỏi mã nguồn thành JSON chuẩn hóa

Thay vì mảng `<option>` cứng trong component, thư mục `data/` quản lý riêng 4 tệp dữ liệu:

- `data/provinces_34.json`: Danh sách 34 Tỉnh và Thành phố trực thuộc Trung ương sau sáp nhập, kèm trường `effectiveDate` và mảng `searchKeywords`.
- `data/communes_wards.json`: Danh sách phường, xã và khu vực làng đại học liên kết qua `provinceCode`.
- `data/universities_vietnam.json`: Danh mục các trường đại học, cao đẳng, học viện toàn quốc kèm phân hiệu (`campuses`), tên miền email trường (`emailDomains`) và cụm ký túc xá/khu trọ phổ biến (`dorms`).
- `data/categories.json`: Danh mục ngành hàng đồ cũ sinh viên.

Dưới đây là cấu trúc thực tế của một trường đại học và một đơn vị phường trong hệ thống:

```json
{
  "code": "FPT-DN",
  "name": "Trường Đại học FPT - Phân hiệu Đà Nẵng",
  "shortName": "FPT-DN",
  "provinceCode": "48",
  "wardCode": "20245",
  "campuses": [
    {
      "id": "c1",
      "name": "FPT City Đà Nẵng",
      "provinceCode": "48",
      "wardCode": "20245",
      "address": "Khu đô thị FPT City, P. Hòa Hải, Q. Ngũ Hành Sơn, Đà Nẵng"
    }
  ],
  "emailDomains": ["fpt.edu.vn", "fe.edu.vn"],
  "dorms": [
    "KTX FPT City Đà Nẵng",
    "Khu căn hộ FPT Plaza 1",
    "Khu căn hộ FPT Plaza 2",
    "Khu trọ Làng Đại học Hòa Quý"
  ]
}
```

Khi thêm một phân hiệu hoặc cập nhật tên miền email sinh viên, ta chỉ cần cập nhật tệp JSON và chạy lại unit test xác thực schema.

## Giữ từ khóa quận, huyện cũ để hỗ trợ tìm kiếm

Mặc dù mô hình hành chính 2 cấp bỏ cấp quận/huyện khỏi luồng lưu trữ chính (`province` -> `ward`), sinh viên vẫn có thói quen gõ những cụm từ quen thuộc như `"thu duc"`, `"quan 9"`, hay `"sai gon"`.

Nếu xóa sạch các tên gọi cũ khỏi bộ lọc, trải nghiệm tìm kiếm sẽ bị hụt kết quả. Cách xử lý trong `communes_wards.json` là lưu rõ trường `oldDistrictName` và `searchKeywords` ở tầng metadata tìm kiếm:

```json
{
  "code": "26840",
  "name": "Phường Tăng Nhơn Phú A",
  "provinceCode": "79",
  "type": "phuong",
  "oldDistrictName": "Thành phố Thủ Đức (Quận 9 cũ)",
  "effectiveDate": "2025-07-01",
  "replacedBy": null,
  "searchKeywords": ["tang nhon phu a", "quan 9", "giao thong van tai", "ptit"]
}
```

Dữ liệu hiển thị trên tin đăng luôn sạch sẽ theo chuẩn hành chính 2 cấp mới, còn thanh tìm kiếm vẫn bắt trúng khi người dùng nhập tên gọi quen thuộc hoặc viết tắt tên trường (`spkt`, `ptit`, `dhqg`).

## Chuẩn hóa tiếng Việt và sinh search tokens cho Firestore

Firestore không hỗ trợ tìm kiếm full-text có dấu hoặc sai dấu linh hoạt như PostgreSQL hay Elasticsearch. Để người dùng gõ `"ban phim co"` vẫn tìm ra tin `"Bàn phím cơ"`, mình viết hàm `normalizeVi` dùng chuẩn Unicode `NFD` để tách dấu thanh tổ hợp, xử lý riêng chữ `đ`/`Đ`, rồi sinh bộ `searchTokens` giới hạn tối đa 60 phần tử trên mỗi tin đăng (`src/lib/search/normalize.ts`):

```typescript
export function normalizeVi(str: string | null | undefined): string {
  if (!str) return "";

  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Bỏ dấu thanh tổ hợp
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .replace(/[^\w\s]/g, " ") // Bỏ ký tự đặc biệt, emoji
    .replace(/\s+/g, " ") // Gộp nhiều khoảng trắng
    .trim();
}
```

Khi tạo `searchTokens`, thuật toán ưu tiên đưa **toàn bộ từ đầy đủ** của tiêu đề, hãng/model và danh mục vào `Set` trước, sau đó mới bổ sung cụm 2 từ liền nhau và tiền tố 2 đến 10 ký tự. Thứ tự ưu tiên này giúp tránh lỗi bị cắt mất từ khóa quan trọng ở cuối tiêu đề khi chạm trần 60 tokens.

## Triết lý No Fake Data và kiểm thử tự động

Nhiều đồ án sinh viên mắc thói quen nhồi tin đăng giả hoặc tài khoản ảo vào cơ sở dữ liệu production để trang chủ nhìn "đông vui". Tuy nhiên, với nền tảng đề cao **100% sinh viên đã xác minh thẻ**, dữ liệu giả phá vỡ niềm tin của người dùng ngay từ lần đầu mở web.

Thay vào đó, ChoPass.vn áp dụng nguyên tắc **No Fake Data**:
- Cơ sở dữ liệu production sạch 100%, không chứa tin ảo.
- Khi khu vực hoặc trường học chưa có món đồ nào được đăng, giao diện hiển thị **Empty State** rõ ràng kèm lời mời *"Đăng món đồ đầu tiên của trường bạn"*.
- Toàn bộ logic chuẩn hóa tìm kiếm và tra cứu trường học đều được phủ bởi unit test (`tests/search-normalize.test.ts` và `tests/universities-search.test.ts`) chạy tự động trong bộ Vitest trước mỗi lần build.
