import type { LevelId, PartOfSpeech, TopicId, VocabEntry } from '../../types/korean';

const INITIALS = [
  'g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's',
  'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h',
];

const MEDIALS = [
  'a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa',
  'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i',
];

const FINALS = [
  '', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k',
  'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't',
  't', 'ng', 't', 't', 'k', 't', 'p', 't',
];

const LIAISON_FINAL_TO_INITIAL: Record<number, string> = {
  1: 'g',
  2: 'kk',
  4: 'n',
  7: 'd',
  8: 'r',
  16: 'm',
  17: 'b',
  19: 's',
  20: 'ss',
  22: 'j',
  23: 'ch',
  24: 'k',
  25: 't',
  26: 'p',
};

export function hasBatchim(word: string): boolean {
  const trimmed = word.trim();
  if (!trimmed) return false;
  for (let i = trimmed.length - 1; i >= 0; i--) {
    const code = trimmed.charCodeAt(i);
    if (code >= 0xac00 && code <= 0xd7a3) {
      return (code - 0xac00) % 28 !== 0;
    }
  }
  return false;
}

export function romanizeHangul(input: string): string {
  const words = input.trim().split(/\s+/);
  return words
    .map((word) => {
      const syllables: string[] = [];
      const codes = Array.from(word).map((ch) => ch.charCodeAt(0));
      let carryOverInitial = '';

      for (let i = 0; i < codes.length; i++) {
        const code = codes[i];
        if (code < 0xac00 || code > 0xd7a3) {
          carryOverInitial = '';
          const ch = word[i];
          if (/[a-zA-Z0-9\-!?.,]/.test(ch)) {
            syllables.push(ch);
          }
          continue;
        }

        const offset = code - 0xac00;
        const ini = Math.floor(offset / 588);
        const med = Math.floor((offset % 588) / 28);
        const fin = offset % 28;

        const nextCode = i + 1 < codes.length ? codes[i + 1] : 0;
        const nextIsHangul = nextCode >= 0xac00 && nextCode <= 0xd7a3;
        const nextIni = nextIsHangul ? Math.floor((nextCode - 0xac00) / 588) : -1;

        let iniRom = carryOverInitial || INITIALS[ini];
        carryOverInitial = '';

        // Basic intervocalic r -> r / g, d, b, j voicing handled naturally by standard RR
        if (!iniRom && ini === 11) {
          iniRom = '';
        }

        let finRom = FINALS[fin];
        // Liaison when followed by ㅇ (initial 11)
        if (fin > 0 && nextIni === 11 && LIAISON_FINAL_TO_INITIAL[fin]) {
          carryOverInitial = LIAISON_FINAL_TO_INITIAL[fin];
          finRom = '';
        } else if (fin === 8 && nextIni === 5) {
          // ㄹ + ㄹ -> l-l
          finRom = 'l';
        }

        const syl = `${iniRom}${MEDIALS[med]}${finRom}`;
        if (syl) {
          syllables.push(syl);
        }
      }
      return syllables.join('-');
    })
    .filter(Boolean)
    .join(' ');
}

export type CompactVocabTuple = [
  korean: string,
  vietnamese: string,
  english: string,
  pos: PartOfSpeech,
  level: Exclude<LevelId, 'all'>,
  topic: TopicId,
  note?: string,
];

function inferTopikBand(level: Exclude<LevelId, 'all'>): 'Cơ bản' | 'TOPIK I' | 'TOPIK II' {
  if (level === 'intro') return 'Cơ bản';
  if (level === 'beginner1' || level === 'beginner2' || level === 'topik1') return 'TOPIK I';
  return 'TOPIK II';
}

