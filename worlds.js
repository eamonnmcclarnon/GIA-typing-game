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
  { id: 'fox',     name: 'Fox',     icon: '🦊', tunic: 0x16a34a, head: 0xf97316, accent: 0xffffff, style: 'fox',     price: 0 },
  { id: 'cat',     name: 'Cat',     icon: '🐱', tunic: 0x7c3aed, head: 0xfbbf24, accent: 0xfef3c7, style: 'cat',     price: 30 },
  { id: 'dog',     name: 'Pup',     icon: '🐶', tunic: 0x2563eb, head: 0xd97706, accent: 0x78350f, style: 'dog',     price: 30 },
  { id: 'panda',   name: 'Panda',   icon: '🐼', tunic: 0x059669, head: 0xf8fafc, accent: 0x1e293b, style: 'panda',   price: 45 },
  { id: 'owl',     name: 'Owl',     icon: '🦉', tunic: 0x991b1b, head: 0x92400e, accent: 0xfef08a, style: 'owl',     price: 45 },
  { id: 'dino',    name: 'Dino',    icon: '🦖', tunic: 0xd97706, head: 0x22c55e, accent: 0xfacc15, style: 'dino',    price: 65 },
  { id: 'robot',   name: 'Bot',     icon: '🤖', tunic: 0x0284c7, head: 0x94a3b8, accent: 0x38bdf8, style: 'robot',   price: 80 },
  { id: 'unicorn', name: 'Unicorn', icon: '🦄', tunic: 0xdb2777, head: 0xfdf2f8, accent: 0xfde047, style: 'unicorn', price: 100 },
  { id: 'snowman', name: 'Snowman', icon: '⛄', tunic: 0xdc2626, head: 0xf8fafc, accent: 0xf97316, style: 'snowman', price: 55 }
];

const BODY_COLORS = [
  { id: 'emerald', name: 'Forest Green',  hex: 0x16a34a, swatch: '#16a34a', price: 0 },
  { id: 'sky',     name: 'Sky Blue',      hex: 0x0284c7, swatch: '#0284c7', price: 15 },
  { id: 'rose',    name: 'Berry Pink',    hex: 0xe11d48, swatch: '#e11d48', price: 15 },
  { id: 'amber',   name: 'Sunny Gold',    hex: 0xd97706, swatch: '#d97706', price: 20 },
  { id: 'violet',  name: 'Royal Purple',  hex: 0x7c3aed, swatch: '#7c3aed', price: 25 },
  { id: 'coral',   name: 'Coral Orange',  hex: 0xea580c, swatch: '#ea580c', price: 25 },
  { id: 'teal',      name: 'Ocean Teal',      hex: 0x0d9488, swatch: '#0d9488', price: 30 },
  { id: 'midnight',  name: 'Starlight Navy',  hex: 0x1e293b, swatch: '#1e293b', price: 40 },
  { id: 'santa_suit',name: '🎅 Santa Suit',   hex: 0xdc2626, swatch: 'linear-gradient(135deg, #dc2626 52%, #f8fafc 52%, #f8fafc 76%, #facc15 76%)', price: 0, eventOnly: true }
];

// Prestige Companion Pets (high star cost — tiny 3D friend that passively follows you everywhere!)
const PETS_CATALOG = [
  { id: 'pet_corgi',    name: 'Corgi Pup',       icon: '🐶', price: 300, bodyHex: 0xd97706, accentHex: 0xf8fafc, style: 'corgi',    desc: 'A cheerful tiny corgi that trots happily at your heels!' },
  { id: 'pet_calico',   name: 'Calico Kitty',    icon: '🐱', price: 350, bodyHex: 0xfef3c7, accentHex: 0xea580c, style: 'calico',   desc: 'A curious little kitten with a swishing tail.' },
  { id: 'pet_bunny',    name: 'Snow Bunny',      icon: '🐰', price: 400, bodyHex: 0xf8fafc, accentHex: 0xf9a8d4, style: 'bunny',    desc: 'A fluffy white bunny with tall bouncy ears.' },
  { id: 'pet_duckling', name: 'Golden Duckling', icon: '🐥', price: 450, bodyHex: 0xfacc15, accentHex: 0xf97316, style: 'duckling', desc: 'A sunny little duckling that waddles & flaps after you.' },
  { id: 'pet_slime',    name: 'Starlight Slime', icon: '✨', price: 550, bodyHex: 0x38bdf8, accentHex: 0xc084fc, style: 'slime',    desc: 'A glowing magical jelly buddy that bounces with stardust!' },
  { id: 'pet_dragon',   name: 'Baby Dragon',     icon: '🐲', price: 750, bodyHex: 0x16a34a, accentHex: 0xfacc15, style: 'dragon',   desc: 'An ultra-rare miniature dragon that hovers beside you!' }
];

