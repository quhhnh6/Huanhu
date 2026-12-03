import type {
  LevelId,
  QuizQuestion,
  QuizQuestionType,
  TopikMockExam,
  TopicId,
  VocabEntry,
} from '../types/korean';
import { GRAMMAR_LIST } from './grammar';

export const STATIC_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'qz_fill_1',
    type: 'fill_blank',
    level: 'beginner1',
    topic: 'food',
    promptVi: 'Điền tiểu từ hoặc từ còn thiếu thích hợp vào chỗ trống:',
    koreanPrompt: '저는 카페에서 딸기 라떼(   ) 마셔요.',
    options: ['를', '이', '에', '에서'],
    correctIndex: 0,
    explanationVi: '딸기 라떼 là tân ngữ của động từ 마셔요 (uống) và không có patchim nên dùng tiểu từ 를.',
  },
  {
    id: 'qz_fill_2',
    type: 'fill_blank',
    level: 'beginner2',
    topic: 'travel',
    promptVi: 'Điền từ thích hợp hoàn thành câu sau:',
    koreanPrompt: '이번 겨울 방학에 가족하고 제주도에 (   ) 거예요.',
    options: ['갈', '먹을', '입을', '읽을'],
    correctIndex: 0,
    explanationVi: 'Đi đến địa điểm 제주도에 dùng động từ 가다 chia thì tương lai -(으)ㄹ 거예요 → 갈 거예요.',
  },
  {
    id: 'qz_fill_3',
    type: 'fill_blank',
    level: 'intermediate1',
    topic: 'environment',
    promptVi: 'Chọn danh từ phù hợp với ngữ cảnh bảo vệ môi trường:',
    koreanPrompt: '일회용품 사용을 줄이기 위해 개인 (   )를 가지고 다녀요.',
    options: ['텀블러', '여권', '영수증', '교통카드'],
    correctIndex: 0,
    explanationVi: '텀블러 là bình giữ nhiệt cá nhân dùng thay thế cốc dùng một lần (일회용품).',
  },
  {
    id: 'qz_gram_1',
    type: 'grammar_choice',
    level: 'beginner1',
    topic: 'greetings',
    promptVi: 'Chọn đuôi câu đúng cho danh từ không có phụ âm cuối:',
    koreanPrompt: '제 친구 이름은 민지(   ).',
    options: ['예요', '이에요', '아요', '어요'],
    correctIndex: 0,
    explanationVi: '민지 kết thúc bằng nguyên âm ㅣ (không có patchim) nên dùng 예요.',
  },
  {
    id: 'qz_gram_2',
    type: 'grammar_choice',
    level: 'beginner2',
    topic: 'entertainment',
    promptVi: 'Chọn cấu trúc diễn tả hai hành động làm song song cùng lúc:',
    koreanPrompt: '저는 음악을 (   ) 한국어 단어를 외워요.',
    options: ['들으면서', '듣고 싶어서', '들었기 때문에', '들을 거예요'],
    correctIndex: 0,
    explanationVi: 'V + (으)면서 diễn tả hai hành động diễn ra đồng thời ("vừa nghe nhạc vừa học từ").',
  },
  {
    id: 'qz_gram_3',
    type: 'grammar_choice',
    level: 'advanced',
    topic: 'transport',
    promptVi: 'Chọn ngữ pháp diễn tả nguyên nhân bất ngờ gây ra kết quả đáng tiếc:',
    koreanPrompt: '갑자기 폭설이 (   ) 비행기가 연착되었어요.',
    options: ['내리는 바람에', '내리기 위해서', '내릴 뿐만 아니라', '내리는 편이라서'],
    correctIndex: 0,
    explanationVi: '-는 바람에 dùng khi một sự việc bất ngờ xảy ra dẫn đến kết quả không mong muốn (máy bay bị trễ).',
  },
  {
    id: 'qz_order_1',
    type: 'sentence_order',
    level: 'beginner1',
    topic: 'school',
    promptVi: 'Sắp xếp các thẻ từ sau thành câu tiếng Hàn hoàn chỉnh ("Tôi học tiếng Hàn ở thư viện."):',
    wordTiles: ['도서관에서', '저는', '공부해요.', '한국어를'],
    correctSentence: '저는 도서관에서 한국어를 공부해요.',
    explanationVi: 'Trật tự chuẩn tiếng Hàn: Chủ ngữ (저는) + Địa điểm (도서관에서) + Tân ngữ (한국어를) + Động từ (공부해요.).',
  },
  {
    id: 'qz_order_2',
    type: 'sentence_order',
    level: 'beginner2',
    topic: 'food',
    promptVi: 'Sắp xếp thành câu hoàn chỉnh ("Cuối tuần này tôi sẽ đi quán cà phê cùng bạn."):',
    wordTiles: ['친구와', '이번 주말에', '갈 거예요.', '카페에'],
    correctSentence: '이번 주말에 친구와 카페에 갈 거예요.',
    explanationVi: 'Thời gian (이번 주말에) + Đối tượng cùng làm (친구와) + Đích đến (카페에) + Động từ (갈 거예요.).',
  },
  {
    id: 'qz_order_3',
    type: 'sentence_order',
    level: 'intermediate1',
    topic: 'education',
    promptVi: 'Sắp xếp thành câu hoàn chỉnh ("Để đỗ TOPIK, tôi luyện tập mỗi ngày."):',
    wordTiles: ['매일', '합격하기 위해서', 'TOPIK에', '연습해요.'],
    correctSentence: 'TOPIK에 합격하기 위해서 매일 연습해요.',
    explanationVi: 'Mục đích (TOPIK에 합격하기 위해서) đặt trước hành động chính (매일 연습해요.).',
  },
  {
    id: 'qz_usage_1',
    type: 'usage_choice',
    level: 'beginner1',
    topic: 'greetings',
    promptVi: 'Khi vô tình đến muộn cuộc hẹn với cô giáo, bạn nên nói câu nào?',
    options: [
      '늦어서 정말 죄송합니다.',
      '맛있게 드세요.',
      '만나서 반갑습니다.',
      '수고하세요, 친구야!',
    ],
    correctIndex: 0,
    explanationVi: '"늦어서 정말 죄송합니다." là câu xin lỗi lịch sự, trang trọng khi đến muộn.',
  },
  {
    id: 'qz_usage_2',
    type: 'usage_choice',
    level: 'intermediate1',
    topic: 'shopping',
    promptVi: 'Trong cửa hàng quần áo, khi muốn hỏi thử đổi size lớn hơn, câu nào tự nhiên nhất?',
    options: [
      '조금 작아서 큰 사이즈로 교환할 수 있을까요?',
      '가격이 너무 싸서 환불해 주세요.',
      '영수증을 버려 주세요.',
      '지하철역에서 환승해야 해요.',
    ],
    correctIndex: 0,
    explanationVi: '교환할 수 있을까요? nghĩa là "Tôi có thể đổi sang kích cỡ lớn hơn được không ạ?".',
  },
  {
    id: 'qz_read_1',
    type: 'reading_comprehension',
    level: 'beginner2',
    topic: 'culture',
    promptVi: 'Đọc đoạn văn ngắn và chọn câu đúng với nội dung:',
    readingPassage:
      '저는 주말마다 친구와 인사동에 갑니다. 거기에서 한국 전통 차를 마시고 예쁜 기념품도 구경합니다. 다음 주에는 한복도 꼭 입어 볼 거예요.',
    options: [
      'Người viết đi Insadong vào các ngày cuối tuần và dự định sẽ mặc thử Hanbok.',
      'Người viết ghét uống trà truyền thống ở Insadong.',
      'Người viết đã mặc Hanbok vào tuần trước rồi.',
      'Người viết luôn đi Insadong một mình.',
    ],
    correctIndex: 0,
    explanationVi: 'Đoạn văn nói rõ: cuối tuần đi cùng bạn, uống trà truyền thống và tuần sau sẽ mặc thử Hanbok (다음 주에는 한복도 꼭 입어 볼 거예요).',
  },
  {
    id: 'qz_read_2',
    type: 'reading_comprehension',
    level: 'intermediate2',
    topic: 'society',
    promptVi: 'Đọc đoạn văn sau và xác định ý chính:',
    readingPassage:
      '최근 온라인 소통이 늘어나면서 직접 얼굴을 보고 대화하는 시간이 줄어들고 있다. 문자 메시지는 편리하지만 상대방의 표정이나 말투를 알기 어려워 오해가 생기기 쉽다. 따라서 중요한 이야기일수록 직접 만나 소통하려는 노력이 필요하다.',
    options: [
      'Nhắn tin trực tuyến luôn truyền đạt cảm xúc tốt hơn gặp mặt.',
      'Vì nhắn tin dễ gây hiểu nhầm nên với chuyện quan trọng cần cố gắng gặp trực tiếp để trò chuyện.',
      'Mọi người không nên dùng điện thoại thông minh nữa.',
      'Xã hội hiện đại không cần giao tiếp giữa các thế hệ.',
    ],
    correctIndex: 1,
    explanationVi: 'Câu kết "따라서 중요한 이야기일수록 직접 만나 소통하려는 노력이 필요하다" tóm tắt ý chính.',
  },
  {
    id: 'qz_err_1',
    type: 'error_spotting',
    level: 'beginner1',
    topic: 'school',
    promptVi: 'Tìm câu có lỗi sai về ngữ pháp tiếng Hàn:',
    options: [
      '① 저는 도서관에 책을 읽어요.',
      '② 오늘 날씨가 정말 좋아요.',
      '③ 친구와 카페에 갔어요.',
      '④ 한국어를 열심히 공부해요.',
    ],
    correctIndex: 0,
    explanationVi: 'Câu ① sai ở tiểu từ 도서관에: khi diễn tả nơi diễn ra hành động (đọc sách), phải dùng 에서 → 도서관에서.',
  },
  {
    id: 'qz_err_2',
    type: 'error_spotting',
    level: 'intermediate1',
    topic: 'emotions',
    promptVi: 'Tìm câu sử dụng sai tiểu từ hoặc cấu trúc:',
    options: [
      '① 제 동생은 한국에 가고 싶어 해요.',
      '② 비가 오기 때문에 길이 미끄러워요.',
      '③ 내일은 날씨가 맑은 거예요.',
      '④ 음악을 들으면서 산책했어요.',
    ],
    correctIndex: 2,
    explanationVi: 'Câu ③ sai vì đuôi dự đoán tương lai của 맑다 phải là 맑을 거예요 (không phải 맑은 거예요).',
  },
];

