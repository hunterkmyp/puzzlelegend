// 멜리스 대륙 데이터 (병종 · 지역 · 영웅 · 적 · 웨이브 · 유물 · 전술 퍼즐)
window.PLData = {
  UNIT_TYPES: ["infantry", "knight", "archer", "berserk", "mage", "healer"],

  UNITS: {
    infantry: {
      name: "보병", short: "보병", cls: "t-infantry",
      atk: 13, kind: "melee", tag: "phys",
      skill4: "검기 파동", ult5: "왕국 총돌격",
      role: "균형 연타"
    },
    knight: {
      name: "기사", short: "기사", cls: "t-knight",
      atk: 12, kind: "melee", tag: "knock",
      skill4: "방패 돌진", ult5: "성광 방벽파",
      role: "중장갑 관통 · 넉백"
    },
    archer: {
      name: "궁수", short: "궁수", cls: "t-archer",
      atk: 13, kind: "ranged", tag: "pierce",
      skill4: "연발 화살비", ult5: "천공의 폭우",
      role: "후열/원거리 저격"
    },
    berserk: {
      name: "광전사", short: "광전", cls: "t-berserk",
      atk: 16, kind: "melee", tag: "fire",
      skill4: "회전 분쇄", ult5: "용암 대분화",
      role: "고화력 · 기름 폭발"
    },
    mage: {
      name: "마도사", short: "마도", cls: "t-mage",
      atk: 14, kind: "magic", tag: "bolt",
      skill4: "마력 폭풍", ult5: "뇌전 심판",
      role: "방어 무시 · 젖음 감전"
    },
    healer: {
      name: "치유사", short: "치유", cls: "t-healer",
      atk: 9, kind: "heal", tag: "light",
      skill4: "새벽의 은총", ult5: "대성당의 기적",
      role: "성벽 회복 · 빙결 정화"
    }
  },

  // 멜리스 대륙 5개 액트 (지역 + 실제 보스 스프라이트 키)
  ACTS: [
    { id: 1, name: "1장 · 보라 꽃 들판", short: "보라 꽃 들판", boss: "고대 나무 정령", bossBody: "boss_oldtree", hpMult: 1.0 },
    { id: 2, name: "2장 · 가을 숲 경계", short: "가을 숲 경계", boss: "거미 여왕", bossBody: "boss_spiderqueen", hpMult: 1.35 },
    { id: 3, name: "3장 · 붉은 바위 협곡", short: "붉은 바위 협곡", boss: "용암 골렘", bossBody: "boss_lavagolem", hpMult: 1.72 },
    { id: 4, name: "4장 · 거울 호수", short: "거울 호수", boss: "크라켄 군주", bossBody: "boss_krakenlord", hpMult: 2.15 },
    { id: 5, name: "5장 · 잿빛 왕성", short: "잿빛 왕성", boss: "말라카르의 그림자", bossBody: "villain_malakar", hpMult: 2.65 }
  ],

  // 지역마다 다른 적의 모습과 이름 (능력치는 ENEMIES 를 그대로 씀, 그림은 멜리스 대륙의 몬스터)
  SKINS: [
    { goblin: ["foe_goblin", "광산 고블린"], wolf: ["foe_wolf", "들판 늑대"], skel: ["foe_bandit", "떠돌이 도적"], cultist: ["foe_cultist", "심연 광신도"], knight: ["foe_knight", "타락한 기사"], shark: ["foe_frog", "늪 두꺼비"], golem: ["foe_brute", "광폭한 전사"] },
    { goblin: ["foe_spider", "숲 거미"], wolf: ["foe_boar", "뿔 멧돼지"], skel: ["foe_treeling", "썩은 그루터기"], cultist: ["foe_witch", "늪 마녀"], knight: ["foe_beetle", "태엽 딱정벌레"], shark: ["foe_bogman", "이끼 괴인"], golem: ["foe_treant", "고목 거인"] },
    { goblin: ["foe_scorpion", "협곡 전갈"], wolf: ["foe_hyena", "붉은 하이에나"], skel: ["foe_lizardman", "비늘 투사"], cultist: ["foe_shaman", "뼈 주술사"], knight: ["foe_stonesp", "바위 정령"], shark: ["foe_croc", "협곡 악어"], golem: ["foe_golem", "화염 거인"] },
    { goblin: ["foe_drowned", "익사한 선원"], wolf: ["foe_croc", "호수 악어"], skel: ["foe_pirate", "호수 해적"], cultist: ["foe_mermaid", "홀린 인어"], knight: ["foe_crab", "갑옷 집게"], shark: ["foe_shark", "상어 전사"], golem: ["foe_turtle", "산호 거북"] },
    { goblin: ["foe_ghoul", "묘역 구울"], wolf: ["foe_hound", "검은 사냥개"], skel: ["foe_skel", "해골 병사"], cultist: ["foe_cultist", "심연 광신도"], knight: ["foe_skknight", "해골 기사"], shark: ["foe_wraith", "안개 망령"], golem: ["foe_gargoyle", "성벽 가고일"] }
  ],

  // 멜리스 대륙 영웅 10명 (모두 고유 스킬 & 초상화 연동)
  HEROES: [
    { id: "leon",     name: "레온하르트", faction: "빛의 맹약", skillName: "성광 돌격", desc: "모든 열에 기사가 돌격해 적을 크게 밀어냅니다", skill: "charge" },
    { id: "serafina", name: "세라피나",   faction: "빛의 맹약", skillName: "새벽의 축복", desc: "성벽을 35 회복하고 얼어붙은 칸을 모두 녹입니다", skill: "heal" },
    { id: "voltz",    name: "볼트",       faction: "폭풍 군도", skillName: "백만 볼트", desc: "모든 적에게 번개를 내립니다. 젖은 적은 피해 2배", skill: "bolt" },
    { id: "silvania", name: "실바니아",   faction: "세계수 숲", skillName: "세계수의 화살비", desc: "모든 적에게 화살을 두 번 퍼붓습니다", skill: "arrows" },
    { id: "nerissa",  name: "네리사",     faction: "거울 호수", skillName: "거울 해일", desc: "모든 적을 멀리 밀어내고 젖게 만듭니다", skill: "wave" },
    { id: "morg",     name: "모르그",     faction: "잿불 연맹", skillName: "흑요석 단조", desc: "모든 적을 태우고 화상을 남깁니다", skill: "fire" },
    { id: "krag",     name: "크라그",     faction: "잿불 연맹", skillName: "모래판의 함성", desc: "가장 앞선 적 셋을 강하게 내려칩니다", skill: "cleave" },
    { id: "karon",    name: "카론",       faction: "잿빛 망령", skillName: "푸른 등불의 검", desc: "모든 적을 베고 입힌 피해 일부를 회복합니다", skill: "drain" },
    { id: "king",     name: "발렌티누스", faction: "빛의 맹약", skillName: "왕실 칙령", desc: "모든 적을 공격하고 기력 30을 돌려받습니다", skill: "decree" },
    { id: "sky",      name: "선장 스카이", faction: "하늘 함대", skillName: "전속 포격", desc: "모든 적을 포격하고 기름을 뿌립니다", skill: "bomb" }
  ],

  // 일반 적 프리셋 (armor: 중장갑 물리감소, ranged: 원거리 사격)
  ENEMIES: {
    goblin:  { name: "고블린",  hp: 38, dmg: 8,  speed: 1.0 },
    wolf:    { name: "심연 늑대",    hp: 32, dmg: 9,  speed: 1.25 },
    skel:    { name: "해골 병사",    hp: 46, dmg: 10, speed: 0.9 },
    cultist: { name: "광신도", hp: 40, dmg: 11, speed: 0.92, ranged: true },
    knight:  { name: "중장갑병",  hp: 68, dmg: 14, speed: 0.72, armor: true },
    shark:   { name: "상어 인간",   hp: 56, dmg: 13, speed: 1.08 },
    golem:   { name: "화염 거인",   hp: 84, dmg: 16, speed: 0.64, armor: true }
  },

  // 검증된 배치 조각을 이어 붙이는 웨이브 모듈 (y는 전장 상단으로부터의 % 위치: 4~24%)
  WAVE_MODULES: [
    {
      name: "돌진 3열",
      spawns: [
        { col: 1, type: "wolf", y: 8 },
        { col: 3, type: "goblin", y: 4 },
        { col: 4, type: "wolf", y: 8 }
      ]
    },
    {
      name: "방벽 + 후열",
      spawns: [
        { col: 1, type: "knight", y: 18 },
        { col: 2, type: "knight", y: 18 },
        { col: 4, type: "cultist", y: 4 },
        { col: 5, type: "cultist", y: 4 }
      ]
    },
    {
      name: "양익 포위",
      spawns: [
        { col: 0, type: "goblin", y: 22 },
        { col: 1, type: "wolf", y: 5 },
        { col: 4, type: "wolf", y: 5 },
        { col: 5, type: "goblin", y: 22 }
      ]
    },
    {
      name: "젖음 전선",
      spawns: [
        { col: 1, type: "shark", y: 12, status: "wet" },
        { col: 2, type: "skel", y: 6, status: "wet" },
        { col: 4, type: "shark", y: 12, status: "wet" }
      ]
    },
    {
      name: "기름통 매복",
      spawns: [
        { col: 2, type: "golem", y: 14, status: "oil" },
        { col: 3, type: "goblin", y: 6, status: "oil" },
        { col: 4, type: "cultist", y: 4 }
      ]
    },
    {
      name: "중앙 중장갑 돌파",
      spawns: [
        { col: 1, type: "skel", y: 5 },
        { col: 2, type: "knight", y: 22 },
        { col: 3, type: "knight", y: 22 },
        { col: 4, type: "skel", y: 5 }
      ]
    },
    {
      name: "사제단의 저격진",
      spawns: [
        { col: 0, type: "cultist", y: 6 },
        { col: 2, type: "goblin", y: 16 },
        { col: 3, type: "goblin", y: 16 },
        { col: 5, type: "cultist", y: 6 }
      ]
    },
    {
      name: "심연 혼성 선봉",
      spawns: [
        { col: 1, type: "wolf", y: 12 },
        { col: 2, type: "golem", y: 16, status: "oil" },
        { col: 4, type: "shark", y: 10, status: "wet" }
      ]
    }
  ],

  // 원정 보상 유물
  RELICS: [
    { id: "atk15",    icon: "blade", name: "루미안 강철날", desc: "모든 병종 공격 +15%", apply: (s) => { s.atkBonus += 0.15; } },
    { id: "hp25",     icon: "dew", name: "세계수의 이슬", desc: "성벽 최대 체력 +25, 바로 채움", apply: (s) => { s.maxHp += 25; s.hp = Math.min(s.maxHp, s.hp + 25); } },
    { id: "energy",   icon: "amp", name: "황동 증폭기",   desc: "영웅 기력이 35% 빨리 참", apply: (s) => { s.energyMult += 0.35; } },
    { id: "healPlus", icon: "bible", name: "새벽의 성서",   desc: "치유사 회복 +50%", apply: (s) => { s.healMult += 0.5; } },
    { id: "combo",    icon: "drum", name: "투기장의 북",   desc: "연쇄할 때 추가 피해 +15%", apply: (s) => { s.comboMult += 0.15; } },
    { id: "gold",     icon: "permit", name: "니브의 교역증", desc: "원정 골드 +45", apply: (s) => { s.gold += 45; } },
    { id: "knock",    icon: "kshield", name: "근위기사 방패", desc: "기사가 40% 더 멀리 밀어냄", apply: (s) => { s.knockMult += 0.4; } },
    { id: "crit",     icon: "obsidian", name: "흑요석 단조",   desc: "넷·다섯을 맞출 때 피해 +30%", apply: (s) => { s.bigMatchMult += 0.3; } }
  ],

  // 전술 퍼즐 — 고정된 판을 정해진 이동 횟수 안에 풉니다 (name 은 저장 기록의 열쇠라 바꾸지 마세요)
  // 약어: I=infantry, K=knight, A=archer, B=berserk, M=mage, H=healer
  PUZZLES: [
    {
      name: "잔국 1 · 5매치 필살 돌파",
      hint: "둘째 줄 빈틈 바로 아래의 광전사를 위로 올려 다섯을 맞추세요",
      moves: 2,
      reward: 30,
      enemies: [
        { col: 1, type: "goblin", y: 42, hp: 36 },
        { col: 2, type: "knight", y: 46, hp: 42 },
        { col: 4, type: "goblin", y: 42, hp: 36 }
      ],
      board: [
        ["I", "K", "A", "M", "H", "I"],
        ["B", "B", "A", "B", "B", "K"],
        ["K", "M", "B", "H", "A", "M"],
        ["A", "H", "I", "K", "M", "H"],
        ["M", "I", "K", "A", "H", "I"],
        ["H", "A", "M", "I", "K", "A"]
      ]
    },
    {
      name: "잔국 2 · 젖음과 뇌전 심판",
      hint: "마도사를 넷 이상 맞추면 젖은 적이 감전되어 피해가 2배가 됩니다",
      moves: 3,
      reward: 40,
      enemies: [
        { col: 1, type: "shark", y: 38, hp: 52, status: "wet" },
        { col: 2, type: "skel",  y: 34, hp: 46, status: "wet" },
        { col: 4, type: "shark", y: 38, hp: 52, status: "wet" }
      ],
      board: [
        ["A", "M", "I", "K", "M", "H"],
        ["M", "M", "K", "M", "M", "A"],
        ["I", "A", "M", "H", "K", "I"],
        ["K", "H", "A", "M", "I", "K"],
        ["H", "I", "K", "A", "H", "B"],
        ["B", "K", "H", "I", "A", "M"]
      ]
    },
    {
      name: "잔국 3 · 기름통 대폭발",
      hint: "광전사로 기름 묻은 적을 치면 폭발합니다",
      moves: 3,
      reward: 50,
      enemies: [
        { col: 1, type: "knight", y: 36, hp: 62, status: "oil" },
        { col: 2, type: "golem",  y: 28, hp: 74, status: "oil" },
        { col: 3, type: "knight", y: 36, hp: 62, status: "oil" }
      ],
      board: [
        ["K", "B", "I", "B", "A", "H"],
        ["B", "B", "H", "B", "B", "K"],
        ["A", "I", "B", "K", "M", "A"],
        ["H", "K", "B", "A", "I", "H"],
        ["I", "M", "A", "B", "K", "M"],
        ["M", "A", "K", "H", "I", "A"]
      ]
    },
    {
      name: "잔국 4 · 후열 사제단 저격",
      hint: "궁수를 넷 이상 맞추면 뒤에 숨은 적까지 화살비가 닿습니다",
      moves: 3,
      reward: 45,
      enemies: [
        { col: 0, type: "cultist", y: 18, hp: 40 },
        { col: 2, type: "goblin",  y: 50, hp: 42 },
        { col: 5, type: "cultist", y: 18, hp: 40 }
      ],
      board: [
        ["A", "I", "A", "K", "H", "A"],
        ["A", "A", "I", "A", "A", "M"],
        ["K", "H", "A", "M", "I", "A"],
        ["I", "M", "A", "H", "K", "B"],
        ["H", "K", "B", "I", "M", "H"],
        ["M", "B", "K", "A", "H", "I"]
      ]
    },
    {
      name: "잔국 5 · 성광의 방패선",
      hint: "기사는 중장갑을 뚫습니다. 다섯을 맞춰 방벽을 밀어내세요",
      moves: 4,
      reward: 55,
      enemies: [
        { col: 1, type: "knight", y: 42, hp: 64 },
        { col: 2, type: "knight", y: 42, hp: 64 },
        { col: 4, type: "wolf",   y: 48, hp: 38 }
      ],
      board: [
        ["I", "K", "A", "H", "K", "M"],
        ["K", "K", "B", "K", "K", "I"],
        ["A", "M", "K", "I", "A", "H"],
        ["H", "I", "K", "A", "M", "B"],
        ["M", "K", "A", "B", "H", "A"],
        ["B", "A", "H", "M", "I", "K"]
      ]
    },
    {
      name: "잔국 6 · 결전의 복합 원소",
      hint: "젖은 적에게는 마도사, 기름 묻은 적에게는 광전사를 쓰세요",
      moves: 5,
      reward: 70,
      enemies: [
        { col: 1, type: "shark",  y: 36, hp: 64, status: "wet" },
        { col: 2, type: "golem",  y: 28, hp: 82, status: "oil" },
        { col: 3, type: "golem",  y: 28, hp: 82, status: "wet" },
        { col: 4, type: "knight", y: 36, hp: 64, status: "oil" }
      ],
      board: [
        ["M", "M", "I", "M", "M", "H"],
        ["I", "A", "M", "K", "A", "I"],
        ["B", "B", "K", "B", "B", "A"],
        ["H", "K", "B", "A", "H", "K"],
        ["A", "M", "B", "M", "I", "M"],
        ["K", "I", "A", "H", "K", "B"]
      ]
    }
  ]
};