const CARPET_COLORS = [
  { id: 'cream',    name: 'Cozy Cream',    hex: 0xfde68a, borderHex: 0xf59e0b, swatch: '#fde68a', price: 0 },
  { id: 'sky',      name: 'Sky Blue',      hex: 0x7dd3fc, borderHex: 0x0284c7, swatch: '#38bdf8', price: 15 },
  { id: 'mint',     name: 'Mint Leaf',     hex: 0x6ee7b7, borderHex: 0x059669, swatch: '#34d399', price: 15 },
  { id: 'rose',     name: 'Blush Pink',    hex: 0xfda4af, borderHex: 0xe11d48, swatch: '#fb7185', price: 20 },
  { id: 'lavender', name: 'Soft Lavender', hex: 0xc4b5fd, borderHex: 0x7c3aed, swatch: '#a78bfa', price: 25 },
  { id: 'crimson',  name: 'Royal Red',     hex: 0xf87171, borderHex: 0xb91c1c, swatch: '#ef4444', price: 30 },
  { id: 'amber',    name: 'Golden Plush',     hex: 0xfbbf24, borderHex: 0xb45309, swatch: '#f59e0b', price: 35 },
  { id: 'holiday',  name: '🎄 Christmas Red', hex: 0xb91c1c, borderHex: 0x15803d, swatch: 'linear-gradient(135deg, #b91c1c 55%, #15803d 55%, #15803d 82%, #facc15 82%)', price: 40 },
  { id: 'galaxy',   name: 'Midnight Star',    hex: 0x4338ca, borderHex: 0xfde047, swatch: '#4338ca', price: 50 }
];

const FURNITURE_CATALOG = [
  { id: 'bed_basic',   name: 'Cozy Bed',       icon: '🛏️', price: 0,   desc: 'Starter soft bed for resting between adventures.' },
  { id: 'table_basic', name: 'Wooden Table',   icon: '🪑', price: 0,   desc: 'Starter sturdy oak table for your house.' },
  { id: 'rug_star',    name: 'Starry Rug',     icon: '🧶', price: 20,  desc: 'A soft round rug with a golden star.' },
  { id: 'plant_pot',   name: 'Potted Plant',   icon: '🪴', price: 20,  desc: 'A cheerful leafy plant in a clay pot.' },
  { id: 'cactus_pot',  name: 'Desert Cactus',  icon: '🌵', price: 25,  desc: 'A blooming mini cactus in a terracotta pot.' },
  { id: 'pet_bed',     name: 'Pet Cushion',    icon: '🐾', price: 25,  desc: 'A plush round nap bed for furry friends.' },
  { id: 'lamp_floor',  name: 'Glowing Lamp',   icon: '💡', price: 30,  desc: 'A warm glowing standing floor lamp.' },
  { id: 'bookshelf',   name: 'Bookshelf',      icon: '📚', price: 35,  desc: 'Packed with colorful adventure books.' },
  { id: 'globe_stand', name: 'Explorer Globe', icon: '🌍', price: 35,  desc: 'A classic brass globe for world travelers.' },
  { id: 'easel_art',   name: 'Art Easel',      icon: '🎨', price: 35,  desc: 'A wooden easel with a bright sunset painting.' },
  { id: 'sofa_cozy',   name: 'Plush Sofa',     icon: '🛋️', price: 40,  desc: 'A comfy blue couch with sunny pillows.' },
  { id: 'beanbag',     name: 'Comfy Beanbag',  icon: '🟣', price: 45,  desc: 'A squishy purple beanbag chair.' },
  { id: 'cat_tree',    name: 'Cat Tower',      icon: '🐈', price: 50,  desc: 'A two-tier scratching post & cozy perch.' },
  { id: 'tv_retro',    name: 'Cozy TV Stand',  icon: '📺', price: 55,  desc: 'A retro glowing TV on a wooden console.' },
  { id: 'trophy_case', name: 'Trophy Stand',   icon: '🏆', price: 60,  desc: 'Show off your golden typing trophy!' },
  { id: 'cocoa_bar',   name: 'Hot Cocoa Bar',  icon: '☕', price: 65,  desc: 'A cozy café counter with steaming cocoa!' },
  { id: 'aquarium',    name: 'Mini Aquarium',  icon: '🐠', price: 75,  desc: 'A glowing blue fish tank with little fish.' },
  { id: 'piano_mini',  name: 'Upright Piano',  icon: '🎹', price: 85,  desc: 'A classic dark-wood piano with bench.' },
  { id: 'telescope',   name: 'Star Telescope',   icon: '🔭', price: 95,  desc: 'A shiny brass telescope for stargazing.' },
  { id: 'arcade_cab',  name: 'Arcade Machine',   icon: '🕹️', price: 110, desc: 'A retro glowing arcade cabinet!' },
  { id: 'candy_cane',  name: 'Candy Cane Stand', icon: '🍬', price: 45,  desc: 'A giant striped peppermint candy cane with a festive bow!' },
  { id: 'taco_stand',  name: 'Fiesta Taco Bar',  icon: '🌮', price: 65,  desc: 'A cheerful mini taco counter topped with a giant crispy taco sign!' },
  { id: 'xmas_tree',   name: 'Christmas Tree',   icon: '🎄', price: 0,   eventOnly: true, desc: 'Festive glowing pine tree won from Giant Santa!' }
];

