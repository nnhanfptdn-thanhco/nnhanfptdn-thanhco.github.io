---
title: "Thiết kế Firestore & Cloud Storage Security Rules cho ChoPass.vn dưới giới hạn 2 lượt đọc"
description: "Cách mình kiến trúc phân quyền Server-only, cô lập dữ liệu liên hệ chống cào số điện thoại, dùng uploadSessions hợp lệ và kiểm thử 19 kịch bản bảo mật trên Firebase Emulator."
pubDate: 2026-11-26
category: "Bảo mật & Backend"
readingTime: "8 phút đọc"
featured: true
---

Khi xây dựng **ChoPass.vn** (`PASS-Sinh-Vi-n`), nền tảng chuyển nhượng đồ cũ dành riêng cho sinh viên Việt Nam, bài toán lớn nhất không nằm ở giao diện mà ở **bảo mật thông tin cá nhân và chống lạm dụng tài nguyên**:

1. Làm sao ngăn môi giới hoặc bot cào toàn bộ số điện thoại, Zalo và địa chỉ phòng trọ của người bán từ trình duyệt?
2. Làm sao lưu ảnh thẻ sinh viên phục vụ duyệt tài khoản mà vẫn tuân thủ chặt quyền riêng tư?
3. Làm sao giữ mọi luật kiểm tra trên Cloud Storage ở mức **tối đa 2 lệnh gọi Firestore** (`firestore.get` / `firestore.exists`) theo giới hạn production của Firebase?

Bài viết này ghi lại cách mình thiết kế kiến trúc phân quyền và kiểm chứng bằng bộ test tự động.

## Tại sao không thể cho phép client ghi trực tiếp vào Firestore

Ở mô hình Firebase cơ bản, client thường dùng SDK để `addDoc` hoặc `updateDoc` thẳng vào collection `listings` hoặc `users`. Tuy nhiên, với một sàn giao dịch cần **kiểm duyệt thẻ sinh viên** và **kiểm soát trạng thái giữ chỗ**, cho phép client ghi trực tiếp tạo ra nhiều rủi ro:

- Người dùng có thể tự sửa trường `status` của tin đăng hoặc bỏ qua giới hạn số tin đang hoạt động.
- Kẻ xấu có thể ghi đè lịch sử giao dịch hoặc tạo hội thoại giả mạo thành viên khác.
- Khó đảm bảo tính nguyên tử (atomicity) khi vừa tạo tin, vừa cập nhật bộ đếm slot và khóa trùng tiêu đề.

Vì vậy, trong `firestore.rules`, gần như toàn bộ thao tác ghi được khóa chặt với `allow write: if false;` và chuyển về các **Next.js App Router Route Handlers** sử dụng **Firebase Admin SDK** sau khi xác thực Firebase ID Token (`Authorization: Bearer <idToken>`).

