# Portfolio & Blog Công Nghệ — Trương Nam Nhân

Trang Portfolio cá nhân kết hợp Blog kỹ thuật được xây dựng bằng **Astro** (Static Site Generation), tối ưu cho GitHub Pages và Vercel.

## Chạy thử trên máy cá nhân (Local Dev)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:4321`.

Kiểm tra bản build production:

```bash
npm run build
npm run preview
```

## Cấu trúc chính

- `src/content/blog/*.md`: Các bài viết kỹ thuật viết bằng Markdown (có tô màu code Shiki và mục lục tự động).
- `src/pages/`: Trang chủ (`index.astro`), trang dự án (`projects.astro`), mục lục blog (`blog/index.astro`), trang đọc bài (`blog/[slug].astro`), giới thiệu (`about.astro`), và RSS (`rss.xml.ts`).
- `src/lib/url.ts`: Hàm `withBase()` đảm bảo đường dẫn nội bộ và hình ảnh chạy đúng cả khi deploy tại `/` (Vercel hoặc `<username>.github.io`) lẫn `/<ten-repo>/` (GitHub Project Pages).
- `public/images/`: Hình ảnh minh họa dự án.

## Thêm bài viết blog mới

Tạo file `.md` mới trong `src/content/blog/` với phần frontmatter chuẩn:

```markdown
---
title: "Tiêu đề bài viết kỹ thuật"
description: "Mô tả ngắn gọn giá trị cốt lõi của bài viết."
pubDate: 2026-12-05
category: "Bảo mật & Backend"
readingTime: "6 phút đọc"
featured: true
---
```

Các category hợp lệ hiện tại:
- `Bảo mật & Backend`
- `Cơ sở dữ liệu`
- `Kỹ thuật phần mềm`

## Triển khai (Deploy)

### Cách 1: Vercel (Nhanh nhất)
1. Đẩy thư mục này lên một repo GitHub (ví dụ `portfolio-blog`).
2. Vào [vercel.com](https://vercel.com), chọn **Add New Project**, import repo vừa tạo.
3. Vercel tự nhận diện Astro (file `vercel.json` đã cấu hình sẵn) và deploy tự động tại domain `.vercel.app`.

### Cách 2: GitHub Pages
1. Đặt tên repo là `nnhanfptdn-thanhco.github.io` (để chạy tại địa chỉ gốc `https://nnhanfptdn-thanhco.github.io`) hoặc tên bất kỳ (ví dụ `portfolio-blog` để chạy tại `https://nnhanfptdn-thanhco.github.io/portfolio-blog/`).
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Push code lên nhánh `main`, workflow `.github/workflows/deploy.yml` sẽ tự động build và xuất bản trang web.
