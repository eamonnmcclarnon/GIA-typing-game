// ============================================================================
// GIA Micro Lab — Super Typer Adventure 3D: Worlds, Maps & Characters
// ============================================================================

const MISSIONS = [
  {
    id: 0,
    title: "Space Adventure",
    icon: "🚀",
    subtitle: "Explore the moon base & unlock the Launchpad Portal!",
    color: "indigo",
    sentences: [
      "The big red rocket flies up to the moon.",
      "Look at all the bright stars in the sky!",
      "An astronaut waves hello from space.",
      "We can zoom past Mars and Saturn!",
      "Twinkle twinkle little star shines so bright.",
      "A shiny silver comet zooms across the dark night."
    ],
    theme: {
      sky: 0x0f172a, fog: 0x1e1b4b,
      floorA: 0x312e81, floorB: 0x3730a3, path: 0x6366f1,
      wall: 0x475569, wallTop: 0x94a3b8, water: 0x09071a,
      propType: "crystal", propColor: 0x818cf8,
      portalIcon: "🌀",
      gates: [
        { icon: "🪨", name: "Crater Barrier" },
        { icon: "⚡", name: "Energy Shield" },
        { icon: "👽", name: "Friendly Alien" },
        { icon: "🔴", name: "Laser Gate" },
        { icon: "☄️", name: "Asteroid Block" },
        { icon: "🛸", name: "Launchpad Lock" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#G..,,,,#..,,,,#",
      "#...,,,,0...,,,,1..,,,,#",
      "#...,,,,0...,,,,1..,,,,#",
      "#####~~~#####~~~####2###",
      "#...#~~~#...#~~~#..,,,,#",
      "#...#~~~#...#~~~#G.,,,,#",
      "#...#~~~#...#~~~#..,,,,#",
      "#####~~~#####~~~####3###",
      "#...,,,,5...,,,,4..,,,,#",
      "#...,,,,5...,,,,4..,,,,#",
      "#P..,,,,#...,,,,#..,,,,#",
      "#..G,,,,#...,,,,#..,,,,#",
      "########################"
    ]
  },
  {
    id: 1,
    title: "Jungle Safari",
    icon: "🦁",
    subtitle: "Trek past rivers & ruins to reach the Jungle Temple!",
    color: "emerald",
    sentences: [
      "A yellow lion naps under a tall green tree.",
      "Can you see the cheeky monkey swing?",
      "Two gray elephants splash in the cool river.",
      "Colorful parrots sing a happy song!",
      "A sleepy sloth hangs upside down on a branch.",
      "The friendly baby tiger drinks cool river water."
    ],
    theme: {
      sky: 0x7dd3fc, fog: 0xbae6fd,
      floorA: 0x4ade80, floorB: 0x22c55e, path: 0xfde68a,
      wall: 0x166534, wallTop: 0x15803d, water: 0x0284c7,
      propType: "tree", propColor: 0x15803d,
      portalIcon: "🏺",
      gates: [
        { icon: "🌿", name: "Vine Bridge" },
        { icon: "🦁", name: "Napping Lion" },
        { icon: "🐒", name: "Cheeky Monkey" },
        { icon: "🐘", name: "River Crossing" },
        { icon: "🗿", name: "Temple Door" },
        { icon: "🐯", name: "Jungle Guardian" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#...,,,,#..,,,,#",
      "#...,,,,#G..,,,,4..,,,,#",
      "#...,,,,####55##4..,,,,#",
      "#~~~00~~~.......#..,,,,#",
      "#...,,,,#P..#...#..,,,,#",
      "#G..,,,,#...#...###33###",
      "#...,,,,#...#...#..,,,,#",
      "#...,,,,#~~~#####..,,,,#",
      "#...,,,,1...,,,,2..,,,,#",
      "#...,,,,1...,,,,2..,,,,#",
      "#...,,,,#G..,,,,#..,,,,#",
      "#...,,,,#...,,,,#..,,,,#",
      "########################"
    ]
  },
  {
    id: 2,
    title: "Ocean Explorer",
    icon: "🐳",
    subtitle: "Swim across coral islands to unlock the Pearl Shrine!",
    color: "sky",
    sentences: [
      "A blue whale swims in the deep ocean.",
      "Little orange clownfish hide in the coral.",
      "Have you ever seen a friendly sea turtle?",
      "Eight wiggly arms help the octopus dance!",
      "A playful dolphin jumps over the ocean waves.",
      "Look for pretty pink seashells in the soft sand."
    ],
    theme: {
      sky: 0x38bdf8, fog: 0x7dd3fc,
      floorA: 0xfef3c7, floorB: 0xfde68a, path: 0xfed7aa,
      wall: 0x0f766e, wallTop: 0x2dd4bf, water: 0x0369a1,
      propType: "coral", propColor: 0xf472b6,
      portalIcon: "🐚",
      gates: [
        { icon: "🪵", name: "Driftwood Bridge" },
        { icon: "🐠", name: "Clownfish Reef" },
        { icon: "🐢", name: "Sea Turtle Cove" },
        { icon: "🐙", name: "Octopus Guard" },
        { icon: "🐬", name: "Dolphin Arch" },
        { icon: "⚓", name: "Sunken Anchor" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#G..,,,,#..,,,,#",
      "#...,,,,#P..,,,,5..,,,,#",
      "#~~~00~~~...,,,,5..,,,,#",
      "#...,,,,#########..,,,,#",
      "#...,,,,#.......###44###",
      "#...,,,,#.......#..,,,,#",
      "#..,,,,,#~~~#####..,,,,#",
      "#G..,,,,1..,#...3..,,,,#",
      "#...,,,,1..,#...3..,,,,#",
      "#...,,,,#..,#...#..,,,,#",
      "#...,,,,#G..2,,,#..,,,,#",
      "#...,,,,#...2,,,#..,,,,#",
      "########################"
    ]
  },
  {
    id: 3,
    title: "Dino World",
    icon: "🦕",
    subtitle: "Cross dino valleys and lava rivers to the Dino Nest!",
    color: "amber",
    sentences: [
      "The tall green dino eats fresh leaves.",
      "Baby dinosaurs hatch from big spotted eggs.",
      "Stomp your feet like a mighty T-Rex!",
      "Where did the flying pterodactyl go?",
      "The speedy raptor runs across the sunny hill.",
      "A giant dinosaur makes the whole ground rumble!"
    ],
    theme: {
      sky: 0xfdba74, fog: 0xfed7aa,
      floorA: 0xbef264, floorB: 0xa3e635, path: 0xd97706,
      wall: 0x78350f, wallTop: 0xb45309, water: 0xea580c,
      propType: "volcano", propColor: 0x57534e,
      portalIcon: "🥚",
      gates: [
        { icon: "🦕", name: "Hungry Dino" },
        { icon: "🥚", name: "Egg Nest Gate" },
        { icon: "🦖", name: "T-Rex Bridge" },
        { icon: "🦴", name: "Fossil Arch" },
        { icon: "🪨", name: "Boulder Path" },
        { icon: "🐾", name: "Dino Shrine" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,0...,,,,1..,,,,#",
      "#...,,,,0...,,,,1..,,,,#",
      "#####~~~#####~~~####2###",
      "#...#~~~#...#~~~#..,,,,#",
      "#...#~~~#...#~~~#G.,,,,#",
      "#...#~~~#...#~~~#..,,,,#",
      "#~~~#####~~~#####~~~3###",
      "#G..#...,,,,4..,,,,....#",
      "#P..5...,,,,4..,,,,....#",
      "#...5...,,,,#..,,,,....#",
      "#...#G..,,,,#..,,,,....#",
      "#...#...,,,,#..,,,,....#",
      "########################"
    ]
  },
  {
    id: 4,
    title: "Sweet Bakery",
    icon: "🧁",
    subtitle: "Navigate the Candy Kitchen to reach Chef Bear's Cake!",
    color: "pink",
    sentences: [
      "Chef Bear bakes warm chocolate chip cookies.",
      "Put pink frosting and sprinkles on the cake!",
      "Do you like sweet strawberry pie?",
      "Fresh bread smells so good in the morning!",
      "Roll the soft dough to make yummy donuts.",
      "Pour sweet honey over warm golden pancakes!"
    ],
    theme: {
      sky: 0xfbcfe8, fog: 0xfce7f3,
      floorA: 0xfdf2f8, floorB: 0xfce7f3, path: 0xf9a8d4,
      wall: 0x9d174d, wallTop: 0xf472b6, water: 0xf43f5e,
      propType: "candy", propColor: 0xf472b6,
      portalIcon: "🎂",
      gates: [
        { icon: "🍪", name: "Cookie Wall" },
        { icon: "🧁", name: "Frosting Gate" },
        { icon: "🥧", name: "Pie Counter" },
        { icon: "🥖", name: "Bread Oven" },
        { icon: "🍩", name: "Donut Bridge" },
        { icon: "🍯", name: "Honey Door" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#G..,,,,3..,,,,#",
      "#...,,,,#...,,,,3..,,,,#",
      "###00####...,,,,#####4##",
      "#...,,,,#...,,,,#..,,,,#",
      "#G..,,,,#...,,,,#..,,,,#",
      "#...,,,,#...,,,,#..,,,,#",
      "#...,,,,####2####..,,,,#",
      "#...,,,,1...,,,,####55##",
      "#...,,,,1...,,,,#..,,,,#",
      "#...,,,,#...,,,,#..,,,,#",
      "#...,,,,#...,,,,#..G,,,#",
      "#...,,,,#...,,,,#..P,,,#",
      "########################"
    ]
  },
  {
    id: 5,
    title: "School Life",
    icon: "🚌",
    subtitle: "Explore the classrooms and hallways to reach Recess!",
    color: "yellow",
    sentences: [
      "The children ride on the shuttle bus.",
      "Oh no, I forgot my homework!",
      "Is it time for lunch yet?",
      "School is fun and I learn so much!",
      "Raise your hand to ask a great question.",
      "We read exciting storybooks together in class."
    ],
    theme: {
      sky: 0xbae6fd, fog: 0xe0f2fe,
      floorA: 0xfef9c3, floorB: 0xfef08a, path: 0xcbd5e1,
      wall: 0x1e3a8a, wallTop: 0x3b82f6, water: 0x64748b,
      propType: "pillar", propColor: 0x60a5fa,
      portalIcon: "🏫",
      gates: [
        { icon: "🚌", name: "School Bus Stop" },
        { icon: "🎒", name: "Locker Row" },
        { icon: "🍎", name: "Cafeteria Door" },
        { icon: "✏️", name: "Math Hall" },
        { icon: "🙋", name: "Classroom Gate" },
        { icon: "📚", name: "Library Arch" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#G..,,,,#..,,,,#",
      "#...,,,,0...,,,,#..,,,,#",
      "#####~~~#####1###..,,,,#",
      "#...,,,,....,,,,2..,,,,#",
      "#...,,,,....,,,,2..,,,,#",
      "#~~~#############..,,,,#",
      "#G..,,,,#...,,,,#..,,,,#",
      "#...,,,,#...,,,,3..,,,,#",
      "#...,,,,#...,,,,3..,,,,#",
      "#...#####~~~#44#####~~~#",
      "#P..5,,,....,,,,#..#~~~#",
      "#...5,,,....,,G,#..#~~~#",
      "########################"
    ]
  },
  {
    id: 6,
    title: "Farm Friends",
    icon: "🚜",
    subtitle: "Cross the sunny pastures and farm creek to the Barn!",
    color: "emerald",
    sentences: [
      "The happy brown cow says moo in the barn.",
      "Little yellow chicks peck at their seeds.",
      "A fluffy white sheep grazes on the green grass.",
      "The big red tractor drives across the muddy field.",
      "The friendly horse gallops under the warm sun.",
      "Ducks splash happily in the cool farm pond."
    ],
    theme: {
      sky: 0x93c5fd, fog: 0xdbeafe,
      floorA: 0x86efac, floorB: 0x4ade80, path: 0xd6d3d1,
      wall: 0x7c2d12, wallTop: 0xb45309, water: 0x0ea5e9,
      propType: "hay", propColor: 0xfacc15,
      portalIcon: "🏡",
      gates: [
        { icon: "🐮", name: "Cow Pasture" },
        { icon: "🐥", name: "Chick Coop" },
        { icon: "🐑", name: "Sheep Fence" },
        { icon: "🚜", name: "Tractor Trail" },
        { icon: "🐴", name: "Horse Gate" },
        { icon: "🦆", name: "Duck Pond Bridge" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,0...,,,,#..,,,,#",
      "#...,,,,0...,,,,1..,,,,#",
      "#~~~#####~~~#####1##,,,#",
      "#G..#...#~~~#...#..,,,,#",
      "#...#...#~~~#...#..,,,,#",
      "#...#...#~~~#...####2###",
      "#...#####~~~#####..,,,,#",
      "#...#...,,,,G...3..,,,,#",
      "#...#...,,,,....3..,,,,#",
      "#...####4####...########",
      "#P..,,,,5...#G.....,,,,#",
      "#...,,,,5...#......,,,,#",
      "########################"
    ]
  },
  {
    id: 7,
    title: "Magic Kingdom",
    icon: "🏰",
    subtitle: "Venture across the castle moat to the Royal Throne!",
    color: "purple",
    sentences: [
      "A friendly green dragon guards the royal castle.",
      "The kind princess wears a sparkling golden crown.",
      "Wave your magic wand to cast a glitter spell!",
      "A brave knight rides a white horse over the bridge.",
      "Tiny magical fairies dance around the flower garden.",
      "The wizard reads an ancient book of spells."
    ],
    theme: {
      sky: 0xc4b5fd, fog: 0xddd6fe,
      floorA: 0xe9d5ff, floorB: 0xd8b4fe, path: 0xf5f3ff,
      wall: 0x4c1d95, wallTop: 0x7c3aed, water: 0x2563eb,
      propType: "turret", propColor: 0xa78bfa,
      portalIcon: "👑",
      gates: [
        { icon: "🐉", name: "Dragon Drawbridge" },
        { icon: "👑", name: "Princess Gate" },
        { icon: "🪄", name: "Wand Barrier" },
        { icon: "🛡️", name: "Knight Bridge" },
        { icon: "🧚", name: "Fairy Garden" },
        { icon: "🧙", name: "Wizard Door" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,#G..,,,,2..,,,,#",
      "#...,,,,#...,,,,2..,,,,#",
      "#~~~00~~~...,,,,#####3##",
      "#...,,,,#...,,,,#..,,,,#",
      "#G..,,,,1...,,,,#..,,,,#",
      "#...,,,,1...,,,,#..,,,,#",
      "#########~~~#####~~~4###",
      "#...,,,,#~~~#...#..,,,,#",
      "#...,,,,#~~~#P..5..,,,,#",
      "#...,,,,#~~~#...5..,,,,#",
      "#...,,,,#~~~#####..,,,,#",
      "#...,,,,#~~~#G.....,,,,#",
      "########################"
    ]
  },
  {
    id: 8,
    title: "Playground Fun",
    icon: "⚽",
    subtitle: "Dash around the track to reach the Central Clubhouse!",
    color: "orange",
    sentences: [
      "Kick the black and white soccer ball into the goal!",
      "We can swing super high up to the blue sky.",
      "Run as fast as you can around the playground track.",
      "Catch the big bouncy ball with both hands!",
      "Slide down the slippery slide with a big smile.",
      "Playing games with friends is so much fun!"
    ],
    theme: {
      sky: 0x7dd3fc, fog: 0xe0f2fe,
      floorA: 0xbbf7d0, floorB: 0x86efac, path: 0xfdba74,
      wall: 0xc2410c, wallTop: 0xf97316, water: 0x0284c7,
      propType: "tree", propColor: 0x16a34a,
      portalIcon: "🏆",
      gates: [
        { icon: "⚽", name: "Soccer Goal" },
        { icon: "🎠", name: "Swing Set" },
        { icon: "🏃", name: "Track Hurdle" },
        { icon: "🏀", name: "Bouncy Court" },
        { icon: "🛝", name: "Slide Gate" },
        { icon: "🎉", name: "Clubhouse Door" }
      ]
    },
    map: [
      "########################",
      "#S..,,,,0...,,,,1..,,,,#",
      "#...,,,,0...,,,,1..,,,,#",
      "#########~~~#####..,,,,#",
      "#...,,,,#...#...###22###",
      "#...,,,,#...5..P#..,,,,#",
      "#...,,,,#...5...#..G,,,#",
      "#...,,,,#...#####..,,,,#",
      "#...######..#####..,,,,#",
      "#...#G..,,,,#...3..,,,,#",
      "#...#...,,,,4...3..,,,,#",
      "#...#...,,,,4...########",
      "#...#...,,,,#......,,,G#",
      "########################"
    ]
  }
];

const CHARACTERS = [
  { id: 'fox',     name: 'Fox',     icon: '🦊', tunic: 0x16a34a, head: 0xf97316, accent: 0xffffff, style: 'fox' },
  { id: 'cat',     name: 'Cat',     icon: '🐱', tunic: 0x7c3aed, head: 0xfbbf24, accent: 0xfef3c7, style: 'cat' },
  { id: 'dog',     name: 'Pup',     icon: '🐶', tunic: 0x2563eb, head: 0xd97706, accent: 0x78350f, style: 'dog' },
  { id: 'panda',   name: 'Panda',   icon: '🐼', tunic: 0x059669, head: 0xf8fafc, accent: 0x1e293b, style: 'panda' },
  { id: 'unicorn', name: 'Unicorn', icon: '🦄', tunic: 0xdb2777, head: 0xfdf2f8, accent: 0xfde047, style: 'unicorn' },
  { id: 'dino',    name: 'Dino',    icon: '🦖', tunic: 0xd97706, head: 0x22c55e, accent: 0xfacc15, style: 'dino' },
  { id: 'robot',   name: 'Bot',     icon: '🤖', tunic: 0x0284c7, head: 0x94a3b8, accent: 0x38bdf8, style: 'robot' },
  { id: 'owl',     name: 'Owl',     icon: '🦉', tunic: 0x991b1b, head: 0x92400e, accent: 0xfef08a, style: 'owl' }
];

const ENCOURAGEMENTS = [
  { emoji: "🌟", text: "Awesome job! Keep those fingers dancing!" },
  { emoji: "🚀", text: "Super typer! Powering up your spell!" },
  { emoji: "🎉", text: "Way to go! The gate is unlocking!" },
  { emoji: "🦊", text: "Fantastic work! Keep going!" },
  { emoji: "⭐", text: "You are a typing superstar!" }
];

const KEYBOARD_ROWS = [
  [
    { key: '1', zone: 'zone-pinky', finger: 'Left Pinky' },
    { key: '2', zone: 'zone-ring', finger: 'Left Ring' },
    { key: '3', zone: 'zone-middle', finger: 'Left Middle' },
    { key: '4', zone: 'zone-indexL', finger: 'Left Index' },
    { key: '5', zone: 'zone-indexL', finger: 'Left Index' },
    { key: '6', zone: 'zone-indexR', finger: 'Right Index' },
    { key: '7', zone: 'zone-indexR', finger: 'Right Index' },
    { key: '8', zone: 'zone-middle', finger: 'Right Middle' },
    { key: '9', zone: 'zone-ring', finger: 'Right Ring' },
    { key: '0', zone: 'zone-pinky', finger: 'Right Pinky' },
    { key: '-', zone: 'zone-pinky', finger: 'Right Pinky' }
  ],
  [
    { key: 'Q', zone: 'zone-pinky', finger: 'Left Pinky' },
    { key: 'W', zone: 'zone-ring', finger: 'Left Ring' },
    { key: 'E', zone: 'zone-middle', finger: 'Left Middle' },
    { key: 'R', zone: 'zone-indexL', finger: 'Left Index' },
    { key: 'T', zone: 'zone-indexL', finger: 'Left Index' },
    { key: 'Y', zone: 'zone-indexR', finger: 'Right Index' },
    { key: 'U', zone: 'zone-indexR', finger: 'Right Index' },
    { key: 'I', zone: 'zone-middle', finger: 'Right Middle' },
    { key: 'O', zone: 'zone-ring', finger: 'Right Ring' },
    { key: 'P', zone: 'zone-pinky', finger: 'Right Pinky' }
  ],
  [
    { key: 'A', zone: 'zone-pinky', finger: 'Left Pinky' },
    { key: 'S', zone: 'zone-ring', finger: 'Left Ring' },
    { key: 'D', zone: 'zone-middle', finger: 'Left Middle' },
    { key: 'F', zone: 'zone-indexL', finger: 'Left Index (Home)' },
    { key: 'G', zone: 'zone-indexL', finger: 'Left Index' },
    { key: 'H', zone: 'zone-indexR', finger: 'Right Index' },
    { key: 'J', zone: 'zone-indexR', finger: 'Right Index (Home)' },
    { key: 'K', zone: 'zone-middle', finger: 'Right Middle' },
    { key: 'L', zone: 'zone-ring', finger: 'Right Ring' },
    { key: ';', zone: 'zone-pinky', finger: 'Right Pinky' }
  ],
  [
    { key: 'SHIFT_L', label: '⇧ Shift', zone: 'zone-pinky', finger: 'Left Pinky', wide: 'w-14 sm:w-20 text-xs' },
    { key: 'Z', zone: 'zone-pinky', finger: 'Left Pinky' },
    { key: 'X', zone: 'zone-ring', finger: 'Left Ring' },
    { key: 'C', zone: 'zone-middle', finger: 'Left Middle' },
    { key: 'V', zone: 'zone-indexL', finger: 'Left Index' },
    { key: 'B', zone: 'zone-indexL', finger: 'Left Index' },
    { key: 'N', zone: 'zone-indexR', finger: 'Right Index' },
    { key: 'M', zone: 'zone-indexR', finger: 'Right Index' },
    { key: ',', zone: 'zone-middle', finger: 'Right Middle' },
    { key: '.', zone: 'zone-ring', finger: 'Right Ring' },
    { key: '?', shiftChar: '?', baseKey: '/', zone: 'zone-pinky', finger: 'Right Pinky' },
    { key: 'SHIFT_R', label: '⇧ Shift', zone: 'zone-pinky', finger: 'Right Pinky', wide: 'w-14 sm:w-20 text-xs' }
  ],
  [
    { key: ' ', label: 'SPACEBAR', zone: 'zone-thumb', finger: 'Either Thumb', wide: 'w-48 sm:w-72 text-xs tracking-widest' }
  ]
];

const MINIGAME_CONFIGS = [
  {
    id: 0,
    title: "Balloon Pop Party",
    icon: "🎈",
    instructions: "Press the matching letter carefully — wrong keys pause you!",
    bgClass: "from-sky-300 via-sky-100 to-indigo-100"
  },
  {
    id: 1,
    title: "Hungry Dino Snack Feed",
    icon: "🦖",
    instructions: "Type the 3-letter snack words falling from the sky to feed Baby Dino!",
    bgClass: "from-amber-200 via-lime-100 to-emerald-200"
  },
  {
    id: 2,
    title: "Shooting Star Catcher",
    icon: "🌠",
    instructions: "Quick! Press the glowing letter inside the stars — don't mash!",
    bgClass: "from-indigo-900 via-purple-800 to-slate-900"
  }
];

const DINO_WORDS = [
  "CAT", "DOG", "SUN", "HAT", "PIG", "BUG", "JAM", "PIE",
  "CUP", "FOX", "OWL", "BEE", "FIG", "NUT", "YAM", "BUN"
];
