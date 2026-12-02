---
title: "Thiết kế mô hình CSDL quản lý ca làm và chấm công nhân viên bằng SQL Server"
description: "Phân tích cấu trúc 4 bảng STAFF, SHIFT, SCHEDULES, TIMECARD bằng T-SQL, cách đặt ràng buộc toàn vẹn, đánh index theo ngày làm và xử lý ca đêm qua 0 giờ bằng Node.js."
pubDate: 2026-06-26
category: "Cơ sở dữ liệu"
readingTime: "6 phút đọc"
featured: true
---

Trong đồ án môn Cơ sở dữ liệu (`DBI_Staff_Shift_Management`), yêu cầu cốt lõi là thiết kế một hệ thống lưu trữ lịch làm việc và dữ liệu chấm công hàng ngày của nhân viên sao cho **đủ chuẩn quan hệ (normalized)**, dễ giải thích qua ERD, có dữ liệu giả lập để kiểm thử và kèm theo script xử lý tính giờ công thực tế.

Dưới đây là cách mình tổ chức lược đồ SQL Server (`01_Schema.sql`) và bộ xử lý ca đêm trong Node.js (`process_timecards.js`).

## Phân tích 4 thực thể và quan hệ Nhiều-Nhiều

Thay vì nhét chung thông tin nhân viên, tên ca và giờ ra vào vào một bảng phẳng (dẫn tới dư thừa dữ liệu khi nhân viên làm lặp lại nhiều ca), mô hình được tách thành 4 bảng độc lập:

- **STAFF**: Lưu thông tin nhân viên (`UserID`, `FullName`, `Role`, `HourlyRate`).
- **SHIFT**: Định nghĩa khung ca cố định (`ShiftID`, `ShiftName`, `Time_Range`).
- **SCHEDULES**: Bảng trung gian (junction table) biểu diễn quan hệ **nhiều với nhiều (M-N)** giữa `STAFF` và `SHIFT`, vì một nhân viên có thể đăng ký nhiều ca và một ca có nhiều nhân viên đảm nhận.
- **TIMECARD**: Ghi nhận lịch sử chấm công thực tế theo ngày (`WorkDate`, `CheckIn`, `CheckOut`) gắn với khóa ngoại tới `STAFF` và `SHIFT`.

<div class="diagram-box">
<svg viewBox="0 0 760 285" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ quan hệ thực thể 4 bảng STAFF, SCHEDULES, SHIFT và TIMECARD trong hệ thống Staff Shift Management">
<rect x="24" y="28" width="205" height="118" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<rect x="24" y="28" width="205" height="32" rx="8" fill="var(--accent)"/>
<text x="126" y="49" text-anchor="middle" fill="var(--accent-ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">STAFF</text>
<text x="38" y="82" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="12">PK UserID (INT)</text>
<text x="38" y="103" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">FullName, Role</text>
<text x="38" y="124" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">HourlyRate &gt; 0</text>
<rect x="282" y="28" width="196" height="96" rx="8" fill="var(--surface-subtle)" stroke="var(--accent)" stroke-width="1.6"/>
<rect x="282" y="28" width="196" height="32" rx="8" fill="var(--surface)" stroke="var(--border)" stroke-width="1"/>
<text x="380" y="49" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">SCHEDULES (M-N)</text>
<text x="296" y="82" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="12">PK,FK UserID</text>
<text x="296" y="103" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="12">PK,FK ShiftID</text>
<rect x="531" y="28" width="205" height="110" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<rect x="531" y="28" width="205" height="32" rx="8" fill="var(--accent)"/>
<text x="633" y="49" text-anchor="middle" fill="var(--accent-ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">SHIFT</text>
<text x="545" y="82" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="12">PK ShiftID (INT)</text>
<text x="545" y="103" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">ShiftName</text>
<text x="545" y="124" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">Time_Range</text>
<rect x="245" y="168" width="270" height="102" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<rect x="245" y="168" width="270" height="30" rx="8" fill="var(--surface)" stroke="var(--border)" stroke-width="1"/>
<text x="380" y="188" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">TIMECARD (IDX_WorkDate)</text>
<text x="260" y="219" fill="var(--ink)" font-family="JetBrains Mono, monospace" font-size="12">PK TimecardID, WorkDate</text>
<text x="260" y="240" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">CheckIn (TIME), CheckOut (TIME)</text>
<text x="260" y="259" fill="var(--ink-muted)" font-family="JetBrains Mono, monospace" font-size="12">FK UserID, FK ShiftID</text>
<line x1="229" y1="76" x2="282" y2="76" stroke="var(--ink-muted)" stroke-width="1.8"/>
<line x1="478" y1="76" x2="531" y2="76" stroke="var(--ink-muted)" stroke-width="1.8"/>
<line x1="126" y1="146" x2="126" y2="219" stroke="var(--ink-muted)" stroke-width="1.6"/>
<line x1="126" y1="219" x2="245" y2="219" stroke="var(--ink-muted)" stroke-width="1.6"/>
<line x1="633" y1="138" x2="633" y2="219" stroke="var(--ink-muted)" stroke-width="1.6"/>
<line x1="633" y1="219" x2="515" y2="219" stroke="var(--ink-muted)" stroke-width="1.6"/>
</svg>
<p class="diagram-caption">Lược đồ quan hệ 4 bảng chuẩn hóa trong SQL Server (01_Schema.sql).</p>
</div>

