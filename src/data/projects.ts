export interface ProjectItem {
  id: string;
  name: string;
  repoName: string;
  summary: string;
  stack: string;
  image: string;
  imageAlt: string;
  repoUrl: string;
  demoUrl?: string;
  articleSlug?: string;
  articleLabel?: string;
  highlights: string[];
}

export const projects: ProjectItem[] = [
  {
    id: 'troflow',
    name: 'TroFlow',
    repoName: 'troflow',
    summary:
      'Hệ thống quản lý phòng trọ, chốt chỉ số điện nước (giá cố định và 6 bậc sinh hoạt EVN), chống xuất trùng hóa đơn theo tháng và tự mã hóa chuỗi chuyển khoản VietQR chuẩn EMVCo chạy hoàn toàn offline.',
    stack: 'TypeScript · React 19 · Vite · Hono · SQLite / PostgreSQL · Docker · Vitest',
    image: '/images/project-troflow.jpg',
    imageAlt: 'Minh họa kiến trúc hệ thống quản lý trọ TroFlow gồm các phòng, đồng hồ điện nước và mã VietQR',
    repoUrl: 'https://github.com/nnhanfptdn-thanhco/troflow',
    demoUrl: 'https://nnhanfptdn-thanhco.github.io/troflow/',
    articleSlug: 'thiet-ke-he-thong-tinh-tien-tro-va-vietqr-emvco',
    articleLabel: 'Đọc phân tích VietQR và chống trùng hóa đơn',
    highlights: [
      'Khóa chống xuất trùng hóa đơn theo phòng và tháng qua composite UNIQUE (room_id, billing_month) trả về HTTP 409.',
      'Tự mã hóa chuỗi EMVCo NAPAS 247 (AID A000000727) và tính mã kiểm tra CRC-16/CCITT-FALSE trực tiếp trên client/server.',
      'Phân quyền Chủ trọ và Khách thuê qua Bearer token ký HMAC-SHA256, kèm bộ 16 unit/API tests và Docker Compose.',
    ],
  },
  {
    id: 'chopass',
    name: 'ChoPass.vn',
    repoName: 'PASS-Sinh-Vi-n',
    summary:
      'Nền tảng mua bán và chuyển nhượng đồ cũ dành riêng cho sinh viên Việt Nam, tích hợp xác minh thẻ sinh viên, cô lập thông tin liên hệ chống cào số điện thoại và danh mục 34 tỉnh thành không hardcode.',
    stack: 'Next.js 14 (App Router) · TypeScript · Tailwind CSS · Firebase Admin SDK · Zod · Vitest',
    image: '/images/project-chopass.jpg',
    imageAlt: 'Minh họa kiến trúc nền tảng ChoPass.vn với các lớp giao diện và khiên xác minh bảo mật',
    repoUrl: 'https://github.com/nnhanfptdn-thanhco/PASS-Sinh-Vi-n',
    articleSlug: 'thiet-ke-security-rules-cho-pass-sinh-vien',
    articleLabel: 'Đọc phân tích kiến trúc bảo mật',
    highlights: [
      'Ghi dữ liệu Server-only qua Route Handlers và Firebase Admin SDK sau khi xác thực ID Token.',
      'Mã băm HMAC-SHA256 kết hợp chuẩn hóa NFKC phía server để chống trùng lặp thẻ sinh viên.',
      'Cô lập collection listingsPrivate (Option A) và tối ưu Storage Rules trong ngưỡng 2 lượt đọc Firestore.',
      'Vượt qua 184 bài kiểm thử tự động: 165 unit/integration tests bằng Vitest và 19 tests trên Firebase Emulator.',
    ],
  },
  {
    id: 'pulsegrid',
    name: 'PulseGrid Daily',
    repoName: 'pulse-grid-daily',
    summary:
      'Trò chơi giải đố mạch điện một nét 6x6 hàng ngày chạy trực tiếp trên nền tảng Reddit Devvit Web, sinh bảng đấu xác định theo ngày UTC kèm bảng xếp hạng Redis và bộ kiểm thử 50 bảng ngẫu nhiên.',
    stack: 'TypeScript · React 19 · Vite · Tailwind CSS v4 · Hono · Redis · Reddit Devvit Web',
    image: '/images/project-pulsegrid.jpg',
    imageAlt: 'Minh họa lưới mạch điện 6x6 đẳng cự với đường dẫn xanh dương liên tục và các nút mạch',
    repoUrl: 'https://github.com/nnhanfptdn-thanhco/pulse-grid-daily',
    highlights: [
      'Thuật toán generateDailyPuzzle sinh bản đồ 6x6 nhất quán theo ngày UTC, đảm bảo mọi người chơi cùng một thử thách.',
      'Xác thực đường đi hợp lệ (validateSolution, canStepTo) và gợi ý bước tiếp theo (getNextHint) không đụng vách ngăn.',
      'Backend Hono kết nối Redis lưu chuỗi ngày thắng (streak) và bảng xếp hạng trực tiếp trong subreddit.',
      'Kiểm chứng bằng 6 bộ unit tests và bài test chịu tải giải 50 bảng ở ba mức độ daily, easy, hard.',
    ],
  },
  {
    id: 'tablegrab',
    name: 'TableGrab Pro',
    repoName: 'tablegrab-pro',
    summary:
      'Tiện ích mở rộng Chrome Manifest V3 kết hợp công cụ web độc lập cho phép trích xuất bảng HTML trên trình duyệt sang CSV chuẩn UTF-8 cho Excel, JSON an toàn khi trùng tiêu đề và bảng Markdown.',
    stack: 'JavaScript (ES Modules) · Chrome Manifest V3 · HTML/CSS · Node.js Test Runner',
    image: '/images/project-tablegrab.jpg',
    imageAlt: 'Minh họa bảng dữ liệu HTML đang trích xuất thành các thẻ tài liệu có cấu trúc',
    repoUrl: 'https://github.com/nnhanfptdn-thanhco/tablegrab-pro',
    demoUrl: 'https://nnhanfptdn-thanhco.github.io/tablegrab-pro/',
    highlights: [
      'Hoạt động song song dưới dạng Chrome Extension (activeTab, scripting) và ứng dụng web tĩnh không cần backend.',
      'Hàm toCSV chèn sẵn UTF-8 BOM để mở tiếng Việt không lỗi font trên Microsoft Excel và chuẩn hóa RFC-4180.',
      'Xử lý chuẩn hóa cột trống, đổi tên tiêu đề trùng lặp (normalizeTableData, toJSON) và thoát ký tự pipe trong Markdown.',
      'Bao phủ bởi 5 unit tests bằng Node.js native test runner cho chuẩn hóa, lọc cột và xuất dữ liệu.',
    ],
  },
  {
    id: 'shiftdb',
    name: 'Staff Shift Management',
    repoName: 'DBI_Staff_Shift_Management',
    summary:
      'Hệ thống cơ sở dữ liệu quản lý ca làm việc và chấm công nhân viên bằng SQL Server, kết hợp kịch bản Node.js xử lý ca đêm vắt qua nửa đêm và xuất báo cáo bảng công CSV.',
    stack: 'SQL Server (T-SQL) · Node.js · JavaScript · Vite · LaTeX',
    image: '/images/project-shiftdb.jpg',
    imageAlt: 'Minh họa lược đồ cơ sở dữ liệu 4 bảng quan hệ và thanh lịch ca làm việc ngày đêm',
    repoUrl: 'https://github.com/nnhanfptdn-thanhco/DBI_Staff_Shift_Management',
    articleSlug: 'mo-hinh-csdl-quan-ly-ca-lam-va-cham-cong-sql-server',
    articleLabel: 'Đọc phân tích mô hình CSDL',
    highlights: [
      'Chuẩn hóa mô hình 4 bảng STAFF, SHIFT, SCHEDULES (M-N) và TIMECARD bằng T-SQL.',
      'Áp đặt ràng buộc CHECK (HourlyRate > 0), khóa chính kép, ON DELETE CASCADE và chỉ mục IDX_WorkDate.',
      'Xử lý chuẩn ca đêm vắt qua 0 giờ (22:00 đến 06:00) trong nodejs/process_timecards.js và xuất tệp CSV.',
      'Hoàn thiện tài liệu ERD, dữ liệu mẫu kiểm thử và báo cáo kỹ thuật LaTeX phục vụ học phần DBI202.',
    ],
  },
];