export function generateQuizQuestions(params: {
  vocabulary: VocabEntry[];
  level: LevelId;
  topic: TopicId | 'all';
  types: QuizQuestionType[];
  count: number;
  seedWordId?: string;
}): QuizQuestion[] {
  const { vocabulary, level, topic, types, count, seedWordId } = params;

  const matchesLevel = (itemLevel: string) => {
    if (level === 'all') return true;
    if (level === 'topik1') return itemLevel === 'intro' || itemLevel === 'beginner1' || itemLevel === 'beginner2' || itemLevel === 'topik1';
    if (level === 'topik2') return itemLevel === 'intermediate1' || itemLevel === 'intermediate2' || itemLevel === 'advanced' || itemLevel === 'topik2';
    return itemLevel === level;
  };

  let poolVocab = vocabulary.filter(
    (v) => matchesLevel(v.level) && (topic === 'all' || v.topic === topic),
  );
  if (poolVocab.length < 6) {
    poolVocab = vocabulary.filter((v) => topic === 'all' || v.topic === topic);
  }
  if (poolVocab.length < 6) {
    poolVocab = vocabulary;
  }

  const seededVocab = seedWordId
    ? vocabulary.find((v) => v.id === seedWordId)
    : undefined;

  const result: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pickDistractors = (target: VocabEntry, countNeeded = 3): VocabEntry[] => {
    const picked: VocabEntry[] = [];
    const seen = new Set<string>([target.id]);
    const n = vocabulary.length;
    if (n <= 1) return picked;
    let attempts = 0;
    while (picked.length < countNeeded && attempts < 40) {
      attempts++;
      const candidate = vocabulary[Math.floor(Math.random() * n)];
      if (candidate && !seen.has(candidate.id)) {
        seen.add(candidate.id);
        picked.push(candidate);
      }
    }
    return picked;
  };

  const makeVocabQuestion = (
    target: VocabEntry,
    qType: 'ko_to_vi' | 'vi_to_ko' | 'listening_mcq',
    idx: number,
  ): QuizQuestion => {
    const distractors = pickDistractors(target, 3);
    const allChoices = shuffle([target, ...distractors]);
    const correctIndex = allChoices.findIndex((c) => c.id === target.id);

    if (qType === 'ko_to_vi') {
      return {
        id: `dyn_k2v_${target.id}_${idx}`,
        type: 'ko_to_vi',
        level: target.level,
        topic: target.topic,
        promptVi: 'Chọn nghĩa tiếng Việt đúng của từ tiếng Hàn sau:',
        koreanPrompt: target.korean,
        options: allChoices.map((c) => c.vietnamese),
        correctIndex,
        explanationVi: `${target.korean} (${target.romanization}) có nghĩa là "${target.vietnamese}". ${target.usageNote}`,
        sourceRef: target.id,
      };
    }

    if (qType === 'vi_to_ko') {
      return {
        id: `dyn_v2k_${target.id}_${idx}`,
        type: 'vi_to_ko',
        level: target.level,
        topic: target.topic,
        promptVi: `Chọn từ tiếng Hàn tương ứng với nghĩa "${target.vietnamese}":`,
        options: allChoices.map((c) => c.korean),
        correctIndex,
        explanationVi: `"${target.vietnamese}" trong tiếng Hàn là ${target.korean} (${target.romanization}).`,
        sourceRef: target.id,
      };
    }

    return {
      id: `dyn_lis_${target.id}_${idx}`,
      type: 'listening_mcq',
      level: target.level,
      topic: target.topic,
      promptVi: 'Nghe phát âm tiếng Hàn và chọn đáp án đúng:',
      audioText: target.korean,
      options: allChoices.map((c) => `${c.korean} — ${c.vietnamese}`),
      correctIndex,
      explanationVi: `Âm thanh vừa phát là "${target.korean}" (${target.romanization}) — nghĩa là ${target.vietnamese}.`,
      sourceRef: target.id,
    };
  };

  // Seed first question if launched from Dictionary
  if (seededVocab) {
    const q1 = makeVocabQuestion(seededVocab, 'ko_to_vi', 0);
    result.push(q1);
    usedIds.add(q1.id);
    if (count >= 3) {
      const q2 = makeVocabQuestion(seededVocab, 'listening_mcq', 1);
      result.push(q2);
      usedIds.add(q2.id);
    }
  }

  // Filter matching static questions
  const staticPool = shuffle(
    STATIC_QUIZ_QUESTIONS.filter(
      (q) =>
        types.includes(q.type) &&
        (level === 'all' || matchesLevel(q.level)) &&
        (topic === 'all' || q.topic === topic),
    ),
  );

  // Add static questions of matching types (relax topic/level if needed)
  const fallbackStatic = shuffle(
    STATIC_QUIZ_QUESTIONS.filter((q) => types.includes(q.type)),
  );
  const combinedStatic = [...staticPool, ...fallbackStatic];

  for (const sq of combinedStatic) {
    if (result.length >= count) break;
    if (!usedIds.has(sq.id)) {
      result.push(sq);
      usedIds.add(sq.id);
    }
  }

  // Add matching_pairs if selected and room remains
  if (types.includes('matching_pairs') && result.length < count) {
    const sample4 = shuffle(poolVocab).slice(0, 4);
    if (sample4.length === 4) {
      result.push({
        id: `dyn_match_${Date.now()}`,
        type: 'matching_pairs',
        level: sample4[0].level,
        topic: sample4[0].topic,
        promptVi: 'Ghép mỗi từ tiếng Hàn với nghĩa tiếng Việt tương ứng:',
        matchingPairs: sample4.map((v) => ({
          id: v.id,
          korean: v.korean,
          vietnamese: v.vietnamese,
        })),
        explanationVi: sample4.map((v) => `${v.korean}: ${v.vietnamese}`).join(' · '),
      });
    }
  }

  // Add grammar questions from GRAMMAR_LIST if grammar_choice is enabled
  if (types.includes('grammar_choice') && result.length < count) {
    const gramPool = shuffle(
      GRAMMAR_LIST.filter((g) => level === 'all' || matchesLevel(g.level)),
    );
    for (const g of gramPool) {
      if (result.length >= count) break;
      const otherG = shuffle(GRAMMAR_LIST.filter((x) => x.id !== g.id)).slice(0, 3);
      const opts = shuffle([g, ...otherG]);
      const id = `dyn_gram_${g.id}`;
      if (!usedIds.has(id)) {
        result.push({
          id,
          type: 'grammar_choice',
          level: g.level,
          topic: g.topic,
          promptVi: `Mẫu ngữ pháp nào có nghĩa "${g.meaningVi}"?`,
          koreanPrompt: g.examples[0]?.korean,
          options: opts.map((o) => o.pattern),
          correctIndex: opts.findIndex((o) => o.id === g.id),
          explanationVi: `${g.pattern} (${g.meaningVi}): ${g.explanationVi}`,
        });
        usedIds.add(id);
      }
    }
  }

  // Fill remaining slots with dynamic vocab questions matching selected types
  const vocabTypes: ('ko_to_vi' | 'vi_to_ko' | 'listening_mcq')[] = [];
  if (types.includes('ko_to_vi')) vocabTypes.push('ko_to_vi');
  if (types.includes('vi_to_ko')) vocabTypes.push('vi_to_ko');
  if (types.includes('listening_mcq')) vocabTypes.push('listening_mcq');
  if (vocabTypes.length === 0) vocabTypes.push('ko_to_vi', 'vi_to_ko');

  const shuffledPool = shuffle(poolVocab);
  let cursor = 0;
  while (result.length < count && cursor < shuffledPool.length * 3) {
    const v = shuffledPool[cursor % shuffledPool.length];
    const qt = vocabTypes[cursor % vocabTypes.length];
    const q = makeVocabQuestion(v, qt, cursor + 10);
    if (!usedIds.has(q.id)) {
      result.push(q);
      usedIds.add(q.id);
    }
    cursor++;
  }

  return shuffle(result).slice(0, count);
}

