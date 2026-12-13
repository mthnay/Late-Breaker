/**
 * "Which F1 driver are you?" — a light-hearted personality quiz. Each answer adds points to a few
 * traits; the driver whose trait profile matches the total best is the result. The descriptions are
 * playful takes on each driver's public racing style, not facts about the person.
 */

export const TRAITS = [
  "attack",
  "cool",
  "craft",
  "flair",
  "fresh",
  "grit",
] as const;
export type Trait = (typeof TRAITS)[number];
type Points = Partial<Record<Trait, number>>;
type Text = { tr: string; en: string };

export type QuizDriver = {
  id: string;
  name: string;
  team: string;
  profile: Points;
  blurb: Text;
};

export const QUIZ_DRIVERS: QuizDriver[] = [
  {
    id: "max_verstappen",
    name: "Max Verstappen",
    team: "red_bull",
    profile: { attack: 3, grit: 2, cool: 1 },
    blurb: {
      tr: "Boşluk gördüğün an oradasın. Kazanmak için geldin, ikincilik sana teselli gibi gelir. Yağmur mu yağıyor? Daha iyi.",
      en: "If there's a gap, you're already in it. You came to win and second place feels like a consolation prize. Rain? Even better.",
    },
  },
  {
    id: "hamilton",
    name: "Lewis Hamilton",
    team: "ferrari",
    profile: { craft: 2, flair: 2, grit: 2 },
    blurb: {
      tr: "Yılların tecrübesi ve kendine has bir tarz. Lastiği son tura kadar yaşatırsın, pistin dışında da sahnede olmayı bilirsin.",
      en: "Years of know-how with a style all your own. You make the tyres last to the final lap and you own the stage off the track too.",
    },
  },
  {
    id: "leclerc",
    name: "Charles Leclerc",
    team: "ferrari",
    profile: { attack: 2, flair: 2, grit: 1 },
    blurb: {
      tr: "Tek tur hızı sende. Cumartesi herkesi şaşırtırsın, kalbin yarışla birlikte atar; tutkulu ve biraz da romantiksin.",
      en: "One-lap pace is your thing. You stun everyone on Saturday and race with your heart — passionate, and a bit of a romantic.",
    },
  },
  {
    id: "norris",
    name: "Lando Norris",
    team: "mclaren",
    profile: { flair: 3, fresh: 1, attack: 1 },
    blurb: {
      tr: "Garajın neşesi sensin. Kaskın kadar esprilerin de renkli; ama vizör inince ciddiyet başlar.",
      en: "You're the life of the garage. Your jokes are as colourful as your helmet, but once the visor drops it's all business.",
    },
  },
  {
    id: "piastri",
    name: "Oscar Piastri",
    team: "mclaren",
    profile: { cool: 3, craft: 1 },
    blurb: {
      tr: "Telsizde sesin hiç yükselmez. Baskı altında daha da sakinleşirsin; herkes heyecanlanırken sen işini yaparsın.",
      en: "Your voice never rises on the radio. Pressure only makes you calmer; while everyone else gets excited, you just get on with it.",
    },
  },
  {
    id: "russell",
    name: "George Russell",
    team: "mercedes",
    profile: { craft: 3, cool: 1 },
    blurb: {
      tr: "Her şeyi planlarsın: veri, strateji, lastik penceresi. Sıralamada kusursuz turu bulur, yarışı satranç gibi oynarsın.",
      en: "You plan everything: data, strategy, the tyre window. You find the perfect qualifying lap and play the race like chess.",
    },
  },
  {
    id: "alonso",
    name: "Fernando Alonso",
    team: "aston_martin",
    profile: { craft: 2, grit: 3 },
    blurb: {
      tr: "Asla pes etmezsin. Her aracı olduğundan hızlı gösterirsin, son tura kadar bir numara saklarsın. Tecrübe senin süper gücün.",
      en: "You never give up. You make any car look faster than it is and keep a trick up your sleeve until the last lap. Experience is your superpower.",
    },
  },
  {
    id: "antonelli",
    name: "Kimi Antonelli",
    team: "mercedes",
    profile: { fresh: 3, attack: 1 },
    blurb: {
      tr: "Genç, aç ve korkusuzsun. Her hafta sonu yeni bir şey öğrenir, bir sonrakinde daha hızlı dönersin. Gelecek senin.",
      en: "Young, hungry and fearless. You learn something every weekend and come back faster the next. The future is yours.",
    },
  },
];