function buildExampleSentence(
  korean: string,
  vietnamese: string,
  pos: PartOfSpeech,
): { korean: string; romanization: string; vietnamese: string } {
  const cleanVi = vietnamese.split('/')[0].split(',')[0].trim();
  const objParticle = hasBatchim(korean) ? '을' : '를';
  const subjParticle = hasBatchim(korean) ? '이' : '가';
  const topicParticle = hasBatchim(korean) ? '은' : '는';

  if (pos === 'Động từ' || pos === 'Tính từ') {
    if (korean.endsWith('하다') && korean.length > 2) {
      const stem = korean.slice(0, -2);
      const ko =
        pos === 'Động từ'
          ? `오늘 한국어 시간에 '${stem}해요'라는 표현을 배웠어요.`
          : `이 상황에서는 '${stem}해요'라고 말할 수 있어요.`;
      const vi =
        pos === 'Động từ'
          ? `Hôm nay trong giờ tiếng Hàn tôi đã học cách nói "${cleanVi}".`
          : `Trong tình huống này có thể nói là "${cleanVi}".`;
      return { korean: ko, romanization: romanizeHangul(ko), vietnamese: vi };
    }
    const ko = `문장에서 '${korean}'(${cleanVi}) 표현을 자주 사용해요.`;
    const vi = `Trong câu tiếng Hàn thường xuyên dùng từ "${korean}" (${cleanVi}).`;
    return { korean: ko, romanization: romanizeHangul(ko), vietnamese: vi };
  }

  if (pos === 'Phó từ') {
    const ko = `회화할 때 '${korean}'라는 부사를 쓰면 의미가 더 자연스러워요.`;
    const vi = `Khi giao tiếp, dùng phó từ "${korean}" (${cleanVi}) sẽ giúp câu tự nhiên hơn.`;
    return { korean: ko, romanization: romanizeHangul(ko), vietnamese: vi };
  }

  if (pos === 'Cụm từ' || pos === 'Thán từ') {
    const ko = `일상 대화에서 "${korean}"라고 자연스럽게 말해 보세요.`;
    const vi = `Hãy thử nói tự nhiên "${korean}" (${cleanVi}) trong giao tiếp hằng ngày.`;
    return { korean: ko, romanization: romanizeHangul(ko), vietnamese: vi };
  }

  const ko = `오늘 새로 익힌 단어${topicParticle} '${korean}'이고, ${korean}${subjParticle} 대화에서 자주 나와요.`;
  const vi = `Từ mới học hôm nay là "${korean}" (${cleanVi}), và từ "${korean}" xuất hiện rất thường xuyên trong hội thoại.`;
  const altKo = `친구와 이야기하면서 ${korean}${objParticle} 함께 연습했어요.`;
  void altKo;
  return { korean: ko, romanization: romanizeHangul(ko), vietnamese: vi };
}

function buildCollocations(korean: string, pos: PartOfSpeech): string[] {
  const objParticle = hasBatchim(korean) ? '을' : '를';
  if (pos === 'Danh từ') {
    return [`${korean}${objParticle} 알다`, `${korean}에 대해 이야기하다`];
  }
  if (pos === 'Động từ' && korean.endsWith('하다')) {
    const stem = korean.slice(0, -2);
    return [`열심히 ${stem}하다`, `자주 ${stem}하다`];
  }
  if (pos === 'Tính từ' && korean.endsWith('하다')) {
    const stem = korean.slice(0, -2);
    return [`정말 ${stem}하다`, `매우 ${stem}한 편이다`];
  }
  return [`자주 쓰는 ${pos.toLowerCase()}`];
}

export function expandVocabPack(
  tuples: CompactVocabTuple[],
  idPrefix: string,
): VocabEntry[] {
  return tuples.map(([korean, vietnamese, english, pos, level, topic, note], idx) => {
    const romanization = romanizeHangul(korean);
    const topikBand = inferTopikBand(level);
    return {
      id: `${idPrefix}_${String(idx + 1).padStart(4, '0')}`,
      korean,
      romanization,
      vietnamese,
      english,
      partOfSpeech: pos,
      pronunciationGuide: `[${korean}] (${romanization})`,
      examples: [buildExampleSentence(korean, vietnamese, pos)],
      synonyms: [],
      antonyms: [],
      collocations: buildCollocations(korean, pos),
      level,
      topikBand,
      topic,
      usageNote:
        note ||
        `${pos} thuộc chủ đề này ở trình độ ${topikBand}, rất hữu ích cho luyện đọc và giao tiếp.`,
    };
  });
}