export const TOPIK_MOCK_EXAMS: TopikMockExam[] = [
  {
    id: 'topik1_full_mock',
    title: 'Đề thi thử TOPIK I tổng hợp (Mẫu 01)',
    subtitle: 'Mô phỏng cấu trúc Sơ cấp (Cấp 1–2): Nghe hiểu + Đọc hiểu',
    level: 'topik1',
    modeLabel: 'TOPIK I · Tổng hợp',
    skills: ['listening', 'reading'],
    durationMinutes: 20,
    instructionsVi: [
      'Đây là bài thi thử mô phỏng dùng để luyện tập, không phải đề thi chính thức của kỳ thi TOPIK.',
      'Phần Nghe mỗi câu chỉ được nghe tối đa 2 lần ở chế độ thi tính giờ.',
      'Bạn có thể đánh dấu câu cần xem lại và di chuyển tự do giữa các câu trước khi bấm Nộp bài.',
    ],
    questions: [
      {
        id: 't1_q1',
        number: 1,
        skill: 'listening',
        level: 'topik1',
        topic: 'greetings',
        promptVi: 'Nghe đoạn hội thoại ngắn và chọn câu trả lời tiếp theo phù hợp nhất:',
        audioScript: '가: 오늘 날씨가 참 좋지요? 나: 네, 정말 따뜻하고 좋네요.',
        maxAudioReplays: 2,
        options: [
          'Đúng rồi, thời tiết thật ấm áp và đẹp.',
          'Không, hôm qua tôi đã đi thư viện.',
          'Tôi thích uống cà phê đá.',
          'Xin lỗi, tôi đến muộn 10 phút.',
        ],
        correctIndex: 0,
        explanationVi: 'Người A khen thời tiết hôm nay đẹp, người B đồng tình: "네, 정말 따뜻하고 좋네요" (Vâng, thật sự ấm áp và dễ chịu).',
        points: 10,
      },
      {
        id: 't1_q2',
        number: 2,
        skill: 'listening',
        level: 'topik1',
        topic: 'shopping',
        promptVi: 'Nghe và xác định địa điểm diễn ra cuộc hội thoại:',
        audioScript: '가: 어서 오세요. 뭘 찾으세요? 나: 따뜻한 딸기 라떼 한 잔하고 빵 하나 주세요.',
        maxAudioReplays: 2,
        options: ['Hiệu thuốc (약국)', 'Quán cà phê / Tiệm bánh (카페)', 'Ga tàu điện ngầm (지하철역)', 'Thư viện (도서관)'],
        correctIndex: 1,
        explanationVi: 'Khách gọi "딸기 라떼 한 잔하고 빵 하나" (1 ly latte dâu và 1 bánh mì) nên địa điểm là quán cà phê.',
        points: 10,
      },
      {
        id: 't1_q3',
        number: 3,
        skill: 'listening',
        level: 'topik1',
        topic: 'transport',
        promptVi: 'Nghe và chọn phương tiện mà người nói sẽ sử dụng:',
        audioScript: '가: 오늘 회사에 버스로 가요? 나: 아니요, 비가 와서 길이 막힐 것 같아 지하철을 탈 거예요.',
        maxAudioReplays: 2,
        options: ['Xe buýt', 'Xe đạp', 'Tàu điện ngầm', 'Đi bộ'],
        correctIndex: 2,
        explanationVi: 'Vì trời mưa sợ tắc đường nên người nói chọn đi tàu điện ngầm ("지하철을 탈 거예요").',
        points: 10,
      },
      {
        id: 't1_q4',
        number: 4,
        skill: 'listening',
        level: 'topik1',
        topic: 'friends',
        promptVi: 'Nghe và chọn việc hai người sẽ làm vào cuối tuần:',
        audioScript: '가: 이번 토요일에 뭐 해요? 나: 친구하고 인왕산에 등산하러 갈 거예요. 같이 갈래요?',
        maxAudioReplays: 2,
        options: ['Đi leo núi', 'Đi xem phim', 'Đi mua sắm ở chợ', 'Ở nhà nấu ăn'],
        correctIndex: 0,
        explanationVi: '등산하러 갈 거예요 = Sẽ đi leo núi.',
        points: 10,
      },
      {
        id: 't1_q5',
        number: 5,
        skill: 'reading',
        level: 'topik1',
        topic: 'food',
        promptVi: 'Chọn từ thích hợp nhất điền vào chỗ trống:',
        passageKorean: '아침을 안 먹어서 지금 아주 (   ). 빨리 식당에 가서 밥을 먹고 싶어요.',
        options: ['배고파요', '재미있어요', '시원해요', '반가워요'],
        correctIndex: 0,
        explanationVi: 'Chưa ăn sáng nên bây giờ rất đói (배고파요).',
        points: 10,
      },
      {
        id: 't1_q6',
        number: 6,
        skill: 'reading',
        level: 'topik1',
        topic: 'school',
        promptVi: 'Chọn ngữ pháp đúng điền vào chỗ trống:',
        passageKorean: '내일은 한국어 시험이 있기 때문에 오늘 밤에 집에서 (   ).',
        options: ['공부할 거예요', '공부했어요', '공부하세요', '공부하고 싶어요'],
        correctIndex: 0,
        explanationVi: 'Nói về kế hoạch tối nay (내일은... 오늘 밤에) dùng thì tương lai -(으)ㄹ 거예요.',
        points: 10,
      },
      {
        id: 't1_q7',
        number: 7,
        skill: 'reading',
        level: 'topik1',
        topic: 'culture',
        promptVi: 'Đọc đoạn văn và chọn câu đúng với nội dung:',
        passageKorean:
          '우리 동네 도서관은 아침 9시에 문을 엽니다. 그리고 저녁 8시에 문을 닫습니다. 토요일과 일요일에도 문을 열지만 월요일에는 쉽니다.',
        options: [
          'Thư viện đóng cửa vào Thứ Hai hàng tuần.',
          'Thư viện chỉ mở cửa đến 5 giờ chiều.',
          'Thư viện nghỉ vào Thứ Bảy và Chủ Nhật.',
          'Thư viện mở cửa lúc 8 giờ sáng.',
        ],
        correctIndex: 0,
        explanationVi: 'Đoạn văn viết "월요일에는 쉽니다" (nghỉ vào Thứ Hai).',
        points: 15,
      },
      {
        id: 't1_q8',
        number: 8,
        skill: 'reading',
        level: 'topik1',
        topic: 'travel',
        promptVi: 'Đọc đoạn văn và chọn tiêu đề/chủ đề phù hợp nhất:',
        passageKorean:
          '저는 지난 주말에 부산 바다에 갔습니다. 파란 하늘과 넓은 바다가 정말 아름다웠습니다. 바닷가에서 맛있는 회도 먹고 사진도 많이 찍었습니다.',
        options: [
          'Kỷ niệm chuyến du lịch biển Busan cuối tuần qua',
          'Cách mua thẻ giao thông tại Seoul',
          'Kinh nghiệm thi đỗ kỳ thi đại học',
          'Hướng dẫn nấu món canh kim chi',
        ],
        correctIndex: 0,
        explanationVi: 'Toàn bộ đoạn văn kể về chuyến đi biển Busan vào cuối tuần trước.',
        points: 15,
      },
    ],
  },
  {
    id: 'topik2_full_mock',
    title: 'Đề thi thử TOPIK II tổng hợp (Mẫu 01)',
    subtitle: 'Mô phỏng Trung – Cao cấp (Cấp 3–6): Nghe + Đọc + Viết (câu & đoạn văn)',
    level: 'topik2',
    modeLabel: 'TOPIK II · Tổng hợp',
    skills: ['listening', 'reading', 'writing'],
    durationMinutes: 35,
    instructionsVi: [
      'Đây là đề thi thử mô phỏng giúp luyện tập kỹ năng TOPIK II, không phải đề thi chính thức.',
      'Phần Viết gồm hoàn thành câu và viết đoạn văn ngắn kèm thang tiêu chí tham khảo để tự đối chiếu hoặc nhận gợi ý tham khảo.',
      'Thời gian được lưu tự động để tránh lệch giờ khi bạn chuyển câu hoặc tải lại trang.',
    ],
    questions: [
      {
        id: 't2_q1',
        number: 1,
        skill: 'listening',
        level: 'topik2',
        topic: 'work',
        promptVi: 'Nghe đoạn hội thoại và chọn thái độ/hành động tiếp theo của người nữ:',
        audioScript:
          '남: 팀장님, 이번 신제품 홍보 자료 초안을 다 작성했습니다. 여: 수고했어요. 제가 오늘 오후 안으로 검토한 뒤에 수정할 부분을 알려 줄게요.',
        maxAudioReplays: 2,
        options: [
          'Xem xét bản nháp trong buổi chiều và báo lại phần cần chỉnh sửa.',
          'Hủy bỏ dự án quảng bá sản phẩm mới.',
          'Yêu cầu nhân viên nam tự in tài liệu ngay lập tức.',
          'Hoãn cuộc họp sang tháng sau.',
        ],
        correctIndex: 0,
        explanationVi: 'Người nữ nói: "제가 오늘 오후 안으로 검토한 뒤에 수정할 부분을 알려 줄게요."',
        points: 10,
      },
      {
        id: 't2_q2',
        number: 2,
        skill: 'listening',
        level: 'topik2',
        topic: 'environment',
        promptVi: 'Nghe bản tin ngắn và chọn ý đúng với nội dung:',
        audioScript:
          '최근 많은 카페에서 일회용 플라스틱 컵 사용을 줄이기 위해 다회용 컵 보증금 제도를 도입하고 있습니다. 컵을 반납하면 보증금을 돌려받을 수 있어 소비자들의 참여율이 점차 높아지고 있습니다.',
        maxAudioReplays: 2,
        options: [
          'Khi trả lại cốc dùng nhiều lần, khách hàng sẽ nhận lại tiền đặt cọc.',
          'Người tiêu dùng phản đối chính sách bảo vệ môi trường.',
          'Các quán cà phê tăng giá bán cốc nhựa dùng một lần.',
          'Chính sách này chỉ áp dụng tại các trường học.',
        ],
        correctIndex: 0,
        explanationVi: '"컵을 반납하면 보증금을 돌려받을 수 있어" — trả cốc sẽ được hoàn tiền cọc.',
        points: 10,
      },
      {
        id: 't2_q3',
        number: 3,
        skill: 'reading',
        level: 'topik2',
        topic: 'society',
        promptVi: 'Chọn cụm ngữ pháp phù hợp nhất với ngữ cảnh văn viết:',
        passageKorean:
          '스마트폰의 보급으로 정보가 빠르게 공유되고 있을 뿐만 아니라 생활이 한층 편리해졌다. 그러나 지나친 사용은 수면 부족을 (   ) 건강에 악영향을 미칠 수 있다.',
        options: ['유발하여', '칭찬하여', '보장하여', '격려하여'],
        correctIndex: 0,
        explanationVi: '유발하다 nghĩa là "gây ra (hệ quả tiêu cực như thiếu ngủ)".',
        points: 10,
      },
      {
        id: 't2_q4',
        number: 4,
        skill: 'reading',
        level: 'topik2',
        topic: 'idioms',
        promptVi: 'Chọn quán dụng ngữ phù hợp thay thế cho phần gạch chân:',
        passageKorean:
          '김 대리는 사교성이 좋아서 회사 안팎으로 아는 사람이 정말 많다. → 김 대리는 (   ) 사람이다.',
        options: ['발이 넓은', '눈이 높은', '입이 무거운', '손이 큰'],
        correctIndex: 0,
        explanationVi: '발이 넓다 nghĩa là quen biết rộng, giao thiệp rộng.',
        points: 10,
      },
      {
        id: 't2_q5',
        number: 5,
        skill: 'reading',
        level: 'topik2',
        topic: 'economy',
        promptVi: 'Đọc đoạn văn và chọn đáp án đúng với nội dung bài đọc:',
        passageKorean:
          '과거에는 물건을 직접 소유하는 것이 중요했지만, 최근에는 필요한 기간 동안만 빌려 쓰는 공유 경제가 주목받고 있다. 공유 경제는 소비자의 경제적 부담을 덜어 줄 뿐만 아니라 자원의 낭비를 막아 환경 보호에도 긍정적인 영향을 미친다.',
        options: [
          'Kinh tế chia sẻ vừa giảm gánh nặng tài chính cho người tiêu dùng vừa giúp bảo vệ môi trường.',
          'Người tiêu dùng ngày nay chỉ muốn sở hữu vĩnh viễn mọi món đồ.',
          'Kinh tế chia sẻ làm tăng sự lãng phí tài nguyên.',
          'Không ai quan tâm đến việc thuê đồ dùng ngắn hạn.',
        ],
        correctIndex: 0,
        explanationVi: 'Bài đọc nêu hai lợi ích rõ ràng: giảm gánh nặng kinh tế (경제적 부담을 덜어 줄) và bảo vệ môi trường (환경 보호에도 긍정적인 영향).',
        points: 15,
      },
      {
        id: 't2_q6',
        number: 6,
        skill: 'writing',
        level: 'topik2',
        topic: 'education',
        writingType: 'sentence_completion',
        promptVi: 'Phần Viết (Dạng câu 51–52): Hoàn thành câu tiếng Hàn phù hợp vào chỗ trống (ㄱ) bằng đuôi văn viết -다/는다 hoặc -아/어야 한다:',
        writingPromptKo:
          '외국어를 잘하기 위해서는 단어를 많이 외우는 것도 중요하지만 무엇보다 매일 소리 내어 (   ㄱ   ). 왜냐하면 직접 말해 보아야 표현이 자연스럽게 익혀지기 때문이다.',
        minChars: 8,
        maxChars: 80,
        rubricCriteria: [
          'Đúng ngữ cảnh câu (nhấn mạnh việc luyện nói thành tiếng mỗi ngày).',
          'Sử dụng đúng văn phong viết (-는 것이 중요하다 / -연습해야 한다).',
          'Không sai chính tả và tiểu từ cơ bản.',
        ],
        sampleAnswer: '말하는 연습을 꾸준히 해야 한다',
        explanationVi: 'Có thể điền các cụm như "말하는 연습을 해야 한다" hoặc "연습해 보는 것이 좋다".',
        points: 15,
      },
      {
        id: 't2_q7',
        number: 7,
        skill: 'writing',
        level: 'topik2',
        topic: 'society',
        writingType: 'essay',
        promptVi: 'Phần Viết (Dạng đoạn văn ngắn 150–300 chữ): Viết đoạn văn ngắn tiếng Hàn trình bày suy nghĩ của bạn về chủ đề sau:',
        writingPromptKo:
          '주제: 매일 15분씩 꾸준히 공부하는 습관이 목표 달성에 미치는 영향 (Ảnh hưởng của thói quen học đều đặn 15 phút mỗi ngày tới việc đạt mục tiêu). Hãy viết khoảng 150–300 ký tự bằng thể văn viết (-다/는다).',
        minChars: 80,
        maxChars: 350,
        rubricCriteria: [
          'Nêu rõ luận điểm về giá trị của sự kiên trì mỗi ngày (꾸준함).',
          'Có sử dụng từ nối logic (그러나, 따라서, 왜냐하면, -기 때문이다).',
          'Dùng nhất quán thể văn viết chuẩn TOPIK (-다/는다, -이다).',
        ],
        sampleAnswer:
          '목표를 달성하기 위해서는 한 번에 많은 시간을 투자하는 것보다 매일 15분씩 꾸준히 공부하는 습관이 훨씬 중요하다. 작은 노력이 쌓이면 큰 실력 향상으로 이어지기 때문이다. 처음에는 변화가 크지 않아 보일 수 있다. 그러나 하루도 빠짐없이 반복하다 보면 자신감이 생기고 결국 원하는 목표를 이룰 수 있을 것이다.',
        explanationVi: 'Bài viết không được chấm điểm tự động thay thế giám khảo TOPIK; bạn có thể đối chiếu với thang tiêu chí và bài mẫu tham khảo.',
        points: 30,
      },
    ],
  },
  {
    id: 'topik1_reading_focus',
    title: 'Luyện kỹ năng Đọc TOPIK I – Đời sống hàng ngày',
    subtitle: 'Tập trung kỹ năng Đọc hiểu Sơ cấp qua chủ đề ẩm thực, mua sắm, đi lại',
    level: 'topik1',
    modeLabel: 'Theo kỹ năng · Đọc',
    skills: ['reading'],
    durationMinutes: 12,
    instructionsVi: [
      'Bài luyện tập chuyên sâu kỹ năng Đọc ở cấp độ TOPIK I.',
      'Hãy chú ý các tiểu từ chỉ địa điểm, thời gian và từ nối nguyên nhân – kết quả.',
    ],
    questions: [
      {
        id: 't1r_1',
        number: 1,
        skill: 'reading',
        level: 'topik1',
        topic: 'food',
        promptVi: 'Chọn câu có nội dung đúng với biển thông báo sau:',
        passageKorean: '[안내] 이 카페에서는 텀블러를 가지고 오시면 음료 가격을 500원 할인해 드립니다.',
        options: [
          'Mang bình cá nhân đến quán sẽ được giảm 500 won cho đồ uống.',
          'Quán cà phê chỉ bán bình giữ nhiệt giá 500 won.',
          'Không được mang đồ uống ra khỏi quán.',
          'Quán tặng miễn phí một ly cà phê mỗi ngày.',
        ],
        correctIndex: 0,
        explanationVi: '"500원 할인해 드립니다" nghĩa là giảm giá 500 won.',
        points: 25,
      },
      {
        id: 't1r_2',
        number: 2,
        skill: 'reading',
        level: 'topik1',
        topic: 'transport',
        promptVi: 'Chọn từ thích hợp điền vào chỗ trống:',
        passageKorean: '시청역에서 내린 후에 1호선으로 (   ) 집까지 금방 갈 수 있어요.',
        options: ['갈아타면', '기다리면', '계산하면', '주문하면'],
        correctIndex: 0,
        explanationVi: '갈아타다 = chuyển tuyến tàu/xe.',
        points: 25,
      },
      {
        id: 't1r_3',
        number: 3,
        skill: 'reading',
        level: 'topik1',
        topic: 'weather',
        promptVi: 'Đọc đoạn văn và chọn đáp án đúng:',
        passageKorean:
          '한국의 가을은 하늘이 높고 맑아서 여행하기에 가장 좋은 계절입니다. 산에 가면 빨갛고 노란 단풍을 볼 수 있습니다.',
        options: [
          'Mùa thu ở Hàn Quốc bầu trời trong xanh và có lá phong đỏ vàng rất đẹp.',
          'Mùa thu ở Hàn Quốc thường có tuyết rơi dày.',
          'Mùa thu không thích hợp để đi du lịch.',
          'Chỉ có thể ngắm lá phong ở bãi biển.',
        ],
        correctIndex: 0,
        explanationVi: '단풍 = lá phong đổi màu mùa thu.',
        points: 25,
      },
      {
        id: 't1r_4',
        number: 4,
        skill: 'reading',
        level: 'topik1',
        topic: 'health',
        promptVi: 'Chọn câu tiếp theo hợp lý nhất:',
        passageKorean: '요즘 어제보다 날씨가 갑자기 추워졌어요. 감기에 걸리지 않으려면 (   ).',
        options: [
          '따뜻한 옷을 입고 물을 자주 마셔야 해요',
          '차가운 아이스크림을 많이 먹어야 해요',
          '창문을 모두 열어 놓고 자야 해요',
          '운동을 전혀 하지 말아야 해요',
        ],
        correctIndex: 0,
        explanationVi: 'Để không bị cảm lạnh khi trời trở lạnh, cần mặc ấm và uống nước thường xuyên.',
        points: 25,
      },
    ],
  },
  {
    id: 'topik2_listening_focus',
    title: 'Luyện kỹ năng Nghe TOPIK II – Chủ đề Xã hội & Công việc',
    subtitle: 'Luyện nghe hội thoại công sở và bản tin ngắn cấp độ Trung – Cao cấp',
    level: 'topik2',
    modeLabel: 'Theo kỹ năng · Nghe',
    skills: ['listening'],
    durationMinutes: 15,
    instructionsVi: [
      'Bài luyện tập kỹ năng Nghe TOPIK II sử dụng giọng đọc tiếng Hàn chuẩn ko-KR.',
      'Hãy tập trung nắm bắt từ khóa chỉ mục đích, nguyên nhân và kết luận của người nói.',
    ],
    questions: [
      {
        id: 't2l_1',
        number: 1,
        skill: 'listening',
        level: 'topik2',
        topic: 'technology',
        promptVi: 'Nghe đoạn trích và chọn ý đúng với nội dung:',
        audioScript:
          '인공지능 번역기의 성능이 좋아지면서 외국어 학습의 필요성에 대해 의문을 갖는 사람도 있습니다. 하지만 언어는 단순한 정보 전달을 넘어 상대방의 문화와 감정을 이해하는 다리 역할을 하기 때문에 직접 배우는 가치는 여전히 큽니다.',
        maxAudioReplays: 2,
        options: [
          'Dù máy dịch AI phát triển, việc tự học ngoại ngữ vẫn rất giá trị vì giúp thấu hiểu văn hóa và cảm xúc.',
          'Máy dịch AI đã thay thế hoàn toàn nhu cầu học ngoại ngữ.',
          'Học ngoại ngữ chỉ dùng để truyền đạt thông tin kỹ thuật.',
          'Không cần tìm hiểu văn hóa khi học ngôn ngữ mới.',
        ],
        correctIndex: 0,
        explanationVi: 'Người nói khẳng định ngôn ngữ là cầu nối văn hóa và cảm xúc nên giá trị tự học vẫn rất lớn ("직접 배우는 가치는 여전히 큽니다").',
        points: 50,
      },
      {
        id: 't2l_2',
        number: 2,
        skill: 'listening',
        level: 'topik2',
        topic: 'society',
        promptVi: 'Nghe đoạn phỏng vấn và chọn lý do người nói tham gia hoạt động tình nguyện:',
        audioScript:
          '처음에는 단순히 방학 시간을 알차게 보내고 싶어서 봉사를 시작했어요. 그런데 어르신들께 한글을 가르쳐 드리면서 오히려 제가 더 큰 행복과 보람을 느끼게 되었습니다.',
        maxAudioReplays: 2,
        options: [
          'Ban đầu muốn dùng kỳ nghỉ hiệu quả, sau đó cảm thấy hạnh phúc và ý nghĩa khi dạy chữ Hangul.',
          'Bị nhà trường bắt buộc phải tham gia.',
          'Để nhận học bổng du học ngay lập tức.',
          'Vì muốn mở quán cà phê cùng bạn.',
        ],
        correctIndex: 0,
        explanationVi: 'Từ khóa: "방학 시간을 알차게 보내고 싶어서" và "큰 행복과 보람을 느끼게 되었습니다".',
        points: 50,
      },
    ],
  },
];
