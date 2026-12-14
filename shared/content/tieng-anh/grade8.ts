import type { Exam, McqQuestion, ShortAnswerQuestion } from '../../types.js';

const TOPICS = {
  TU_VUNG: 'Từ vựng',
  NGU_PHAP: 'Ngữ pháp',
  GIAO_TIEP: 'Giao tiếp',
  BIEN_BAO: 'Biển báo',
  TU_LOAI: 'Từ loại (Word form)',
  VIET_LAI: 'Viết lại câu',
} as const;

const ID = 'ta8-ontap-hk1';

function mcq(
  n: number,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  topic: string,
  difficulty: McqQuestion['difficulty'] = 'thong-hieu',
): McqQuestion {
  return { id: `${ID}-mcq-${n}`, type: 'mcq', prompt, options, correctIndex, explanation, topic, difficulty };
}

function sa(
  n: number,
  prompt: string,
  answers: string[],
  explanation: string,
  topic: string,
  difficulty: ShortAnswerQuestion['difficulty'] = 'thong-hieu',
): ShortAnswerQuestion {
  // Chấp nhận cả khi học sinh có/không gõ dấu chấm cuối câu
  const accepted = Array.from(new Set(answers.flatMap((a) => [a, a.endsWith('.') ? a.slice(0, -1) : `${a}.`])));
  return {
    id: `${ID}-sa-${n}`,
    type: 'short-answer',
    prompt,
    acceptedAnswers: accepted,
    displayAnswer: answers[0],
    explanation,
    topic,
    difficulty,
  };
}

function withImage<T extends McqQuestion | ShortAnswerQuestion>(q: T, image: string, imageAlt: string): T {
  return { ...q, image, imageAlt };
}

const WORD_FORM = '**Use the correct form of the word given.**\n';
const REWRITE = '**Rewrite the sentence so that it means almost the same.** Chỉ gõ phần còn thiếu sau từ cho sẵn.\n';