export type QuizQuestion = {
  q: Text;
  answers: { text: Text; points: Points }[];
};

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    q: {
      tr: "Yarış startında ışıklar sönüyor. İlk virajda ne yaparsın?",
      en: "The lights go out. What do you do at turn one?",
    },
    answers: [
      {
        text: {
          tr: "İçeriden dalarım, yer varsa benimdir",
          en: "Dive down the inside — if there's room, it's mine",
        },
        points: { attack: 2, grit: 1 },
      },
      {
        text: {
          tr: "Temiz geçerim, yarış uzun",
          en: "Keep it clean, it's a long race",
        },
        points: { cool: 2, craft: 1 },
      },
      {
        text: {
          tr: "Dışarıdan cesur bir manevra, herkes konuşsun",
          en: "A bold move round the outside, give them something to talk about",
        },
        points: { flair: 2, attack: 1 },
      },
      {
        text: {
          tr: "Öndekileri izler, hatalarını beklerim",
          en: "Watch the cars ahead and wait for a mistake",
        },
        points: { craft: 2, grit: 1 },
      },
    ],
  },
  {
    q: {
      tr: "Mühendisin telsizden 'Plan B' diyor. Tepkin?",
      en: "Your engineer says 'Plan B' on the radio. Your reaction?",
    },
    answers: [
      {
        text: {
          tr: "'Anlaşıldı.' Başka söze gerek yok",
          en: "'Copy.' Nothing more to say",
        },
        points: { cool: 3 },
      },
      {
        text: {
          tr: "Plan B'yi zaten ben önermiştim",
          en: "I suggested Plan B in the first place",
        },
        points: { craft: 2, grit: 1 },
      },
      {
        text: {
          tr: "'Plan A'ya ne oldu?!' diye bağırırım",
          en: "Shout 'What happened to Plan A?!'",
        },
        points: { attack: 1, flair: 2 },
      },
      {
        text: {
          tr: "Heyecanlanırım, yeni bir şey denemek güzel",
          en: "Get excited — trying something new is fun",
        },
        points: { fresh: 2, flair: 1 },
      },
    ],
  },
  {
    q: {
      tr: "Yarışsız bir hafta sonu. Ne yaparsın?",
      en: "A weekend without a race. What do you do?",
    },
    answers: [
      {
        text: {
          tr: "Simülatöre otururum, tur atmaya devam",
          en: "Jump in the simulator and keep lapping",
        },
        points: { attack: 1, grit: 2 },
      },
      {
        text: {
          tr: "Yayın açar, oyun oynar, takipçilerle takılırım",
          en: "Go live, play games, hang out with followers",
        },
        points: { flair: 3 },
      },
      {
        text: {
          tr: "Verileri baştan inceler, not alırım",
          en: "Go through the data again and take notes",
        },
        points: { craft: 3 },
      },
      {
        text: {
          tr: "Sessiz bir yere kaçar, şarj olurum",
          en: "Escape somewhere quiet and recharge",
        },
        points: { cool: 2, fresh: 1 },
      },
    ],
  },
  {
    q: {
      tr: "Yağmur başladı, pist kayganlaşıyor.",
      en: "It starts raining and the track gets slippery.",
    },
    answers: [
      {
        text: {
          tr: "Harika! Fark yaratma zamanı",
          en: "Brilliant! Time to make a difference",
        },
        points: { attack: 2, grit: 1 },
      },
      {
        text: {
          tr: "Lastik değişimini herkesten önce isterim",
          en: "Call for the tyre change before anyone else",
        },
        points: { craft: 2, cool: 1 },
      },
      {
        text: {
          tr: "Sakin kalır, aracı pistte tutarım",
          en: "Stay calm and keep it on the island",
        },
        points: { cool: 2, grit: 1 },
      },
      {
        text: {
          tr: "Daha önce hiç yağmurda yarışmadım ama öğrenirim",
          en: "Never raced in the wet, but I'll learn fast",
        },
        points: { fresh: 3 },
      },
    ],
  },
  {
    q: {
      tr: "Kaskının tasarımı nasıl?",
      en: "What's your helmet design like?",
    },
    answers: [
      {
        text: {
          tr: "Her yarışa özel, rengârenk",
          en: "A new colourful one for every race",
        },
        points: { flair: 3 },
      },
      {
        text: {
          tr: "Yıllardır aynı, imza gibi",
          en: "The same for years, like a signature",
        },
        points: { grit: 2, craft: 1 },
      },
      {
        text: {
          tr: "Sade ve şık, dikkat dağıtmasın",
          en: "Simple and clean, no distractions",
        },
        points: { cool: 2, craft: 1 },
      },
      {
        text: {
          tr: "Karting günlerimden kalma bir detay var",
          en: "It still has a detail from my karting days",
        },
        points: { fresh: 2, attack: 1 },
      },
    ],
  },
  {
    q: {
      tr: "Son tur, öndeki araçla aranda 0,4 saniye var.",
      en: "Last lap, 0.4 seconds behind the car ahead.",
    },
    answers: [
      {
        text: {
          tr: "Her şeyi ortaya koyar, son virajda denerim",
          en: "Go all in and try it at the final corner",
        },
        points: { attack: 3 },
      },
      {
        text: {
          tr: "Lastikleri bunun için saklamıştım zaten",
          en: "I saved my tyres for exactly this",
        },
        points: { craft: 2, grit: 1 },
      },
      {
        text: {
          tr: "Riske girmem, puanlar önemli",
          en: "No risks, the points matter",
        },
        points: { cool: 3 },
      },
      {
        text: {
          tr: "Pes etmem; geçemesem de son metreye kadar zorlarım",
          en: "Never give up — even if I can't pass, I push to the line",
        },
        points: { grit: 2, fresh: 1 },
      },
    ],
  },
];

/** Adds up the chosen answers (one index per question). */
export function quizTotals(choices: number[]): Record<Trait, number> {
  const t = Object.fromEntries(TRAITS.map((k) => [k, 0])) as Record<
    Trait,
    number
  >;
  choices.forEach((c, i) => {
    for (const [k, v] of Object.entries(
      QUIZ_QUESTIONS[i]?.answers[c]?.points ?? {},
    ))
      t[k as Trait] += v;
  });
  return t;
}

/** The driver whose profile best matches the totals (dot product, normalised by profile size). */
export function quizResult(choices: number[]): QuizDriver {
  const t = quizTotals(choices);
  let best = QUIZ_DRIVERS[0];
  let bestScore = -Infinity;
  for (const d of QUIZ_DRIVERS) {
    const entries = Object.entries(d.profile) as [Trait, number][];
    const norm = Math.sqrt(entries.reduce((s, [, v]) => s + v * v, 0));
    const score = entries.reduce((s, [k, v]) => s + t[k] * v, 0) / norm;
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}
