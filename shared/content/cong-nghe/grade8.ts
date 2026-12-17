import type { Exam, McqQuestion, TrueFalseQuestion } from '../../types.js';

const TOPICS = {
  BAN_VE: 'Bản vẽ kĩ thuật',
  BAN_VE_NHA: 'Bản vẽ nhà',
  KIM_LOAI: 'Vật liệu kim loại',
  CHAT_DEO: 'Vật liệu phi kim loại',
} as const;

const ID = 'cn8-ontap-hk1';

function mcq(
  key: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  topic: string,
  difficulty: McqQuestion['difficulty'] = 'nhan-biet',
): McqQuestion {
  return { id: `${ID}-${key}`, type: 'mcq', prompt, options, correctIndex, explanation, topic, difficulty };
}

const HINH_CHIEU_IMG = '/images/cong-nghe/hinh-chieu-vat-the.svg';
const HINH_CHIEU_ALT = 'Vật thể với các hướng chiếu A (từ trước), B (từ trên), C (từ trái) và ba hình chiếu đánh số 1, 2, 3';

const DIEN_KHUYET =
  '**Điền vào chỗ trống dựa vào gợi ý:** (1) sắt và carbon; (2) gang và thép; (3) cứng và giòn; (4) cao; (5) thấp.\n' +
  'Kim loại đen gồm **(a)** ……, thành phần chủ yếu là **(b)** …… Tỉ lệ carbon càng **(c)** …… thì vật liệu càng **(d)** ……\n';

const KIM_LOAI_DEN_TF: TrueFalseQuestion = {
  id: `${ID}-tf-1`,
  type: 'true-false',
  prompt: '**Thành phần và ứng dụng của kim loại đen.** Mỗi ý sau đúng hay sai?',
  statements: [
    { label: 'a', text: 'Kim loại đen gồm gang và thép, thành phần chủ yếu là sắt và carbon.', isTrue: true },
    { label: 'b', text: 'Thép có tỉ lệ carbon lớn hơn 2,14%.', isTrue: false },
    { label: 'c', text: 'Tỉ lệ carbon càng cao thì vật liệu càng mềm và dẻo.', isTrue: false },
    { label: 'd', text: 'Kim loại đen được dùng trong xây dựng, làm chi tiết máy và dụng cụ gia đình.', isTrue: true },
  ],
  explanation:
    'Kim loại đen gồm **gang và thép**, thành phần chủ yếu là **sắt và carbon**.\n' +
    '- Thép có tỉ lệ carbon **≤ 2,14%**, gang có tỉ lệ carbon **> 2,14%** → ý b sai.\n' +
    '- Tỉ lệ carbon càng cao thì vật liệu càng **cứng, giòn** → ý c sai.\n' +
    '- Kim loại đen được dùng trong xây dựng, các chi tiết máy, dụng cụ gia đình → ý d đúng.',
  topic: TOPICS.KIM_LOAI,
  difficulty: 'thong-hieu',
};

