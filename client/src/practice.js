import { profiles } from "./intelligence.js";
const technical = [
  [
    "Explain how you would make an interactive form work with a keyboard and a screen reader.",
    "A dashboard takes six seconds to render. What would you measure first?",
  ],
  [
    "How would you design a retry-safe order creation API?",
    "Two requests update one record. How would you prevent lost changes?",
  ],
  [
    "When would you use a median instead of a mean?",
    "Explain how you would find duplicate orders with SQL.",
  ],
  [
    "How do you detect train-test leakage?",
    "Why can high accuracy be misleading for a rare class?",
  ],
  [
    "How would you test a prototype with five users?",
    "Explain a design trade-off between consistency and discoverability.",
  ],
  [
    "Describe a deployment with a safe rollback plan.",
    "What would you investigate if a service suddenly lost connectivity?",
  ],
  [
    "How would you handle offline edits and later synchronization?",
    "How would you diagnose a slow app start on an older device?",
  ],
  [
    "How would you prioritize requests from competing stakeholders?",
    "Which metric would you use to validate adoption of a new feature?",
  ],
  [
    "How would you separate a seasonal trend from a campaign effect?",
    "What would you test on a landing page with low conversion?",
  ],
  [
    "Describe how you would identify a bottleneck in a fulfillment workflow.",
    "How would you reconcile two conflicting budget reports?",
  ],
];
export const bank = Object.fromEntries(
  Object.keys(profiles).map((role, i) => [
    role,
    [
      ...(technical[i] || []),
      ...profiles[role].flatMap((skill) => [
        "Walk through a project using " +
          skill +
          ". How did you verify the result?",
        "What could go wrong when using " +
          skill +
          " and how would you diagnose it?",
      ]),
    ],
  ]),
);
export const behavior = [
  "Tell me about a time you had to disagree with a teammate.",
  "Describe a deadline you missed and what you changed afterward.",
  "Tell me about a difficult decision with incomplete information.",
  "How did you help someone else improve?",
];
export function evaluate(answer, question = "", technical = false) {
  const parts = [
    [
      "Situation",
      /\b(when|during|while|at|project|team|faced|problem|situation)\b/i,
      "Set the context or constraint.",
    ],
    [
      "Task",
      /\b(goal|needed|asked|deadline|task|responsible|had to|assigned|wanted|challenge)\b/i,
      "Define the goal you owned.",
    ],
    [
      "Action",
      /\bI (?:\w+ed|built|led|made|wrote|ran|chose|took|set|found|did|would|used)\b/i,
      "Explain the specific action you took.",
    ],
    [
      "Result",
      /\b(result|outcome|improved|reduced|saved|increased|delivered|learned|grew|faster|achieved)\b|\d+%/i,
      "Show what changed and how you measured it.",
    ],
  ].map(([label, re, tip]) => ({ label, tip, found: re.test(answer) }));

  const words = answer.toLowerCase().match(/[\p{L}\d]+/gu) || [];
  const enough =
    words.length >= 14 &&
    new Set(words).size >= 11 &&
    new Set(words).size / words.length > 0.38;
  const relevant = question
    .toLowerCase()
    .split(/\W+/)
    .filter(
      (w) =>
        w.length >= 5 ||
        ["sql", "git", "css", "html", "aws", "java"].includes(w),
    )
    .some((w) => words.some((v) => v.startsWith(w.slice(0, 5))));
  const rubric = technical
    ? [
        ["Topic", relevant, "Name the technique or topic asked about."],
        [
          "Approach",
          /\b(use|using|first|start|implement|choose|measure|check|compare|test)\b/i.test(
            answer,
          ),
          "Explain your approach.",
        ],
        [
          "Reason",
          /\b(because|since|avoid|instead|trade|prevent|so that)\b/i.test(
            answer,
          ),
          "Explain a constraint or trade-off.",
        ],
        [
          "Validation",
          /\b(test|verified|validate|measure|check|monitor|compare|benchmark)\b/i.test(
            answer,
          ),
          "Explain how to verify it.",
        ],
      ].map(([label, found, tip]) => ({ label, found, tip }))
    : parts;
  if (!enough)
    return {
      parts: [
        {
          label: "More detail needed",
          tip: "Write a connected example with at least 14 words. Avoid repeated phrases.",
          found: false,
        },
      ],
      score: 0,
    };
  if (!technical && question && !relevant)
    rubric.push({
      label: "Topic",
      found: false,
      tip: "Connect the example directly to the question.",
    });
  return {
    parts: rubric,
    score: Math.round(
      (100 * rubric.filter((p) => p.found).length) / rubric.length,
    ),
  };
}
export const quizzes = [
  [
    "Coding",
    "What does new Set([2, 2, 3]).size return?",
    ["1", "2", "3"],
    1,
    "Sets retain only unique values.",
  ],
  [
    "Aptitude",
    "An 80-minute task now takes 60 minutes. What is the decrease?",
    ["20%", "25%", "33%"],
    1,
    "Divide 20 saved minutes by the original 80.",
  ],
  [
    "Coding",
    "Which traversal uses a queue to explore nodes level by level?",
    ["Depth first", "Binary search", "Breadth first"],
    2,
    "A first-in, first-out queue processes one layer at a time.",
  ],
  [
    "Aptitude",
    "A score rises from 40 to 50, then falls by 10%. What is the final score?",
    ["45", "44", "40"],
    0,
    "50 multiplied by 0.9 equals 45.",
  ],
  [
    "Coding",
    "What is the time complexity of binary search in a sorted array?",
    ["O(n)", "O(log n)", "O(1)"],
    1,
    "Each step halves the search interval.",
  ],
  [
    "Aptitude",
    "Three people finish a task in 12 hours. How long for six at equal rates?",
    ["6 hours", "9 hours", "24 hours"],
    0,
    "Divide 36 person-hours by six people.",
  ],
  [
    "Aptitude",
    "A train travels 150 km in 2.5 hours. Average speed?",
    ["50 km/h", "60 km/h", "75 km/h"],
    1,
    "Divide distance by elapsed time.",
  ],
  [
    "Coding",
    "Which structure supports a last-in, first-out undo history?",
    ["Stack", "Queue", "Set"],
    0,
    "Pop the most recent action first.",
  ],
  [
    "Aptitude",
    "Two fair coins are tossed. Probability of exactly one head?",
    ["1/4", "1/2", "3/4"],
    1,
    "HT and TH are two of four equally likely outcomes.",
  ],
  [
    "Aptitude",
    "Split 120 in the ratio 2 to 3. Find the larger share.",
    ["48", "60", "72"],
    2,
    "Multiply 120 by 3/5.",
  ],
];
export function resource(skill) {
  if (
    /react|html|css|javascript|accessibility|typescript|vue|front-end|node|express|ui|testing|tailwind/.test(
      skill,
    )
  )
    return [
      "MDN Learn",
      "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    ];
  if (
    /python|pandas|machine learning|tensorflow|statistics|analysis|analytics|nlp/.test(
      skill,
    )
  )
    return ["Kaggle Learn", "https://www.kaggle.com/learn"];
  if (/sql|database/.test(skill)) return ["SQLBolt", "https://sqlbolt.com/"];
  if (/git/.test(skill)) return ["GitHub Skills", "https://skills.github.com/"];
  if (/ios|swift/.test(skill))
    return ["Swift tutorials", "https://developer.apple.com/tutorials/swiftui"];
  if (/android|kotlin/.test(skill))
    return ["Android courses", "https://developer.android.com/courses"];
  if (/seo|marketing|sales|crm/.test(skill))
    return ["HubSpot Academy", "https://academy.hubspot.com/"];
  if (/design|prototyp|research|ux|figma/.test(skill))
    return ["Figma Learn", "https://help.figma.com/"];
  return [
    "Microsoft Learn",
    "https://learn.microsoft.com/en-us/training/browse/?terms=" +
      encodeURIComponent(skill),
  ];
}