<div class="diagram-box">
<svg viewBox="0 0 760 270" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sơ đồ luồng phân quyền ChoPass.vn: Client gọi Server API xác thực ID Token, ghi qua Admin SDK vào Firestore và cấp Upload Session cho Cloud Storage">
<rect x="20" y="34" width="165" height="84" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="102" y="68" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">Client (Next.js)</text>
<text x="102" y="92" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Firebase ID Token</text>
<line x1="185" y1="76" x2="255" y2="76" stroke="var(--accent)" stroke-width="2"/>
<polygon points="255,71 267,76 255,81" fill="var(--accent)"/>
<rect x="267" y="24" width="210" height="104" rx="8" fill="var(--surface-subtle)" stroke="var(--accent)" stroke-width="1.8"/>
<text x="372" y="56" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">API Route Handlers</text>
<text x="372" y="79" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Admin SDK + Zod + HMAC</text>
<text x="372" y="100" text-anchor="middle" fill="var(--accent)" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="600">Kiểm tra quyền &amp; Quota</text>
<line x1="477" y1="54" x2="555" y2="54" stroke="var(--accent)" stroke-width="2"/>
<polygon points="555,49 567,54 555,59" fill="var(--accent)"/>
<rect x="567" y="18" width="173" height="72" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="653" y="48" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Firestore Collections</text>
<text x="653" y="70" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">listingsPrivate cô lập</text>
<line x1="372" y1="128" x2="372" y2="178" stroke="var(--ink-muted)" stroke-width="1.5" stroke-dasharray="4 4"/>
<line x1="372" y1="178" x2="555" y2="178" stroke="var(--accent)" stroke-width="2"/>
<polygon points="555,173 567,178 555,183" fill="var(--accent)"/>
<text x="466" y="168" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">uploadSessions (1 get)</text>
<rect x="567" y="138" width="173" height="82" rx="8" fill="var(--surface-subtle)" stroke="var(--border)" stroke-width="1.5"/>
<text x="653" y="169" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Cloud Storage</text>
<text x="653" y="191" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">private/cards/{uid}</text>
<text x="653" y="209" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Signed URL 5 phút</text>
<rect x="20" y="152" width="235" height="72" rx="8" fill="var(--surface)" stroke="var(--border)" stroke-width="1.5"/>
<text x="137" y="182" text-anchor="middle" fill="var(--ink)" font-family="Plus Jakarta Sans, sans-serif" font-size="13" font-weight="700">Client đọc trực tiếp bị chặn</text>
<text x="137" y="204" text-anchor="middle" fill="var(--ink-muted)" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Chỉ xem liên hệ qua /api/listings/contact</text>
</svg>
<p class="diagram-caption">Kiến trúc tách luồng đọc công khai, dữ liệu nhạy cảm (listingsPrivate) và phiên tải tệp (uploadSessions).</p>
</div>

## Cô lập dữ liệu nhạy cảm bằng Option A

Thay vì lưu số Zalo, số điện thoại và địa chỉ phòng trọ bên trong document `listings/{listingId}` (vốn cho phép đọc công khai để hiển thị danh sách), hệ thống tách toàn bộ thông tin liên hệ sang `listingsPrivate/{listingId}`.

Ngay cả khi người mua đã bấm giữ chỗ (`confirmedBuyerId`), rule cũng **không cho đọc trực tiếp qua client SDK**:

```javascript
// 6. listingsPrivate: OPTION A: Cấm buyer đọc trực tiếp qua SDK;
// chỉ chủ tin hoặc Admin đọc; buyer qua /api/listings/contact
match /listingsPrivate/{listingId} {
  allow read: if isAuthenticated() && (
    resource.data.sellerId == request.auth.uid ||
    isAdmin()
  );
  allow write: if false;
}
```

Nhờ vậy, mọi lượt mở khóa thông tin liên hệ đều phải đi qua endpoint `/api/listings/contact`, kiểm tra trạng thái xác minh thẻ sinh viên của người mua và ghi nhận audit log vào `contactViewLogs` (collection mà chỉ Admin mới đọc được).

Tương tự, toàn bộ các collection phục vụ khóa đồng thời và hàng đợi nội bộ như `sellerListingStats`, `activeReservationLocks`, `pendingDeletions`, `deadLetterAlerts`, và `studentIdHashes` đều bị khóa `allow read, write: if false;` đối với mọi client.

## Băm mã số sinh viên với HMAC-SHA256 phía server

Để ngăn một thẻ sinh viên bị dùng để đăng ký nhiều tài khoản ảo mà **không cần lưu số thẻ thô lâu dài**, server tính mã băm `HMAC-SHA256` từ tổ hợp `schoolCode:studentId` và khóa bí mật `STUDENT_ID_HMAC_SECRET`.

Một điểm quan trọng là bước chuẩn hóa chuỗi `NFKC` trước khi băm để chặn các biến thể ký tự full-width hoặc homoglyph:

```typescript
export function computeStudentIdHash(schoolCode: string, studentId: string): string {
  const secret = process.env.STUDENT_ID_HMAC_SECRET;
  if (!secret && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("LỖI BẢO MẬT: STUDENT_ID_HMAC_SECRET chưa được cấu hình ở môi trường production.");
  }
  const effectiveSecret = secret || "dev-fallback-cho-pass-sv-secret-key-32-chars!!";
  // Chuẩn hóa NFKC triệt để: chống ký tự full-width, homoglyph, loại bỏ ký tự đặc biệt
  const norm = (s: string) => (s || "").normalize("NFKC").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const cleanSchool = norm(schoolCode);
  const cleanId = norm(studentId);
  const normalizedInput = `${cleanSchool}:${cleanId}`;
  return crypto.createHmac("sha256", effectiveSecret).update(normalizedInput).digest("hex");
}
```