export const TA8_ON_TAP_HK1: Exam = {
  id: 'tieng-anh-8-on-tap-hk1',
  subjectId: 'tieng-anh',
  grade: 8,
  title: 'Ôn tập kiểm tra Cuối kì I - Tiếng Anh 8',
  subtitle: '15 Trắc nghiệm + 7 Chia dạng từ + 3 Viết lại câu',
  category: 'cuoi-hk1',
  textbook: 'chung',
  term: 'HK1',
  schoolYear: '2026-2027',
  durationMinutes: 45,
  topics: [TOPICS.TU_VUNG, TOPICS.NGU_PHAP, TOPICS.GIAO_TIEP, TOPICS.BIEN_BAO, TOPICS.TU_LOAI, TOPICS.VIET_LAI],
  sourceNote: 'Nội dung ôn tập kiểm tra Cuối kì I môn Tiếng Anh lớp 8',
  questions: [
    // ===== Phần 1: Choose the best answer (15 câu) =====
    mcq(
      1,
      '**Emma:** What crop do the Thai people traditionally grow in their wet rice fields?\n**Liam:** They mainly grow ______, which is used to make their daily meals.',
      ['coffee', 'rubber', 'cotton', 'rice'],
      3,
      '"Wet rice fields" là ruộng lúa nước, và cây dùng để nấu bữa ăn hằng ngày là **rice** (lúa gạo).',
      TOPICS.TU_VUNG,
      'nhan-biet',
    ),
    mcq(
      2,
      '**Olivia:** When ______ your family ______ making Chung cakes last Tet?\n**James:** We made them two days before Tet.',
      ['do – start', 'did – start', 'does – start', 'is – starting'],
      1,
      'Có "last Tet" (Tết năm ngoái) nên dùng **thì quá khứ đơn**. Câu hỏi có dạng: When + **did** + S + V (nguyên thể)?\nVậy đáp án là **did – start**.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      3,
      "**Abigail:** I didn't bring my dictionary to class.\n**Reece:** You can use mine, ______ you don't have to share with anyone else.",
      ['therefore', 'but', 'so', 'although'],
      2,
      'Vế sau là **kết quả** của vế trước: "Bạn có thể dùng của mình, **vì vậy** bạn không phải dùng chung với ai."\nĐứng sau dấu phẩy để nối hai mệnh đề chỉ kết quả, ta dùng **so**.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      4,
      '**Lily:** Are you going to Sapa this weekend? Many ______ groups live in the mountains there.\n**Elsa:** Yes! I want to see their colorful traditional clothes.',
      ['communal', 'social', 'ethnic', 'coastal'],
      2,
      '**Ethnic groups** nghĩa là các dân tộc. Sapa là nơi nhiều dân tộc thiểu số sinh sống, như H\'Mông và Dao.',
      TOPICS.TU_VUNG,
      'nhan-biet',
    ),
    mcq(
      5,
      '**Tom:** What club would you like to join?\n**Harry:** I enjoy growing plants, so ______ sounds interesting.',
      ['algebra', 'martial art', 'gardening', 'mushing'],
      2,
      'Thích trồng cây (growing plants) thì hợp với câu lạc bộ **gardening** (làm vườn).',
      TOPICS.TU_VUNG,
      'nhan-biet',
    ),
    mcq(
      6,
      "**Lucas:** I usually ______ time playing basketball with my friends after school.\n**Amelia:** That's a good way to stay active.",
      ['spend', 'take', 'waste', 'save'],
      0,
      'Cấu trúc **spend + time + V-ing**: dành thời gian làm gì.\n"Waste time" là lãng phí thời gian, không hợp với câu trả lời tích cực của Amelia.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      7,
      "**Henry:** Are you familiar ______ the customs of the ethnic groups in Viet Nam?\n**Charlotte:** Not really. I'd like to learn more about them.",
      ['about', 'of', 'with', 'to'],
      2,
      'Cấu trúc **be familiar with + something**: quen thuộc với, hiểu biết về điều gì.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      8,
      '**Tom:** How do people in your mountain village earn a living?\n**Harry:** Besides growing crops on terraced fields, they also raise ______ like buffaloes.',
      ['post', 'livestock', 'statue', 'brochure'],
      1,
      '**Livestock** là gia súc, vật nuôi. "Raise livestock" là chăn nuôi gia súc, ví dụ như trâu (buffaloes).',
      TOPICS.TU_VUNG,
      'nhan-biet',
    ),
    mcq(
      9,
      '**Durin:** I love watching lion dances during the New Year festival.\n**Albedo:** Me too. The loud drumbeats help chase ______ bad luck and evil spirits.',
      ['after', 'from', 'away', 'up'],
      2,
      'Cụm động từ **chase away**: xua đuổi. Tiếng trống to giúp xua đuổi vận xui và tà ma.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      10,
      '**Joe:** Do you prefer shopping online or in traditional shops?\n**Emily:** ______, online shopping is more convenient and saves time.',
      ['Certainly', 'In my opinion', "It's a good idea", 'Perhaps'],
      1,
      'Joe hỏi về sở thích, nên Emily nêu ý kiến cá nhân bằng **In my opinion** (theo ý kiến của tôi).',
      TOPICS.GIAO_TIEP,
    ),
    mcq(
      11,
      '**Caroline:** I feel very tired today, and I have a big test tomorrow.\n**Nolan:** ______',
      [
        'Excellent! You did a great job.',
        "It's a good idea to go to bed early tonight.",
        "That doesn't matter.",
        "Sure. You're welcome.",
      ],
      1,
      'Caroline mệt và mai phải thi, nên câu phù hợp là một **lời khuyên**: "Tối nay nên đi ngủ sớm."',
      TOPICS.GIAO_TIEP,
    ),
    mcq(
      12,
      '**Durin:** Why do Vietnamese people release carps on the 23rd day of the last lunar month?\n**Albedo:** They believe the fish help the Kitchen God leave ______ heaven.',
      ['for', 'on', 'in', 'up'],
      0,
      'Cấu trúc **leave for + nơi đến**: rời đi để đến đâu. Câu này nghĩa là Táo Quân rời đi để về trời.',
      TOPICS.NGU_PHAP,
    ),
    mcq(
      13,
      '**Evelyn:** How are you travelling to Da Nang next week?\n**Astra:** I plan to travel by ______ plane.',
      ['a', 'an', 'the', 'Ø (không cần mạo từ)'],
      3,
      'Cấu trúc **by + phương tiện** (by plane, by bus, by train) **không dùng mạo từ**.',
      TOPICS.NGU_PHAP,
    ),
    withImage(mcq(
      14,
      '**What does this sign mean?**',
      ['No crossing allowed.', 'No littering.', 'No walking allowed.', 'No entry for pedestrians.'],
      1,
      'Biển cấm hình người thả rác xuống đất nghĩa là **No littering** (cấm xả rác).',
      TOPICS.BIEN_BAO,
      'nhan-biet',
    ), '/images/signs/no-littering.svg', 'Biển báo hình tròn có gạch chéo, bên trong là một người đang thả rác xuống đất'),
    withImage(mcq(
      15,
      '**What does the sign say?**',
      [
        'Visitors can buy fireworks at the festival entrance.',
        'People are not allowed to light fireworks in this area.',
        'Everyone should bring fireworks to celebrate the festival.',
        'Fireworks will be displayed at the end of the event.',
      ],
      1,
      '"No fireworks allowed" là không được phép đốt pháo hoa. Câu cùng nghĩa là **People are not allowed to light fireworks in this area.**',
      TOPICS.BIEN_BAO,
      'nhan-biet',
    ), '/images/signs/no-fireworks.svg', 'Biển báo pháo hoa bị gạch chéo, bên dưới ghi NO FIREWORKS ALLOWED'),

    // ===== Phần 2: Word form (7 câu) =====
    sa(
      16,
      `${WORD_FORM}Annual cultural ______ at the village festival attract students from many local schools. (**contest**)`,
      ['contests'],
      'Động từ "attract" chia số nhiều, nên chủ ngữ phải là danh từ số nhiều: **contests** (các cuộc thi).',
      TOPICS.TU_LOAI,
    ),
    sa(
      17,
      `${WORD_FORM}The guide explained some ______ differences between the two local festivals. (**minority**)`,
      ['minor'],
      'Trước danh từ "differences" cần một **tính từ**. Tính từ của "minority" là **minor** (nhỏ, không đáng kể).',
      TOPICS.TU_LOAI,
      'van-dung',
    ),
    sa(
      18,
      `${WORD_FORM}Eating bitter vegetables is ______ with children because they prefer sweet snacks. (**popular**)`,
      ['unpopular'],
      'Trẻ con thích đồ ngọt hơn, nên ăn rau đắng **không được ưa chuộng**. Cần tính từ mang nghĩa phủ định: **unpopular**.',
      TOPICS.TU_LOAI,
      'van-dung',
    ),
    sa(
      19,
      `${WORD_FORM}Families should ______ their traditions while adapting to modern life. (**maintenance**)`,
      ['maintain'],
      'Sau động từ khuyết thiếu "should" là **động từ nguyên thể**. Động từ của "maintenance" là **maintain** (duy trì, giữ gìn).',
      TOPICS.TU_LOAI,
    ),
    sa(
      20,
      `${WORD_FORM}Many young Vietnamese women dress ______ during the Tet holiday. (**fashion**)`,
      ['fashionably'],
      'Cần một **trạng từ** bổ nghĩa cho động từ "dress": fashion → fashionable → **fashionably** (một cách hợp thời trang).',
      TOPICS.TU_LOAI,
    ),
    sa(
      21,
      `${WORD_FORM}The school held a special ______ to welcome the new students. (**celebrate**)`,
      ['celebration'],
      'Sau "a special" (mạo từ + tính từ) cần một **danh từ**: celebrate → **celebration** (lễ kỷ niệm, buổi lễ).',
      TOPICS.TU_LOAI,
    ),
    sa(
      22,
      `${WORD_FORM}Respecting older people is very important in Vietnamese ______. (**cultural**)`,
      ['culture'],
      'Sau tính từ "Vietnamese" cần một **danh từ**: cultural → **culture** (văn hóa).',
      TOPICS.TU_LOAI,
    ),

    // ===== Phần 3: Rewrite (3 câu) =====
    sa(
      23,
      `${REWRITE}It is interesting for tourists to learn about the lifestyles of different ethnic groups.\n→ Learning about the lifestyles ______`,
      [
        'of different ethnic groups is interesting for tourists.',
        'Learning about the lifestyles of different ethnic groups is interesting for tourists.',
      ],
      'Cấu trúc: **It is + adj + (for sb) + to V** = **V-ing + is + adj + (for sb)**.\n→ Learning about the lifestyles **of different ethnic groups is interesting for tourists.**',
      TOPICS.VIET_LAI,
      'van-dung',
    ),
    sa(
      24,
      `${REWRITE}It's not a good idea for you to wear shorts at temples and pagodas.\n→ You should ______`,
      [
        'not wear shorts at temples and pagodas.',
        'You should not wear shorts at temples and pagodas.',
        "You shouldn't wear shorts at temples and pagodas.",
      ],
      "Cấu trúc: **It's not a good idea for sb to V** = **S + should not + V**.\n→ You should **not wear shorts at temples and pagodas.**",
      TOPICS.VIET_LAI,
      'van-dung',
    ),
    sa(
      25,
      `${REWRITE}It is a good idea for young people to respect the customs of other ethnic groups.\n→ Young people should ______`,
      [
        'respect the customs of other ethnic groups.',
        'Young people should respect the customs of other ethnic groups.',
      ],
      'Cấu trúc: **It is a good idea for sb to V** = **S + should + V**.\n→ Young people should **respect the customs of other ethnic groups.**',
      TOPICS.VIET_LAI,
      'van-dung',
    ),
  ],
};

export const TIENG_ANH_8_EXAMS: Exam[] = [TA8_ON_TAP_HK1];