## Ràng buộc toàn vẹn và Index trong T-SQL

Các ràng buộc miền giá trị và toàn vẹn tham chiếu được khai báo trực tiếp trong DDL để dữ liệu sai không thể lọt vào bảng ngay từ tầng CSDL:

- `CHECK (HourlyRate > 0)` trên bảng `STAFF` chặn mọi mức lương giờ bằng `0` hoặc âm.
- Khóa chính kép `PRIMARY KEY (UserID, ShiftID)` trên `SCHEDULES` đảm bảo một nhân viên không bị phân trùng vào cùng một ca hai lần.
- `ON DELETE CASCADE` trên `SCHEDULES` tự động dọn phân ca nếu nhân viên nghỉ việc hoặc ca làm bị hủy, trong khi `TIMECARD` giữ khóa ngoại mặc định (không cascade xóa) để bảo toàn lịch sử chấm công phục vụ đối soát lương.
- Index `IDX_WorkDate` trên cột `TIMECARD(WorkDate)` tối ưu hóa các câu lệnh lọc công theo ngày hoặc theo tháng khi bảng phình lớn.

```sql
CREATE TABLE STAFF (
    UserID INT PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Role NVARCHAR(50),
    HourlyRate DECIMAL(10, 2) CHECK (HourlyRate > 0)
);
GO

CREATE TABLE SCHEDULES (
    UserID INT,
    ShiftID INT,
    PRIMARY KEY (UserID, ShiftID),
    FOREIGN KEY (UserID) REFERENCES STAFF(UserID) ON DELETE CASCADE,
    FOREIGN KEY (ShiftID) REFERENCES SHIFT(ShiftID) ON DELETE CASCADE
);
GO

CREATE TABLE TIMECARD (
    TimecardID INT PRIMARY KEY,
    WorkDate DATE NOT NULL,
    CheckIn TIME NOT NULL,
    CheckOut TIME NOT NULL,
    UserID INT,
    ShiftID INT,
    FOREIGN KEY (UserID) REFERENCES STAFF(UserID),
    FOREIGN KEY (ShiftID) REFERENCES SHIFT(ShiftID)
);
GO

CREATE INDEX IDX_WorkDate ON TIMECARD(WorkDate);
GO
```

## Bẫy ca đêm qua 0 giờ và cách xử lý ở tầng Node.js

Khi lưu giờ vào và giờ ra bằng kiểu `TIME` (`CheckIn`, `CheckOut`) thay vì `DATETIME2`, một trường hợp hay gây lỗi là **ca làm việc vắt qua nửa đêm**: ví dụ nhân viên check-in lúc `22:00:00` và check-out lúc `06:00:00` sáng hôm sau.

Nếu lấy thẳng `CheckOut - CheckIn`, số phút bị âm (`360 - 1320 = -960` phút, tương đương `-16` giờ). Trong script `nodejs/process_timecards.js`, logic tính tổng giờ tự động cộng bù `24 * 60` phút khi `totalMins < 0`, đồng thời phân loại trạng thái `Late` hoặc `On Time` trước khi xuất bảng tổng hợp `processed_timecards.csv`:

```javascript
function calculateTotalHours(checkIn, checkOut) {
    const [inHours, inMins] = checkIn.split(':').map(Number);
    const [outHours, outMins] = checkOut.split(':').map(Number);

    let totalMins = (outHours * 60 + outMins) - (inHours * 60 + inMins);
    // Nếu Checkout nhỏ hơn Checkin (ví dụ ca đêm qua ngày hôm sau)
    if (totalMins < 0) {
        totalMins += 24 * 60;
    }

    return (totalMins / 60).toFixed(2);
}
```

Cách tách biệt này giúp schema CSDL giữ được sự gọn nhẹ khi học và trình bày (`WorkDate`, `CheckIn`, `CheckOut`), nhưng vẫn tính đúng 8.00 giờ cho ca đêm `22:00` đến `06:00` ở bước tổng hợp bảng lương.

## Hướng phát triển tiếp theo

Ở phiên bản mở rộng cho doanh nghiệp thực tế, có thể nâng cấp thêm 2 điểm từ nền tảng 4 bảng hiện tại:

1. Chuyển `CheckIn` và `CheckOut` sang `DATETIME2` hoặc thêm cột `ShiftEndOffsetDays` để hỗ trợ ca tăng ca kéo dài hơn 24 giờ.
2. Tạo **Stored Procedure** hoặc **View** tổng hợp lương tháng trực tiếp trong SQL Server bằng `DATEDIFF(MINUTE, ...)` kết hợp `STAFF.HourlyRate` thay vì chỉ tính ngoài file Node.js.