export const CN8_ON_TAP_HK1: Exam = {
  id: 'cong-nghe-8-on-tap-hk1',
  subjectId: 'cong-nghe',
  grade: 8,
  title: 'Ôn tập HKI - Công nghệ 8',
  subtitle: '1 Đúng/Sai + 2 câu Hình chiếu + 4 câu Điền khuyết + 12 Trắc nghiệm',
  category: 'cuoi-hk1',
  textbook: 'chung',
  term: 'HK1',
  schoolYear: '2026-2027',
  durationMinutes: 30,
  topics: [TOPICS.BAN_VE, TOPICS.BAN_VE_NHA, TOPICS.KIM_LOAI, TOPICS.CHAT_DEO],
  sourceNote: 'Đề cương ôn tập HKI môn Công nghệ lớp 8',
  questions: [
    // ===== I. Tự luận (chuyển sang dạng chấm tự động) =====
    KIM_LOAI_DEN_TF,
    {
      ...mcq(
        'hc-1',
        'Quan sát vật thể và các hình chiếu. **Có mấy hình chiếu trên bản vẽ?**',
        ['2 hình chiếu', '3 hình chiếu', '4 hình chiếu', '6 hình chiếu'],
        1,
        'Bản vẽ có **3 hình chiếu**: hình chiếu đứng, hình chiếu bằng và hình chiếu cạnh.',
        TOPICS.BAN_VE,
      ),
      image: HINH_CHIEU_IMG,
      imageAlt: HINH_CHIEU_ALT,
    },
    {
      ...mcq(
        'hc-2',
        'Quan sát vật thể và các hình chiếu. **Hình 1, 2, 3 lần lượt là:**',
        [
          'Hình chiếu đứng, hình chiếu bằng, hình chiếu cạnh',
          'Hình chiếu cạnh, hình chiếu đứng, hình chiếu bằng',
          'Hình chiếu bằng, hình chiếu đứng, hình chiếu cạnh',
          'Hình chiếu bằng, hình chiếu cạnh, hình chiếu đứng',
        ],
        2,
        '- Hướng chiếu **B** (từ trên xuống) cho **hình chiếu bằng** → hình **1**.\n' +
          '- Hướng chiếu **A** (từ trước tới) cho **hình chiếu đứng** → hình **2**.\n' +
          '- Hướng chiếu **C** (từ trái sang) cho **hình chiếu cạnh** → hình **3**.',
        TOPICS.BAN_VE,
        'thong-hieu',
      ),
      image: HINH_CHIEU_IMG,
      imageAlt: HINH_CHIEU_ALT,
    },

    // ===== II.A. Điền vào chỗ trống =====
    mcq('dk-a', `${DIEN_KHUYET}Chỗ trống **(a)** điền:`, ['sắt và carbon', 'cao', 'cứng và giòn', 'gang và thép'], 3,
      'Kim loại đen gồm **gang và thép** (gợi ý 2).', TOPICS.KIM_LOAI),
    mcq('dk-b', `${DIEN_KHUYET}Chỗ trống **(b)** điền:`, ['sắt và carbon', 'gang và thép', 'thấp', 'cứng và giòn'], 0,
      'Thành phần chủ yếu của kim loại đen là **sắt và carbon** (gợi ý 1).', TOPICS.KIM_LOAI),
    mcq('dk-c', `${DIEN_KHUYET}Chỗ trống **(c)** điền:`, ['thấp', 'cao', 'cứng và giòn', 'gang và thép'], 1,
      'Tỉ lệ carbon càng **cao** (gợi ý 4) thì vật liệu càng cứng và giòn.', TOPICS.KIM_LOAI),
    mcq('dk-d', `${DIEN_KHUYET}Chỗ trống **(d)** điền:`, ['cao', 'thấp', 'cứng và giòn', 'sắt và carbon'], 2,
      'Tỉ lệ carbon càng cao thì vật liệu càng **cứng và giòn** (gợi ý 3).', TOPICS.KIM_LOAI),

    // ===== II.B. Trắc nghiệm =====
    mcq('mcq-1', 'Hình biểu diễn nào cho biết chiều cao của ngôi nhà?', ['Mặt bằng', 'Mặt đứng', 'Mặt cắt', 'Mặt phẳng'], 2,
      '**Mặt cắt** thể hiện các bộ phận và kích thước của ngôi nhà theo chiều cao.', TOPICS.BAN_VE_NHA),
    {
      ...mcq('mcq-2', 'Ký hiệu bộ phận ngôi nhà này có tên gọi là gì?', ['Cửa đi 1 cánh', 'Cầu thang', 'Cửa sổ đơn', 'Cửa đi 2 cánh'], 3,
        'Ký hiệu có **hai cánh cửa** mở ra từ hai bên tường, kèm hai cung tròn chỉ chiều mở → **cửa đi 2 cánh**.', TOPICS.BAN_VE_NHA, 'thong-hieu'),
      image: '/images/cong-nghe/cua-di-2-canh.svg',
      imageAlt: 'Ký hiệu trên mặt bằng: hai đoạn tường gạch chéo, ở giữa có hai cánh cửa mở với hai cung tròn',
    },
    mcq('mcq-3', 'So với chất dẻo nhiệt, chất dẻo nhiệt rắn có đặc tính', ['Dẫn điện tốt', 'Độ bền cao', 'Độ bền thấp', 'Chịu nhiệt kém'], 1,
      'Chất dẻo nhiệt rắn có **độ bền cao**, chịu nhiệt tốt, không bị nóng chảy khi đun nóng lại.', TOPICS.CHAT_DEO, 'thong-hieu'),
    mcq('mcq-4', 'Thành phần chủ yếu của kim loại đen là gì?', ['Nhôm', 'Sắt và carbon', 'Sắt', 'Đồng'], 1,
      'Kim loại đen (gang, thép) có thành phần chủ yếu là **sắt và carbon**.', TOPICS.KIM_LOAI),
    mcq('mcq-5', 'Vật liệu nào dưới đây là kim loại đen?', ['Nhôm', 'Đồng', 'Thép', 'Vàng'], 2,
      '**Thép** là kim loại đen. Nhôm, đồng, vàng là kim loại màu.', TOPICS.KIM_LOAI),
    mcq('mcq-6', 'Thép có tỉ lệ carbon là bao nhiêu?', ['< 2,14%', '> 2,14%', '≥ 2,14%', '≤ 2,14%'], 3,
      'Thép có tỉ lệ carbon **≤ 2,14%**.', TOPICS.KIM_LOAI),
    mcq('mcq-7', 'Gang có tỉ lệ carbon là bao nhiêu?', ['≤ 2,14%', '> 2,14%', '< 2,14%', '≥ 2,14%'], 1,
      'Gang có tỉ lệ carbon **> 2,14%**.', TOPICS.KIM_LOAI),
    mcq('mcq-8', 'Vật liệu kim loại màu có những tính chất gì?',
      ['Tính chống ăn mòn, dẫn nhiệt, dẫn điện, ít bị oxy hóa.', 'Tính đàn hồi, nhẹ, dẻo.', 'Tính cách điện.', 'Tính cách nhiệt.'], 0,
      'Kim loại màu có tính **chống ăn mòn, dẫn nhiệt, dẫn điện tốt và ít bị oxy hóa**.', TOPICS.KIM_LOAI, 'thong-hieu'),
    mcq('mcq-9', 'Vật liệu nào dưới đây là kim loại màu?', ['Thép hợp kim', 'Thép', 'Gang', 'Nhôm, Đồng'], 3,
      '**Nhôm, đồng** là kim loại màu. Thép, gang là kim loại đen.', TOPICS.KIM_LOAI),
    mcq('mcq-10', 'Lõi dây điện sử dụng loại vật liệu nào?', ['Kim loại đen', 'Kim loại màu', 'Chất dẻo', 'Cao su'], 1,
      'Lõi dây điện làm bằng **kim loại màu** (đồng, nhôm) vì dẫn điện tốt. Chất dẻo, cao su dùng làm vỏ cách điện.', TOPICS.KIM_LOAI, 'thong-hieu'),
    mcq('mcq-11', 'Vật liệu nào dưới đây là kim loại đen?', ['Thép, Gang', 'Vàng', 'Đồng', 'Nhôm'], 0,
      '**Thép và gang** là kim loại đen.', TOPICS.KIM_LOAI),
    mcq('mcq-12', 'Bao nylon là sản phẩm được phân loại là gì?', ['Kim loại', 'Cao su', 'Chất dẻo nhiệt', 'Chất dẻo nhiệt rắn'], 2,
      'Bao nylon làm từ **chất dẻo nhiệt**: nhẹ, dẻo, nóng chảy ở nhiệt độ thấp và có thể tái chế.', TOPICS.CHAT_DEO, 'thong-hieu'),
  ],
};

export const CONG_NGHE_8_EXAMS: Exam[] = [CN8_ON_TAP_HK1];
