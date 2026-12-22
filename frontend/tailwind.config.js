/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Chuẩn kiểu chữ theo UI Kit: Zalando Sans Expanded cho tiêu đề, Josefin Sans cho nội dung
        sans: ['"Josefin Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['"Zalando Sans Expanded"', '"Josefin Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Hệ thống biến màu nhận diện và ngữ nghĩa từ UI Kit: 01.1 & 01.2
        brand: {
          navy: '#10264C', // Chữ đậm, tiêu đề chính
          slate: '#294873', // Chữ thứ cấp, viền nhấn
          muted: '#47658F', // Chữ nội dung, icon không active
          primary: '#0754D8', // Màu hành động chính, nút bấm, icon active
          hover: '#083C98', // Màu hover cho nút bấm và liên kết chính
          surface: '#DCE8FA', // Nền viên pill active, khối phụ
          surfaceCard: '#FFFFFF', // Nền card trắng
          bg: '#EAF1FC', // Nền tổng thể trang
          borderDefault: '#C4D5EF', // Viền mặc định của card và bảng
          disabled: '#DCE9FC', // Nền trạng thái vô hiệu hóa
          textInverse: '#F8FBFF', // Chữ sáng trên nền tối
          mint: '#D4EFE7', // Thẻ Lớp học & trạng thái hoàn thành (xanh lá mint pastel)
          mintText: '#0D4433', // Màu chữ tương phản xanh lá mint (9.14:1)
          study: '#CFF4FC', // Thẻ Giờ học tự học (xanh ngọc cyan, tách riêng khỏi Lớp học)
          studyText: '#054A5C', // Màu chữ tương phản thẻ Giờ học (8.41:1)
          alert: '#FBE0E7', // Cảnh báo quá hạn, lỗi (nền pastel)
          alertText: '#7A1538', // Màu chữ tương phản cảnh báo lỗi
          warning: '#FDEBD0', // Cảnh báo mềm / thẻ Làm thêm (nền pastel)
          warningText: '#6B3200', // Màu chữ tương phản cảnh báo mềm / thẻ Làm thêm
          overlap: '#EFEAFE', // Nhãn cảnh báo Trùng giờ (tím violet, tách khỏi Lịch thi & Làm thêm)
          overlapText: '#4C1D95', // Màu chữ tương phản nhãn Trùng giờ (9.32:1)
          reschedule: '#FEF08A', // Nhãn Cần xếp lại (vàng tươi, tách khỏi Làm thêm pastel)
          rescheduleText: '#422006', // Màu chữ tương phản nhãn Cần xếp lại (12.52:1)
          missed: '#E5E7EB', // Nhãn Bỏ lỡ (xám trung tính)
          missedText: '#1F2937', // Màu chữ tương phản nhãn Bỏ lỡ (11.86:1)
        },
      },
      boxShadow: {
        prototype: [
          '0 16px 36px -6px rgba(16, 38, 76, 0.12)',
          '0 4px 14px -2px rgba(16, 38, 76, 0.06)',
        ].join(', '),
      },
    },
  },
  plugins: [],
};