Ảnh mặt thẻ sinh viên sau khi tải lên phân vùng `private/cards/{uid}/` chỉ có chủ tài khoản và Admin truy cập thông qua Signed URL thời hạn ngắn 5 phút, kèm cấu hình lifecycle tự động xóa sau 30 ngày (`storage-lifecycle.json`).

## Tối ưu Cloud Storage Rules trong giới hạn 2 lượt gọi Firestore

Trên môi trường production, **Cloud Storage Security Rules giới hạn tối đa 2 lệnh gọi Firestore (`firestore.get` hoặc `firestore.exists`) cho mỗi request**. Nếu viết rule kiểm tra rời rạc nhiều bảng (user status, verification status, pending deletion, upload quota...), request hợp lệ cũng có thể bị từ chối vì vượt ngưỡng đánh giá.

Giải pháp mình áp dụng trong `storage.rules` là gom toàn bộ điều kiện hợp lệ (chủ sở hữu, loại tệp, trạng thái `pending`/`finalized`, chưa `claimed`, còn hạn `expiresAt`, đúng `allowedPaths`) vào một document `uploadSessions/{sessionId}` do server cấp phát trước khi client upload:

```javascript
function notDeleting(uid) {
  return !firestore.exists(/databases/(default)/documents/pendingDeletions/$(uid));
}

function sessionMatches(sessionData, kind, expectedPath) {
  return sessionData.ownerUid == request.auth.uid &&
    sessionData.kind == kind &&
    sessionData.status in ['pending', 'finalized'] &&
    sessionData.claimed == false &&
    sessionData.expiresAt > request.time &&
    expectedPath in sessionData.allowedPaths;
}

function hasValidUploadSession(kind, expectedPath) {
  return hasSessionMeta() &&
    sessionMatches(
      firestore.get(/databases/(default)/documents/uploadSessions/$(request.resource.metadata.sessionId)).data,
      kind,
      expectedPath
    );
}

match /private/cards/{userId}/{fileName} {
  allow read: if isOwner(userId) || isAdmin();
  allow create: if isOwner(userId)
    && isValidImage(10 * 1024 * 1024)
    && fileName.matches('[A-Za-z0-9_-]{4,64}\\.(webp|jpg)')
    && notDeleting(userId)
    && hasValidUploadSession('card', 'private/cards/' + userId + '/' + fileName);
  allow update: if false;
}
```

Đúng 1 lệnh `firestore.exists` cho `pendingDeletions` và 1 lệnh `firestore.get` cho `uploadSessions`: vừa kiểm soát được dung lượng, định dạng `.webp`/`.jpg`, vừa chặt chẽ ở mức 2 lượt đọc.

## Kiểm thử thực chiến bằng Firebase Emulator Suite

Security Rules rất dễ sai ở các kịch bản biên như session đã `claimed`, tài khoản đang nằm trong `pendingDeletions`, hoặc hai người mua cùng bấm giữ chỗ một tin đăng cùng lúc.

Mình viết thêm bộ kiểm thử chạy trực tiếp trên **Firestore & Storage Emulator** (`npm run test:rules`) bên cạnh 165 unit/integration tests bằng Vitest:

- **17 tests** trong `tests/rules/security-rules.test.ts` xác minh phân quyền Storage metadata, từ chối session hết hạn, khóa `listingsPrivate`, khóa `aiConversations` tách biệt khỏi chat thường, và chặn truy cập trực tiếp vào các queue nội bộ.
- **2 tests** trong `tests/rules/concurrency-emulator.test.ts` mô phỏng giao dịch song song kiểm tra giới hạn tin đăng (`sellerListingStats`) và chống trùng giữ chỗ (`activeReservationLocks`).

Tổng cộng dự án đạt **184 bài kiểm thử pass toàn bộ** (`165` Vitest + `19` Emulator tests) sau khi vá lỗi và build sạch với Next.js 14.2.35.
