---
title: "Thiết kế hệ thống tính tiền trọ 6 bậc EVN, chống trùng hóa đơn và tạo mã VietQR chuẩn EMVCo"
description: "Cách mình xây dựng bộ mã hóa VietQR NAPAS 247 kèm CRC-16/CCITT-FALSE chạy offline, tính điện 6 bậc EVN, chống xuất trùng hóa đơn bằng UNIQUE constraint và tách quyền Chủ trọ với Khách thuê."
pubDate: 2026-12-03
category: "Bảo mật & Backend"
readingTime: "7 phút đọc"
featured: true
---

Khi làm **TroFlow**, ứng dụng quản lý phòng trọ và thu tiền hàng tháng cho chủ trọ tại khu sinh viên, bài toán đặt ra là làm sao vừa tính chính xác hóa đơn điện nước, vừa sinh được mã chuyển khoản **VietQR điền sẵn đúng số tiền và nội dung** mà không phụ thuộc vào dịch vụ bên thứ ba.

## Chống xuất trùng hóa đơn bằng Idempotency và UNIQUE Constraint

Trong nghiệp vụ thực tế, thao tác nguy hiểm nhất khi chốt tiền phòng hàng tháng là bấm nhầm hai lần hoặc gửi trùng request mạng khiến cùng một phòng bị lập hai hóa đơn cho cùng một tháng.

Thay vì chỉ kiểm tra qua loa trên giao diện, TroFlow bảo vệ ở cả hai lớp:
- Lớp miền dữ liệu sinh khóa xác định `idempotencyKey` từ `roomId` và `billingMonth` (`room-p201::2026-12`).
- Lớp cơ sở dữ liệu (`db/schema.sql` trên PostgreSQL và `src/server/db.ts` trên SQLite) đặt ràng buộc **`UNIQUE (room_id, billing_month)`** ngay trong bảng `invoices`.

Khi có request trùng tháng, SQLite hoặc PostgreSQL từ chối ghi ngay lập tức và tầng Hono REST API trả về mã **`409 Conflict`** kèm thông báo rõ ràng.

<div class="diagram-box">
<svg viewBox="0 0 760 255" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ luồng lập hóa đơn và sinh mã VietQR trong TroFlow: Kiểm tra chỉ số, Kiểm tra trùng tháng, Tính điện nước và Mã hóa EMVCo TLV">
<rect x="18" y="34" width="160" height="86" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="98" y="68" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">1. Chốt chỉ số</text>
<text x="98" y="90" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Chặn số mới &lt; số cũ</text>
<line x1="178" y1="77" x2="218" y2="77" stroke="var(--accent)" stroke-width="2"/>
<polygon points="218,72 228,77 218,82" fill="var(--accent)"/>
<rect x="228" y="24" width="175" height="106" rx="8" fill="var(--surface-subtle)" stroke="var(--accent)" stroke-width="1.8"/>
<text x="315" y="56" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">2. Idempotency Guard</text>
<text x="315" y="79" text-anchor="middle" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="11">UNIQUE(room_id, month)</text>
<text x="315" y="102" text-anchor="middle" fill="var(--accent)" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600">Trùng trả 409 Conflict</text>
<line x1="403" y1="77" x2="443" y2="77" stroke="var(--accent)" stroke-width="2"/>
<polygon points="443,72 453,77 443,82" fill="var(--accent)"/>
<rect x="453" y="34" width="135" height="86" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="520" y="68" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">3. Tính biểu giá</text>
<text x="520" y="90" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Cố định / 6 bậc EVN</text>
<line x1="588" y1="77" x2="618" y2="77" stroke="var(--accent)" stroke-width="2"/>
<polygon points="618,72 628,77 618,82" fill="var(--accent)"/>
<rect x="628" y="34" width="114" height="86" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="685" y="68" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">4. VietQR TLV</text>
<text x="685" y="90" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Tag 38 + CRC-16</text>
<rect x="195" y="162" width="370" height="68" rx="8" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
<text x="380" y="191" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Thanh toán từng phần tự động cập nhật QR</text>
<text x="380" y="213" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">PAID_VND tăng, Tag 54 tự giảm đúng số dư còn lại</text>
</svg>
<p class="diagram-caption">Quy trình phát hành hóa đơn chống trùng và tái tạo mã VietQR khi thu từng phần.</p>
</div>

## Hỗ trợ song song giá cố định và 6 bậc điện sinh hoạt EVN

Ở các khu trọ thực tế, có nơi thu giá điện cố định (ví dụ 3.800 đ/kWh), có nơi thu đúng 6 bậc sinh hoạt của EVN để công khai minh bạch với sinh viên. Hàm `calculateElectricityCost` trả về danh sách từng bậc tiêu thụ để người thuê nhìn rõ từng mốc kWh:

```typescript
for (const tier of pricing.evnTiers) {
  if (remaining <= 0) break;
  const tierUsage = tier.limitKwh === null ? remaining : Math.min(remaining, tier.limitKwh);
  const subtotal = tierUsage * tier.priceVnd;
  breakdown.push({
    label: tier.label,
    kwh: tierUsage,
    unitPriceVnd: tier.priceVnd,
    subtotalVnd: subtotal,
  });
  totalVnd += subtotal;
  remaining -= tierUsage;
}
```

Trước bước tính tiền, hàm `validateMeterReadings` kiểm tra chặt điều kiện `newElectric >= prevElectric` và `newWater >= prevWater` ở cả giao diện lẫn endpoint `/api/invoices/generate`.

## Tự mã hóa VietQR EMVCo NAPAS 247 và CRC-16/CCITT-FALSE

Thay vì gọi API ngoài để tải ảnh QR, `src/core/vietqr.ts` tự đóng gói chuỗi chuẩn EMVCo Tag-Length-Value (TLV):
- Tag `00` = `01`, Tag `01` = `12` (QR động có gắn số tiền).
- Tag `38` chứa mã định danh NAPAS `A000000727`, mã BIN ngân hàng 6 chữ số (như `970422` cho MB Bank), số tài khoản và mã dịch vụ `QRIBFTTA`.
- Tag `53` = `704` (đơn vị tiền VND), Tag `54` = số tiền còn phải thu, Tag `58` = `VN`.
- Tag `62` chứa nội dung chuyển khoản đã bỏ dấu tiếng Việt qua `normalizeTransferMemo`.
- Tag `63` gắn mã kiểm tra lỗi **CRC-16/CCITT-FALSE** (`poly = 0x1021`, `init = 0xFFFF`):

```typescript
export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
```

Khi chủ trọ xác nhận người thuê mới chuyển cọc một phần, `applyInvoicePayment` cập nhật trạng thái sang `PARTIAL` và tự sinh lại mã VietQR mới với Tag `54` bằng đúng số dư còn thiếu.

## Cô lập dữ liệu Khách thuê và Chủ trọ (RBAC)

Toàn bộ API trong `src/server/app.ts` kiểm thực qua Bearer token ký bằng HMAC-SHA256 (`src/server/auth.ts`). Khi tài khoản mang vai trò `TENANT`, mọi truy vấn tới `GET /api/rooms` và `GET /api/invoices` chỉ trả về đúng phòng gắn trong token, còn các thao tác tổng hợp doanh thu, thêm phòng, lập hóa đơn hoặc xác nhận đã thu đều chặn cứng với HTTP `403`.