// Animal Crossing-style House Size Progression (cozy, well-proportioned rooms!)
// Expanding the house widens the Center Living Room & unlocks more furniture slots!
const HOUSE_UPGRADES = [
  { level: 0, name: 'Cozy Starter Cottage', icon: '⛺', livingWidth: 7,  maxSlots: 4,  price: 0,   desc: 'A cozy square cottage with 4 furniture spots.' },
  { level: 1, name: 'Spacious Family Home', icon: '🏡', livingWidth: 9,  maxSlots: 8,  price: 80,  desc: 'Wider living room, 2 windows, and 8 furniture spots!' },
  { level: 2, name: 'Grand Villa',          icon: '🏘️', livingWidth: 11, maxSlots: 12, price: 200, desc: 'A grand villa with 3 windows and 12 furniture spots!' },
  { level: 3, name: 'Royal Typing Mansion', icon: '🏰', livingWidth: 13, maxSlots: 16, price: 400, desc: 'Ultimate mansion with 4 windows and 16 furniture spots!' }
];

const HOUSE_ROWS = 10; // 8 interior rows (1..8) for natural cozy room proportions

function getHouseConfig(level) {
  const idx = Math.max(0, Math.min(HOUSE_UPGRADES.length - 1, Number(level) || 0));
  return HOUSE_UPGRADES[idx];
}

function getHouseDims(level) {
  const cfg = getHouseConfig(level);
  const livingStartCol = 8;
  const rightWallCol = livingStartCol + cfg.livingWidth;
  const cols = rightWallCol + 8; // 6 interior portal-room tiles + east perimeter wall (symmetric with left room!)
  return {
    cfg,
    level: cfg.level,
    livingStartCol,
    livingWidth: cfg.livingWidth,
    livingEndCol: rightWallCol - 1,
    livingCenterCol: livingStartCol + (cfg.livingWidth - 1) / 2,
    rightWallCol,
    cols,
    rows: HOUSE_ROWS
  };
}

// Progressive furniture slots inside rows 1..8 (existing slots stay put as room grows!)
const ALL_HOUSE_SLOTS = [
  // Tier 0 (4 slots, inside cols 8..14)
  { id: 'slot_0',  label: 'Cozy NW',     col: 9.8,  row: 2.6, minLevel: 0 },
  { id: 'slot_1',  label: 'Cozy NE',     col: 13.2, row: 2.2, minLevel: 0 },
  { id: 'slot_2',  label: 'Cozy SW',     col: 9.2,  row: 7.2, minLevel: 0 },
  { id: 'slot_3',  label: 'Cozy SE',     col: 13.2, row: 7.2, minLevel: 0 },
  // Tier 1 (+4 slots -> 8 total, inside cols 8..16)
  { id: 'slot_4',  label: 'Family N',    col: 15.2, row: 2.0, minLevel: 1 },
  { id: 'slot_5',  label: 'Family S',    col: 15.2, row: 7.2, minLevel: 1 },
  { id: 'slot_6',  label: 'Mid West',    col: 10.2, row: 4.5, minLevel: 1 },
  { id: 'slot_7',  label: 'Mid East',    col: 14.2, row: 4.5, minLevel: 1 },
  // Tier 2 (+4 slots -> 12 total, inside cols 8..18)
  { id: 'slot_8',  label: 'Villa N',     col: 17.2, row: 2.0, minLevel: 2 },
  { id: 'slot_9',  label: 'Villa S',     col: 17.2, row: 7.2, minLevel: 2 },
  { id: 'slot_10', label: 'Villa Mid',   col: 16.8, row: 4.5, minLevel: 2 },
  { id: 'slot_11', label: 'Center',      col: 12.2, row: 5.8, minLevel: 2 },
  // Tier 3 (+4 slots -> 16 total, inside cols 8..20)
  { id: 'slot_12', label: 'Royal N',     col: 19.2, row: 2.0, minLevel: 3 },
  { id: 'slot_13', label: 'Royal S',     col: 19.2, row: 7.2, minLevel: 3 },
  { id: 'slot_14', label: 'Royal Mid',   col: 19.0, row: 4.5, minLevel: 3 },
  { id: 'slot_15', label: 'Grand Hall',  col: 15.6, row: 5.8, minLevel: 3 }
];

function getActiveHouseSlots(level) {
  const lvl = Math.max(0, Math.min(HOUSE_UPGRADES.length - 1, Number(level) || 0));
  return ALL_HOUSE_SLOTS.filter(s => s.minLevel <= lvl);
}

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

// ============================================================================
// FISHING MINIGAME: Collectible Fish Catalog & Adaptive Weak-Key Word Bank
// ============================================================================
const FISHING_MAX_DAILY_CASTS = 10;

const FISHING_RARITY_CONFIG = {
  common:    { label: 'Common',    wordCount: 2, maxMistakes: 5, badgeClass: 'bg-slate-200 text-slate-700',                                               borderClass: 'border-slate-300' },
  uncommon:  { label: 'Uncommon',  wordCount: 3, maxMistakes: 4, badgeClass: 'bg-emerald-100 text-emerald-800',                                           borderClass: 'border-emerald-400' },
  rare:      { label: 'Rare',      wordCount: 4, maxMistakes: 3, badgeClass: 'bg-amber-100 text-amber-900',                                               borderClass: 'border-amber-400' },
  legendary: { label: 'Legendary', wordCount: 5, maxMistakes: 2, badgeClass: 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-sm',       borderClass: 'border-fuchsia-400 ring-2 ring-amber-300' }
};

const FISH_CATALOG = [
  // Common (8)
  { id: 'minnow',      name: 'Silver Minnow',      icon: '🐟', image: './fish/minnow.jpg',      rarity: 'common',    stars: 1,  desc: 'A speedy little silver swimmer.' },
  { id: 'perch',       name: 'Pond Perch',         icon: '🐟', image: './fish/perch.jpg',       rarity: 'common',    stars: 1,  desc: 'Loves sunny ripples near the dock.' },
  { id: 'bluegill',    name: 'Bluegill',           icon: '🐟', image: './fish/bluegill.jpg',    rarity: 'common',    stars: 1,  desc: 'A friendly pond fish with bright cobalt cheeks.' },
  { id: 'guppy',       name: 'Fancy Guppy',        icon: '🐠', image: './fish/guppy.jpg',       rarity: 'common',    stars: 1,  desc: 'Shows off a colorful fan-shaped tail.' },
  { id: 'sunfish',     name: 'Golden Sunfish',     icon: '🐡', image: './fish/sunfish.jpg',     rarity: 'common',    stars: 2,  desc: 'Shines bright yellow in the shallow water.' },
  { id: 'carp',        name: 'Spotted Carp',       icon: '🐟', image: './fish/carp.jpg',        rarity: 'common',    stars: 2,  desc: 'A calm pond friend with polka-dot scales.' },
  { id: 'tadpole',     name: 'Giant Tadpole',      icon: '🐸', image: './fish/tadpole.jpg',     rarity: 'common',    stars: 2,  desc: 'Wiggles happily among the lily pads.' },
  { id: 'crayfish',    name: 'Red Crayfish',       icon: '🦞', image: './fish/crayfish.jpg',    rarity: 'common',    stars: 2,  desc: 'Scuttles sideways with tiny scarlet pincers.' },
  // Uncommon (7)
  { id: 'koi',         name: 'Calico Koi',         icon: '🐠', image: './fish/koi.jpg',         rarity: 'uncommon',  stars: 3,  desc: 'Swims in graceful orange and white swirls.' },
  { id: 'turtle',      name: 'Baby Pond Turtle',   icon: '🐢', image: './fish/turtle.jpg',      rarity: 'uncommon',  stars: 3,  desc: 'Peeks out from a tiny emerald shell.' },
  { id: 'trout',       name: 'Brook Trout',        icon: '🐟', image: './fish/trout.jpg',       rarity: 'uncommon',  stars: 3,  desc: 'Dappled with ruby and gold stream spots.' },
  { id: 'frog',        name: 'Emerald Tree Frog',  icon: '🐸', image: './fish/frog.jpg',        rarity: 'uncommon',  stars: 3,  desc: 'Rests on lotus leaves and sings at dusk.' },
  { id: 'catfish',     name: 'Whisker Catfish',    icon: '🐡', image: './fish/catfish.jpg',     rarity: 'uncommon',  stars: 4,  desc: 'Has long ticklish whiskers!' },
  { id: 'loach',       name: 'Rainbow Loach',      icon: '🐠', image: './fish/loach.jpg',       rarity: 'uncommon',  stars: 4,  desc: 'Leaves a trail of pastel bubbles.' },
  { id: 'angelfish',   name: 'Ribbon Angelfish',   icon: '🐠', image: './fish/angelfish.jpg',   rarity: 'uncommon',  stars: 4,  desc: 'Glides silently with tall striped fins.' },
  // Rare (6)
  { id: 'axolotl',     name: 'Pink Axolotl',       icon: '🩷', image: './fish/axolotl.jpg',     rarity: 'rare',      stars: 6,  desc: 'A smiling rosy pond legend!' },
  { id: 'sturgeon',    name: 'Silver Sturgeon',    icon: '🐟', image: './fish/sturgeon.jpg',    rarity: 'rare',      stars: 6,  desc: 'An ancient armored giant of deep waters.' },
  { id: 'starfin',     name: 'Glowing Starfin',    icon: '🌟', image: './fish/starfin.jpg',     rarity: 'rare',      stars: 7,  desc: 'Its fins sparkle like midnight stars.' },
  { id: 'moonjelly',   name: 'Moonlight Jelly',    icon: '🪼', image: './fish/moonjelly.jpg',   rarity: 'rare',      stars: 7,  desc: 'Drifts softly with a pale lunar glow.' },
  { id: 'dragonkoi',   name: 'Golden Dragon Koi',  icon: '🐉', image: './fish/dragonkoi.jpg',   rarity: 'rare',      stars: 8,  desc: 'Shimmering metallic scales of pure gold!' },
  { id: 'crystalcrab', name: 'Crystal Shell Crab', icon: '🦀', image: './fish/crystalcrab.jpg', rarity: 'rare',      stars: 8,  desc: 'Carries a sparkling prism crystal on its back.' },
  { id: 'tacofish',    name: 'Crunchy Taco Fish',  icon: '🌮', image: './fish/tacofish.jpg',    rarity: 'rare',      stars: 8,  desc: 'A crispy golden taco-shaped fish swimming with lettuce and cheese fins!' },
  // Legendary (4 - Locked at 2.5%!)
  { id: 'celestialwhale', name: 'Mini Star Whale',       icon: '🐋', image: './fish/celestialwhale.jpg', rarity: 'legendary', stars: 15, desc: 'A tiny mythic whale carrying constellations on its back!' },
  { id: 'phoenixkoi',     name: 'Sunfire Phoenix Koi',   icon: '🔥', image: './fish/phoenixkoi.jpg',     rarity: 'legendary', stars: 18, desc: 'Blazes through the water with trailing ember fins!' },
  { id: 'leviathan',      name: 'Ancient Gem Leviathan', icon: '👑', image: './fish/leviathan.jpg',      rarity: 'legendary', stars: 20, desc: 'The crowned mythical guardian of the garden pond!' },
  { id: 'frostnarwhal',   name: 'Aurora Frost Narwhal',  icon: '❄️', image: './fish/frostnarwhal.jpg',   rarity: 'legendary', stars: 22, desc: 'A festive arctic narwhal with a candy-cane spiral tusk under winter lights!' }
];

// Kid-friendly 2nd-grade words covering every letter a-z (including tricky keys q,z,x,j,v,k,w,p,b,d)
const FISHING_WORD_BANK = [
  "apple", "acorn", "anchor", "badge", "baker", "berry", "bird", "blue", "boat", "breeze",
  "brook", "bubble", "cabin", "cake", "calm", "camp", "canoe", "cat", "clam", "cloud",
  "clover", "coral", "cozy", "crab", "creek", "daisy", "dance", "dock", "dolphin", "dream",
  "drop", "duck", "eagle", "echo", "ember", "fern", "finch", "fish", "float", "flower",
  "flute", "foam", "forest", "fox", "frog", "garden", "gentle", "gift", "glint", "glow",
  "gold", "goose", "grape", "grass", "green", "harbor", "happy", "hazel", "heron", "hill",
  "honey", "island", "ivory", "jade", "jam", "jar", "jay", "jelly", "jewel", "jolly",
  "jump", "kelp", "kettle", "key", "kind", "kite", "kitten", "koi", "lake", "lamp",
  "leaf", "lemon", "lily", "little", "lotus", "lucky", "magic", "maple", "marsh", "meadow",
  "melon", "minnow", "mint", "mist", "moon", "moss", "muffin", "nectar", "nest", "newt",
  "nib", "oak", "ocean", "olive", "orange", "orchid", "otter", "owl", "paddle", "panda",
  "peach", "pearl", "pebble", "pelican", "perch", "petal", "picnic", "pine", "pink", "plum",
  "pond", "puffin", "puddle", "quack", "quail", "quartz", "queen", "quiet", "quilt", "quiver",
  "rabbit", "rain", "reed", "ripple", "river", "robin", "rock", "rose", "ruby", "sail",
  "sand", "shell", "shine", "shore", "silver", "sky", "smile", "snail", "soft", "spark",
  "splash", "spring", "star", "stone", "stream", "sun", "swan", "sweet", "swim", "tadpole",
  "teal", "tide", "tiger", "trail", "tree", "trout", "tulip", "turtle", "twig", "twinkle",
  "umbrella", "unicorn", "valley", "velvet", "vine", "violet", "vivid", "waffle", "warm", "water",
  "wave", "whale", "whisk", "willow", "wind", "wing", "wish", "wood", "wren", "xray",
  "yacht", "yarn", "yellow", "yonder", "zap", "zebra", "zephyr", "zest", "zigzag", "zippy",
  "box", "foxes", "mix", "next", "pixie", "relax", "six", "wax", "vixen", "puzzle"
];

// ============================================================================
// FARMING GACHA MINIGAME: 3x3 Mystery-Seed Plot, 4 Rarity Tiers & Plant Book
// ============================================================================
const FARMING_MAX_DAILY_ACTIONS = 15; // 3 actions per mystery crop (Plant -> Water -> Harvest) = up to 5 harvests/day

const PLANT_CATALOG = [
  // Common (6)
  { id: 'carrot',       name: 'Crunchy Carrot',         icon: '🥕', image: './plants/carrot.jpg',       category: 'Vegetable', rarity: 'common',    stars: 2,  color: 0xf97316, desc: 'Bright orange and sweet straight from the soil!' },
  { id: 'radish',       name: 'Ruby Radish',            icon: '🫜', image: './plants/radish.jpg',       category: 'Vegetable', rarity: 'common',    stars: 2,  color: 0xe11d48, desc: 'A snappy red root with leafy green tops.' },
  { id: 'lettuce',      name: 'Crisp Lettuce',          icon: '🥬', image: './plants/lettuce.jpg',      category: 'Vegetable', rarity: 'common',    stars: 2,  color: 0x4ade80, desc: 'Fresh ruffled garden leaves full of crunch!' },
  { id: 'corn',         name: 'Sweet Corn',             icon: '🌽', image: './plants/corn.jpg',         category: 'Vegetable', rarity: 'common',    stars: 3,  color: 0xfacc15, desc: 'Tall golden stalks bursting with sunny kernels.' },
  { id: 'strawberry',   name: 'Sunberry',               icon: '🍓', image: './plants/strawberry.jpg',   category: 'Fruit',     rarity: 'common',    stars: 3,  color: 0xf43f5e, desc: 'Sweet red berries dotted with tiny golden seeds.' },
  { id: 'blueberry',    name: 'Popping Blueberry',      icon: '🫐', image: './plants/blueberry.jpg',    category: 'Fruit',     rarity: 'common',    stars: 3,  color: 0x3b82f6, desc: 'A cluster of cool sapphire garden berries.' },
  // Uncommon (5)
  { id: 'tomato',       name: 'Juicy Tomato',           icon: '🍅', image: './plants/tomato.jpg',       category: 'Vegetable', rarity: 'uncommon',  stars: 4,  color: 0xef4444, desc: 'Plump ruby tomatoes ripened by garden sunshine.' },
  { id: 'broccoli',     name: 'Mighty Broccoli',        icon: '🥦', image: './plants/broccoli.jpg',     category: 'Vegetable', rarity: 'uncommon',  stars: 4,  color: 0x16a34a, desc: 'Looks like a tiny forest of crunchy green trees!' },
  { id: 'peach',        name: 'Fuzzy Peach',            icon: '🍑', image: './plants/peach.jpg',        category: 'Fruit',     rarity: 'uncommon',  stars: 5,  color: 0xfb923c, desc: 'Soft, rosy, and smells like summer!' },
  { id: 'watermelon',   name: 'Crisp Watermelon',       icon: '🍉', image: './plants/watermelon.jpg',   category: 'Fruit',     rarity: 'uncommon',  stars: 5,  color: 0x10b981, desc: 'Striped green melon packed with juicy sweetness.' },
  { id: 'melon',        name: 'Honey Melon',            icon: '🍈', image: './plants/melon.jpg',        category: 'Fruit',     rarity: 'uncommon',  stars: 5,  color: 0xa3e635, desc: 'Fragrant sweet dewdrop melon from sunny soil.' },
  // Rare (4)
  { id: 'pumpkin',      name: 'Giant Pumpkin',          icon: '🎃', image: './plants/pumpkin.jpg',      category: 'Vegetable', rarity: 'rare',      stars: 7,  color: 0xea580c, desc: 'A prize-winning harvest pumpkin!' },
  { id: 'pineapple',    name: 'Golden Pineapple',       icon: '🍍', image: './plants/pineapple.jpg',    category: 'Fruit',     rarity: 'rare',      stars: 8,  color: 0xeab308, desc: 'Wears a spiky green crown like garden royalty!' },
  { id: 'dragonfruit',  name: 'Starlight Dragonfruit',  icon: '🐉', image: './plants/dragonfruit.jpg',  category: 'Fruit',     rarity: 'rare',      stars: 9,  color: 0xd946ef, desc: 'A dazzling magenta fruit with starry speckles!' },
  { id: 'crystalberry', name: 'Crystal Frostberry',     icon: '💎', image: './plants/crystalberry.jpg', category: 'Fruit',     rarity: 'rare',      stars: 9,  color: 0x38bdf8, desc: 'Sparkles like frozen dew in morning sunlight.' },
  { id: 'tacotrap',     name: 'Crispy Taco Flytrap',    icon: '🌮', image: './plants/tacotrap.jpg',     category: 'Rare',      rarity: 'rare',      stars: 9,  color: 0xeab308, desc: 'A snappy carnivorous taco plant with lettuce jaws and cheddar spikes!' },
  // Legendary (4 - Locked at 2.5%!)
  { id: 'goldenapple',    name: 'Golden Sun Apple',       icon: '🍎', image: './plants/goldenapple.jpg',    category: 'Legendary', rarity: 'legendary', stars: 15, color: 0xfacc15, desc: 'A mythic orchard fruit glowing with pure sunlight!' },
  { id: 'rainbowrose',    name: 'Prismatic Crystal Rose', icon: '🌹', image: './plants/rainbowrose.jpg',    category: 'Legendary', rarity: 'legendary', stars: 18, color: 0xf43f5e, desc: 'Its shimmering petals reflect every color of the rainbow!' },
  { id: 'moonlotus',      name: 'Celestial Moon Lotus',   icon: '🪷', image: './plants/moonlotus.jpg',      category: 'Legendary', rarity: 'legendary', stars: 20, color: 0xc084fc, desc: 'A legendary glowing blossom that blooms once in a blue moon!' },
  { id: 'starpoinsettia', name: 'Starlight Poinsettia',   icon: '🌺', image: './plants/starpoinsettia.jpg', category: 'Legendary', rarity: 'legendary', stars: 22, color: 0xdc2626, desc: 'A dazzling crimson-and-gold Christmas poinsettia radiating winter starlight!' }
];

// ============================================================================
// FRIENDLY WORLD CHALLENGERS & PORTAL ROOM WALL TROPHIES
// ============================================================================
const WORLD_CHALLENGERS = [
  {
    missionId: 0, name: 'Captain Zorp', icon: '👽', trophyName: 'Starlight Plaque', trophyIcon: '🚀', trophyColor: 0x818cf8, rewardStars: 12, chances: 6,
    greeting: "Greetings, Earth friend! Let's decode these star words together!",
    winLine: "Out of this world! This Starlight Plaque belongs on your wall!",
    words: ['rocket', 'planet', 'comet', 'galaxy', 'orbit', 'meteor', 'starlight', 'cosmos']
  },
  {
    missionId: 1, name: 'Professor Bananas', icon: '🐒', trophyName: 'Jungle Crest', trophyIcon: '🦁', trophyColor: 0x22c55e, rewardStars: 12, chances: 6,
    greeting: "Ooh-ooh! Ready for a friendly jungle spelling adventure?",
    winLine: "Bananas-level awesome! Hang this Jungle Crest with pride!",
    words: ['jungle', 'parrot', 'monkey', 'tiger', 'canopy', 'safari', 'banana', 'temple']
  },
  {
    missionId: 2, name: 'Maestro Inkwell', icon: '🐙', trophyName: 'Pearl Plaque', trophyIcon: '🐚', trophyColor: 0x38bdf8, rewardStars: 12, chances: 6,
    greeting: "Splendid! Help me compose a sparkling ocean melody!",
    winLine: "Bravo! Your Pearl Plaque shines brighter than the reef!",
    words: ['coral', 'dolphin', 'whale', 'shell', 'lagoon', 'turtle', 'anchor', 'bubble']
  },
  {
    missionId: 3, name: 'Rexy the Reader', icon: '🦖', trophyName: 'Fossil Trophy', trophyIcon: '🦕', trophyColor: 0xf97316, rewardStars: 12, chances: 6,
    greeting: "Roar! Let's stomp out these mighty dino words together!",
    winLine: "Dino-mite typing! You earned the golden Fossil Trophy!",
    words: ['fossil', 'raptor', 'volcano', 'jungle', 'giant', 'canyon', 'amber', 'stomp']
  },
  {
    missionId: 4, name: 'Chef Cupcake', icon: '🧑‍🍳', trophyName: 'Golden Whisk Plaque', trophyIcon: '🧁', trophyColor: 0xf43f5e, rewardStars: 12, chances: 6,
    greeting: "Welcome to the Friendly Bake-Off! Type our sweet recipe!",
    winLine: "Sweet perfection! Here is your Golden Whisk Plaque!",
    words: ['muffin', 'cookie', 'icing', 'sugar', 'bakery', 'cherry', 'waffle', 'sprinkle']
  },
  {
    missionId: 5, name: 'Sparky-9000', icon: '🤖', trophyName: 'Gear Trophy', trophyIcon: '⚙️', trophyColor: 0x0ea5e9, rewardStars: 12, chances: 6,
    greeting: "Beep boop! Let's power up the Friendship Core together!",
    winLine: "100% Friendship Power! Installing Gear Trophy in your house!",
    words: ['robot', 'circuit', 'gadget', 'widget', 'spark', 'laser', 'engine', 'button']
  },
  {
    missionId: 6, name: 'Sir Puff the Dragon', icon: '🐉', trophyName: 'Royal Shield Plaque', trophyIcon: '👑', trophyColor: 0xa855f7, rewardStars: 12, chances: 6,
    greeting: "A friendly joust of letters! Show me your knightly typing!",
    winLine: "Huzzah! Accept this Royal Shield Plaque, noble typer!",
    words: ['castle', 'knight', 'crown', 'dragon', 'shield', 'banner', 'bridge', 'kingdom']
  },
  {
    missionId: 7, name: 'Barnaby Rooster', icon: '🐓', trophyName: 'Harvest Ribbon', trophyIcon: '🌾', trophyColor: 0xeab308, rewardStars: 12, chances: 6,
    greeting: "Cock-a-doodle-do! Let's tally the sunny farm words!",
    winLine: "Blue-ribbon typing! This Harvest Ribbon is all yours!",
    words: ['tractor', 'meadow', 'clover', 'orchard', 'harvest', 'pumpkin', 'haystack', 'rooster']
  },
  {
    missionId: 8, name: 'Archmage Hoot', icon: '🦉', trophyName: 'Arcane Crest', trophyIcon: '✨', trophyColor: 0xc084fc, rewardStars: 12, chances: 6,
    greeting: "Hoo-hoo! Let's weave a gentle spell of forest words!",
    winLine: "Truly enchanting! Your Arcane Crest glows with wisdom!",
    words: ['wizard', 'potion', 'crystal', 'lantern', 'spell', 'mystic', 'feather', 'unicorn']
  }
];

// ============================================================================
// SEASONAL EVENTS CONFIGURATION
// Set ACTIVE_SEASONAL_EVENT to 'christmas' (or null for standard season)
// ============================================================================
const ACTIVE_SEASONAL_EVENT = 'christmas';

const SEASONAL_EVENTS = {
  christmas: {
    id: 'christmas',
    name: 'Winter Wonderland',
    badge: '🎄 Christmas Event',
    icon: '🎄'
  }
};

function getActiveSeasonalEvent() {
  return (ACTIVE_SEASONAL_EVENT && SEASONAL_EVENTS[ACTIVE_SEASONAL_EVENT])
    ? SEASONAL_EVENTS[ACTIVE_SEASONAL_EVENT]
    : null;
}

function isSeasonalEvent(id) {
  return ACTIVE_SEASONAL_EVENT === id;
}

const SANTA_CHALLENGER = {
  eventId: 'christmas_santa',
  name: 'Giant Santa',
  icon: '🎅',
  trophyName: 'Christmas Tree & Santa Suit',
  trophyIcon: '🎄',
  trophyColor: 0xdc2626,
  rewardStars: 15,
  chances: 6,
  greeting: "HO HO HO! Surprise! Finish my festive typing challenge for a special Christmas gift!",
  winLine: "HO HO HO! Wonderful typing! This Christmas Tree & Santa Suit are yours to keep!",
  words: ['santa', 'reindeer', 'sleigh', 'present', 'snowman', 'jingle', 'holiday', 'gingerbread']
};
