# RocketSheep Fleecefall: the new pilots (021 to 101)

Source: Fred's `RocketSheep-100-Characters.zip` (100 concept images, generated to give the idea; it replaces the
40-character zip, whose 40 images are byte-identical to its 001 to 040). Numbers 001 to 020 are the cast the game
already has (the eight starters and the twelve Wild Flock sheep), so the new pilots are 021 to 100. Each is
rebuilt in the house style (soft chunky shapes, wool as puffs, rounded tips, colour from materials, no textures)
on the same body, face and rig as the first twenty. The six natural-looking references (Flint, Pip, Urze, Bram,
Saffron, Onyx) become the flock's natural breeds: truer colours and proportions, still in the house style.

IDs are save IDs (`src/save/catalog.js`): written into player saves, so they never change once shipped. Names are
display text. Colours are wool / face / horn. The battle move is what the pilot uses in Wild Flock and Flock Duel
(element, move, effect, from the classic rules in `src/wild.js`). The same data is in `pilots.json` beside this file.

## Original collection · 021–040

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 021 | RocketSheep | `rocket` | Cream curls, big shiny black eyes and a glass bubble helmet; rides a little white rocket with red fins and a porthole | `#FFF4DE` / `#F7D9BC` / `#E8333C` | The flock's eager mascot, first to every launch | Spark · Launch Countdown · burst | Launching your rocket for the first time (the end of the tutorial) |
| 022 | Aureus | `aureus` | An ancient ram: golden curls, big bronze curled horns, a long white beard and brows, a navy star cape with gold trim, a ruby clasp, a glowing sun orb | `#F2C640` / `#F3D6B0` / `#B8732E` | The old sovereign of Cloudspire, gruff and generous | Spark · Sovereign Sun · shield | The Aureus gate: a wallet holding 1,000,000 $YHWH (Aureus has shaped your island) |
| 023 | Candy Sheep | `candy` | Cream wool with rainbow sprinkles, a pink-and-white striped mini top hat, heart-shaped pink shades, tongue out, a pink bow tie, a striped waistcoat, an ice lolly with a smile and a rainbow swirl lollipop | `#FFF1DD` / `#F7D9BC` / `#FF5C9A` | A sugar-rush showman | Bloom · Sugar Rush · echo | Growing your island to stage 5 of 10 |
| 024 | Golden GodSheep | `goldgod` | GodSheep in living gold: golden curls, golden ram horns, pixel shades, a huge laugh, a fiery aura | `#FFCB2E` / `#F6D2A8` / `#FFB020` | GodSheep after a perfect season | Spark · Golden Hour · burst | A gold medal in every district |
| 025 | Frost | `frost` | Cream curls, a blue knitted beanie with an orange pompom, mirrored goggles, a padded blue snow jacket, a small rocket pack, a blue snowboard with ice-white zigzags | `#FFF4DE` / `#F7D9BC` / `#2F6BFF` | Fearless and grinning on every jump | Mist · Powder Carve · slow | A silver medal in Snowboard Downhill |
| 026 | Bubble | `bubble` | A mint-green curly topknot on cream wool, a red neckerchief, red-and-white striped leg warmers, floating inside a big rainbow soap bubble | `#FFF1DD` / `#F7D9BC` / `#9EE6B8` | Giggly and weightless | Mist · Bubble Float · shield | A silver medal in Trick shots |
| 027 | Pepper | `pepper` | Black curls with a white quiff, amber eyes and a fierce grin, a red-and-black racing jacket with checkered trim, a red racing helmet under one arm | `#2B2230` / `#3A2A33` / `#E5202E` | A hot-headed racer | Spark · Redline · burst | A silver medal in Fleece Speed |
| 028 | Cotton | `cotton` | A mint bob of wool, a white flight suit with mint and lime panels, a headset with lime fins, small glider wings | `#BFF2D8` / `#F7D9BC` / `#B6F03C` | A cheerful ace who loops for fun | Mist · Slipstream Loop · echo | A silver medal in Comet Wing |
| 029 | Nova | `streak` | Navy wool swept back by speed, a rainbow visor, a chrome and pink speed suit, a checkered light trail | `#26246A` / `#F3D2C4` / `#FF4FB8` | Cool and quick, never looks back | Spark · Rainbow Streak · stun | A silver medal in Ring Rally |
| 030 | Mochi | `mochi` | Pink curls, a pink-and-white racing helmet, a bubblegum bubble, pink striped overalls with a belt, a checkered flag, cherry blossom | `#FFB8CF` / `#F7D9BC` / `#E0408C` | Sweet until the lights go green | Bloom · Gum Pop · stun | A silver medal in Rocket Circuit |
| 031 | Blaze | `blaze` | Rust-orange curls, small swept horns, a black-and-orange striped jacket, riding a red and white speed hull | `#E8742A` / `#F3CFA8` / `#6B3A1E` | All throttle, no brakes | Spark · Wake Burner · burst | A silver medal in Sunbreak Surf |
| 032 | Rally | `rally` | Cream wool, a dark face, a red-and-white headband, a white polo, a red pleated skirt, striped socks, a red tennis racket | `#FFF1DD` / `#3A2A2E` / `#E0283C` | A tireless baseline player | Bloom · Baseline Rally · drain | A silver medal in Cloud Court |
| 033 | WallSheep | `wallsheep` | A dark face under powdered silver curls, a gold monocle on a chain, a maroon pinstripe suit with gold buttons, a green cravat, a gold coin, a tablet with a green rising chart | `#D9D6E6` / `#3A2A33` / `#D9B44A` | A charming market showman | Spark · Bull Run · echo | Bronze rank in the Moonpool district |
| 034 | Crown of Lyra | `lyra` | Mint curls, a coral crown with a turquoise gem, a green cape with gold patterns and tassels, a satchel with scrolls, a golden lyre, a seashell, sea spray | `#BDEFD0` / `#F7D9BC` / `#FF8A70` | The storyteller of the Lantern | Mist · Lantern Ballad · echo | A silver medal in Lyra's Lantern |
| 035 | Cinder Regent | `cinder` | A dark face, flame-red curls, cracked lava-rock horns, a red martial gi with a sash and wrapped hooves, a fireball in one hoof | `#E8352A` / `#2E2226` / `#4A3A3A` | Calm, disciplined, burning hot | Spark · Ember Palm · burst | A silver medal in Moonpool Snooker |
| 036 | Rimewing | `rimewing` | White curls, a pale blue face, silver curled horns, ice-crystal wings, a crystal collar, swirls of aurora | `#F2F6FF` / `#7DA8F0` / `#C8D0E0` | Bright and gentle as a winter star | Mist · Aurora Wing · slow | A silver medal in Comet Chase |
| 037 | The Night Weaver | `weaver` | Black-plum curls, big black curled horns hung with chains of stars, a purple hooded cloak with moons and stars, weaving a glowing constellation | `#3A1F45` / `#2A1830` / `#1E1424` | Mysterious, kind, a little theatrical | Mist · Starloom · stun | A silver medal in Comet Capers |
| 038 | Kumo | `kumo` | Cream curls, green eyes, a navy ninja gi with a mask, a long red scarf, a red rope belt, a scroll, paper cranes | `#FFF1DD` / `#F7D9BC` / `#E5302A` | Silent, swift, secretly playful | Mist · Cloud Step · stun | A silver medal in Wild Flock |
| 039 | Flint | `flint` | A rugged old ram: grey shaggy wool, big ridged curled horns, a weathered leather mail satchel; the most natural-looking of the flock | `#9A938A` / `#B8AFA6` / `#8C7660` | A veteran courier who has flown every route | Bloom · Long Haul · shield | A silver medal in Sky Mail |
| 040 | Pip | `pip` | A little lamb with cream ringlets, a black face, black ears and black knees, a red scarf with a bell | `#FFF1DD` / `#26222A` / `#E5302A` | The youngest of the flock, brave and curious | Bloom · Brave Bleat · drain | Growing your island to stage 2 of 10 |

## Island sports · 041–050

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 041 | Mare | `mare` | Golden wavy curls with a hibiscus, a brown face, a coral-and-teal rash vest, riding a coral surfboard down a wave | `#F6CF5A` / `#6B4A36` / `#FF6A88` | Sunny, salty and always first in the water | Bloom · Hibiscus Wave · slow | A bronze medal in Sunbreak Surf |
| 042 | Toru | `toru` | Black curls with a teal beard and fringe, orange-and-purple tropical board shorts, a striped purple surfboard, wiping out with a grin | `#2A2230` / `#F3D2C4` / `#3FD7C8` | Laughs off every wipeout | Mist · Tube Ride · drain | A gold medal in Sunbreak Surf |
| 043 | Slush | `slush` | Auburn curls, a teal snowflake trapper hat with a pompom, a lime snow jacket, grey cargo pants, a yellow striped snowboard grinding a rail | `#C8642E` / `#F7D9BC` / `#B6E03C` | Lives for the terrain park | Mist · Rail Grind · slow | A bronze medal in Snowboard Downhill |
| 044 | Solstice | `solstice` | Indigo curls in a bun with a snowflake pin, a sheer teal skating dress with ruffles, white skates, a trail of ice | `#2A2560` / `#F3D6C8` / `#8FE9FF` | Graceful and fierce on the ice | Mist · Midnight Spin · echo | A gold medal in Snowboard Downhill |
| 045 | Topspin | `topspin` | A golden ram with curled horns, a lime visor, a navy-and-white polo, striped socks, a blue racket | `#F2B84A` / `#F7D9BC` / `#8A5A34` | Never misses a smash | Bloom · Topspin Lob · stun | A bronze medal in Cloud Court |
| 046 | Clementine | `clementine` | Peach-and-cream curls with a long braid in an orange ribbon, freckles, an orange-and-white tennis dress, wristbands, a mint racket, a fierce slide | `#FFE2C6` / `#F7D9BC` / `#FF8A2A` | Focused, fast and a little fiery | Spark · Clay Slide · burst | A gold medal in Cloud Court |
| 047 | Mint | `mint` | Mint-green swept curls, a dark face, a green waistcoat with a bow tie and rolled sleeves, a pool cue | `#CFF5DD` / `#2E2A2E` / `#2E8A4A` | Cool hands, cooler shots | Bloom · Cool Break · drain | A bronze medal in Moonpool Snooker |
| 048 | Rose | `rose` | Crimson curls like rose buds, a pink tailcoat with a rose, a cue spun like a baton, a wink | `#D9234F` / `#F7D9BC` / `#FF7AA8` | A showstopper at the table | Bloom · Rose Spin · echo | A gold medal in Moonpool Snooker |
| 049 | Skippa | `skippa` | Caramel curls, a purple bucket hat, lime headphones, a blue hoodie, purple knee pads, a purple star skateboard | `#C08040` / `#5A3A2A` / `#A040E0` | Kickflips between every game | Spark · Kickflip · stun | Silver rank in the Sport district |
| 050 | Gale | `gale` | Grey-and-cream wool, a yellow bike helmet, orange goggles, an orange jersey with knee guards, a red mountain bike | `#E8E6E0` / `#F7D9BC` / `#FF8A1F` | Downhill, no brakes, big grin | Mist · Downhill Gale · slow | Gold rank in the Sport district |

## Racing & workshop · 051–060

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 051 | Axle | `axle` | A burly ram with big bronze horns, a grey beard and a brown handlebar moustache, a red cap on backwards, an olive mechanic's jumpsuit with a red rag and a spanner in its pocket, a chrome wheel | `#B8B2AA` / `#F3D2B8` / `#A0602E` | The garage's gruff, kind old hand | Bloom · Torque Wrench · shield | Owning a street car besides the free Merino |
| 052 | Vinyl | `vinyl` | Lilac wool with lilac-and-mint curls on top, see-through pink safety goggles over her eyes, three small hoops in one ear, paint-splashed teal overalls over a checkered tee, a sheet of holographic wrap off its roll | `#E6C8F2` / `#F7D9BC` / `#FF4FB8` | Paints anything that stands still | Bloom · Holo Wrap · echo | Buying a part for your rocket in the shop |
| 053 | Drift | `drift` | Purple curls with a white streak, small horns, a purple checkered racing jacket, in a lilac drift car smoking its tyres | `#4A2A7A` / `#F3D2C4` / `#E8E0F0` | Corners sideways on purpose | Spark · Handbrake Turn · slow | A bronze medal in Fleece Speed |
| 054 | Piston | `piston` | Cream wool with brown cow spots, a leather aviator cap with gold goggles, a red scarf, driving a green rally truck | `#FFF4E6` / `#F7D9BC` / `#7A4A2A` | Happiest in the mud | Bloom · Mud Slinger · slow | A bronze medal in Rocket Circuit |
| 055 | Vesper | `vesper` | Crimson waves and one long crimson plait over brown fleece, a black racing suit with gold laurels, a gold trophy held high, confetti | `#B8203A` / `#6B4A3A` / `#F2C640` | Wins, and makes it look easy | Spark · Victory Lap · burst | A gold medal in Fleece Speed |
| 056 | Wooldart | `wooldart` | Golden curls from head to hoof, a dark face, a white racing helmet with gold wings and an orange visor, riding a yellow jet dart | `#FFD23F` / `#3A2A2E` / `#F2F2F2` | Faster than a shadow | Spark · Afterburner · burst | A gold medal in Rocket Circuit |
| 057 | Manta | `manta` | Magenta wool, silver horns, a white muzzle in a dark mask, flight goggles pushed up, a black-and-magenta wingsuit with glowing seams | `#D63F9A` / `#2E2230` / `#222028` | Glides where others fall | Mist · Wingsuit Dive · stun | A gold medal in Comet Wing |
| 058 | Halo | `halo` | Cream curls, a gold visor, a white flight suit, a glowing halo ring around the waist | `#FFF4DE` / `#F7D9BC` / `#F2C640` | Calm, precise, always on time | Mist · Halo Ring · shield | A bronze medal in Sky Mail |
| 059 | Rivet | `rivet` | Auburn wool with dark curls on top, curled cream horns, a blue welding mask pushed up, navy overalls with a leather tool apron, a turbine engine on a red toolbox | `#B85A30` / `#F3CFA8` / `#C8C0B0` | Can fix anything with a grin and a spanner | Spark · Spot Weld · stun | Raising any vehicle part to rank 3 |
| 060 | Tachyon | `tachyon` | A cyber sheep: glowing blue circuit wool, a navy face, green eyes, dark horns with lit tips, robotic legs, a trail of pixels | `#3FA8FF` / `#1E2A6A` / `#C8D8F0` | Arrives before it leaves | Spark · Lightspeed · burst | A gold medal in Ring Rally |

## Wild Flock · 061–070

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 061 | Sporeling | `sporeling` | Moss-green curls under a big red toadstool cap with white spots, freckles, little mushrooms in the fleece, a fern | `#9CC84A` / `#F7D9BC` / `#E8383C` | Shy, then suddenly everywhere | Bloom · Spore Puff · drain | Catching it in Wild Flock, on the new Fernlight Hollow trail |
| 062 | Puddle | `puddle` | Lilac-and-blue rain curls, a lily-pad hat, a mint muzzle, teary blue eyes, a yellow umbrella, a striped raindrop tail, falling drops | `#B8A8F0` / `#F7D9BC` / `#FFD23F` | Cries at sad songs and happy ones | Mist · Drizzle · slow | Catching it in Wild Flock, on the new Tidewind Cove trail |
| 063 | Bramble | `bramble` | Cream fleece over a round pinecone back of brown scales, a brown face with a cream patch by one eye, twig antlers with two autumn leaves, a star pendant, acorns | `#8A5A34` / `#6B4A36` / `#C89A5A` | Prickly outside, cosy inside | Bloom · Pinecone Roll · shield | Catching it in Wild Flock, on the new Fernlight Hollow trail |
| 064 | Gloam | `gloam` | Midnight-blue curls with yellow moons and stars, a cream ruff, pale green luna-moth wings with long tails, feathery antennae, holding a glowing star | `#2A2E6A` / `#F7D9BC` / `#CFF2B0` | Only comes out at dusk | Mist · Moth Glow · stun | Catching it in Wild Flock, on the new Fernlight Hollow trail |
| 065 | Dune | `dune` | Sand-gold curls in swirls, striped spiral ram horns like shells, green eyes, a turquoise star gem, a swirl of desert sand | `#E8C07A` / `#F3CFA8` / `#A0603A` | Restless as the wind on the dunes | Spark · Sandstorm · slow | Catching it in Wild Flock, on the new Tidewind Cove trail |
| 066 | Nori | `nori` | Cloud-white curls, a navy mask round a white muzzle with gold star freckles, seaweed sprouts on the head and a kelp belt, sea-blue eyes, hugging a smiling starfish, bubbles | `#F4F8FF` / `#F7D9BC` / `#3FA84A` | Best friends with every starfish | Mist · Tide Hug · drain | Catching it in Wild Flock, on the new Tidewind Cove trail |
| 067 | Opaline | `opaline` | Iridescent pearl curls in pastel tints, pearl spiral horns, violet eyes with long lashes, a ruffled collar and strings of pearls with a pink star, an opal shell open behind her | `#F6D8E8` / `#F7D9BC` / `#F2E6F8` | Shimmers with every laugh | Mist · Pearl Shine · shield | Catching it in Wild Flock, on the new Tidewind Cove trail |
| 068 | Cumulus | `cumulus` | A storm-cloud sheep: fog-grey wool under a dark thundercloud, a dark face with one eye shut and red cheeks blowing a gust, a whirlwind where the legs would be, autumn leaves | `#A8A0B8` / `#6A6278` / `#E8E8F0` | Moody, gusty, secretly soft | Mist · Gust · slow | Catching it in Wild Flock, on the new Tidewind Cove trail |
| 069 | Crackle | `crackle` | A baby dragon-sheep: bright green curls with a leaf crest, little mint horns, a piece of eggshell for a hat, two small fangs, orange wings, a long curled tail with a gold tip, hatching from a speckled egg | `#5AB83A` / `#F7D9BC` / `#FF8A2A` | Tiny roar, huge heart | Spark · Hatchling Roar · burst | Catching it in Wild Flock, on the new Fernlight Hollow trail |
| 070 | Flicker | `flicker` | Glowing yellow curls, a dark face and limbs, green eyes, firefly wings, star antennae, a glowing lantern tail, a trail of lights | `#FFE04A` / `#2E2A3A` / `#FFF2A0` | Lights the way home | Spark · Firefly Trail · echo | Catching it in Wild Flock, on the new Fernlight Hollow trail |

## Heroes & adventurers · 071–080

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 071 | Kiri | `kiri` | Storm-grey wool with a white swept mane, dark ram horns, stern green eyes, red cheek marks, a teal mask and long scarf, navy trousers tied with a knotted rope, a cloud of mist and autumn leaves | `#8A8494` / `#5A5262` / `#3A3440` | Gone before you blink | Mist · Mist Veil · shield | A bronze medal in Wild Flock |
| 072 | Tsubaki | `tsubaki` | Pink curls in two big buns tied with camellia bows, red eyes with long lashes, two red folding fans, a wine-red dress with gold peonies and a pink sash, falling petals | `#FFB0C8` / `#F7D9BC` / `#D8203A` | Dances through every fight | Bloom · Camellia Fan · echo | Silver rank in the Story district |
| 073 | Sumi | `sumi` | White wool with black ink patches, dark ram horns, an ink mark on one cheek, two small fangs, a navy kimono with white waves and a gold sash, a giant calligraphy brush, a sweeping stroke of ink | `#F4F2EE` / `#F7D9BC` / `#2A2228` | Writes legends with one stroke | Mist · Ink Stroke · stun | A bronze medal in Comet Capers |
| 074 | Ryoku | `ryoku` | A mane of olive-green curls, woolly white brows, small horns and two fangs, a green jacket with knotted buttons, white trousers, a red rope belt, wrapped forearms and ankles, a jade swirl round one hoof | `#6A8A2A` / `#F3CFA8` / `#3FD77A` | All spring and no stop | Bloom · Jade Kick · burst | A gold medal in Wild Flock |
| 075 | Lotus | `lotus` | Cream curls in a topknot tied with red cord, a pearl on the brow, a lilac face with eyes closed, big jade prayer beads, an orange robe with a red drape, a glowing orb over each hoof, seated on a pink lotus | `#FFF4E6` / `#B8A0D8` / `#FF8AB8` | Calm as still water | Bloom · Calm Bloom · drain | Growing your island to stage 8 of 10 |
| 076 | Orion | `orion` | Storm-grey wool with a white mane, black bull horns, bright blue eyes, a navy gi edged in silver with a purple sash, silver bracers with stars, holding a swirling galaxy overhead | `#6A6278` / `#F3D2C4` / `#1E1830` | Trains among the stars | Spark · Galaxy Fist · burst | A gold medal in Comet Chase |
| 077 | Fernwick | `fernwick` | Cream curls, a ranger hat with a buckle, a feather and two leafy sprigs, green eyes and freckles, a green cape with a leaf clasp, a gold compass, a satchel of scrolls, a treasure map | `#FFF0D4` / `#F7D9BC` / `#6A8A2A` | Never met a path worth skipping | Bloom · Trailblazer · echo | A bronze medal in Lyra's Lantern |
| 078 | Iona | `iona` | Pink curls with pink ridged ram horns, a brown face, blue eyes, silver-and-blue armour with fleurs-de-lis, a red cape, a round blue shield with a white lily | `#FFC8D8` / `#6B4A3A` / `#E89AB0` | Stands between friends and any storm | Mist · Lily Guard · shield | A gold medal in Comet Capers |
| 079 | Morel | `morel` | A lilac old wizard: a long white beard and curled moustache, bushy brows, round gold spectacles, a bent purple hat with moons, a gem and tassels, a purple robe with moons, an open spellbook, a glowing moth | `#C8A8F0` / `#F7D9BC` / `#F2C640` | Knows a spell for everything, remembers half | Mist · Page Turner · echo | A gold medal in Lyra's Lantern |
| 080 | Zephyr | `zephyr` | Cream wool with brown patches, a white mane with a leaf tucked behind one ear, freckles, an orange vest, a green scarf, gliding under a big leaf beaded with dew | `#FFF0DC` / `#F7D9BC` / `#3FA84A` | Goes wherever the breeze goes | Mist · Leaf Glide · slow | A bronze medal in Comet Wing |

## Candy & music · 081–090

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 081 | Taffy | `taffy` | Pink candy-floss curls with two swirl lollipops and wrapped sweets, pink-and-white candy-cane ram horns, pink sparkling eyes with lashes, freckles, mint overalls with peppermint buttons, stretching a ribbon of striped taffy | `#FFB0D0` / `#F7D9BC` / `#FFD23F` | Sticky-sweet and bouncy | Bloom · Taffy Stretch · slow | Bronze rank in the Speed district |
| 082 | Sorbet | `sorbet` | Ice-cream wool in three scoops, lemon curls on the head, strawberry shoulders and a pistachio body, a waffle-cone hat on dripping icing with sprinkles, happy closed eyes, a cherry earring, a striped bow tie, a cherry-topped sundae with wafers | `#FFE680` / `#F7D9BC` / `#FF6A88` | Melts hearts, never the sundae | Mist · Brain Freeze · stun | Bronze rank in the Sport district |
| 083 | Mac | `mac` | Ginger curls with a long forelock, a yellow cap worn backwards, bold brows, a blue scarf streaming in the wind, a cream bomber jacket with red ribbing, one hoof pointing ahead, surfing on a giant red macaron with two small ones flying | `#E8963A` / `#F7D9BC` / `#FF4A5A` | Rides anything that rolls | Bloom · Macaron Bounce · echo | Bronze rank in the Sky district |
| 084 | Truffle | `truffle` | Chocolate curls, caramel-striped ram horns, a curled handlebar moustache, a tall chef's hat, double-breasted whites with chocolate buttons, a pink neckerchief, a whisk trailing a ribbon of chocolate, a copper bowl of molten chocolate | `#7A4A2E` / `#F3CFA8` / `#E8C890` | A perfectionist with a sweet tooth | Bloom · Ganache Swirl · drain | Bronze rank in the Story district |
| 085 | Boba | `boba` | Cream curls dotted with tapioca pearls, a leaf sprout on top, big sparkling brown eyes with lashes, brown ears, standing in a cup of taro bubble tea with cream swirls, a fat orange straw, splashes of tea | `#FFF0D8` / `#F7D9BC` / `#B890E0` | Pops up when you least expect it | Mist · Pearl Pop · stun | A bronze medal in Trick shots |
| 086 | Pogo | `pogo` | A red curly mop with a tuft on top, a brown face with a cream muzzle, laughing closed eyes, two front teeth, ears standing up, a teal-and-white striped headband, a yellow tracksuit with a teal chest panel, a white bolt and striped sleeves, bouncing on a pogo stick | `#E8282E` / `#6B4A36` / `#3FC8C0` | Cannot sit still, will not sit still | Spark · Pogo Bounce · stun | Silver rank in the Speed district |
| 087 | Tempo | `tempo` | Lilac curls swept to one side with a hot-pink streak, eyes squeezed shut, tongue out, orange headphones with teal rings, a purple bomber jacket, one hoof on the headphones and one scratching a teal DJ deck with neon pads, music notes | `#C8A0F0` / `#F7D9BC` / `#FF8A2A` | Keeps the whole island dancing | Spark · Bass Drop · stun | Silver rank in the Sky district |
| 088 | Riff | `riff` | Cream wool with a tall hot-pink mohawk, silver ridged ram horns, a brown face with laughing closed eyes, silver ear rings, a studded black vest, a lime flying-V guitar | `#FFF0E6` / `#6B4A3A` / `#9A9AA8` | Turns every lap into an encore | Spark · Power Chord · burst | Gold rank in the Speed district |
| 089 | Aria | `aria` | Golden curls with a side lock and a purple orchid, a brown face with lilac eyelids and long lashes, pearl earrings and two strands of pearls, a magenta sequinned gown with a lilac sash, a vintage microphone on its stand, golden notes | `#F2D07A` / `#6B4A3A` / `#E0B0F0` | Sings the stars awake | Mist · High Note · echo | Gold rank in the Story district |
| 090 | Tambor | `tambor` | Cream curls, a brown face with gold star freckles, big brown eyes, a teal shako with a black peak, gold cord and a rainbow plume, a red marching-band jacket with gold epaulettes and white straps, a red snare drum with gold ropes, two drumsticks, confetti | `#FFF0DC` / `#6B4A3A` / `#F2C640` | Leads every parade | Spark · Drumroll · stun | Gold rank in the Sky district |

## Islanders & cosmic legends · 091–100

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 091 | Postie | `postie` | Cream curls under a navy postal cap with a leather band and gold wings, a wink, freckles, a navy jacket with gold buttons and yellow piping, a yellow fringed scarf streaming behind, a red mailbag of stamped letters, a love letter sealed with a heart held out in one hoof, riding a paper plane | `#FFF0DC` / `#F7D9BC` / `#FFD23F` | Never loses a letter | Mist · Special Delivery · echo | A gold medal in Sky Mail |
| 092 | Captain Brine | `brine` | A pirate ram: cream curls, brown ridged horns, a navy tricorn bound in gold with a red plume, an eye patch, a laugh with a gold tooth, a mint beard in a long braid with red beads, a red coat with gold buttons over a navy-striped shirt, a brass spyglass, a treasure chest of gold and gems | `#FFF4E6` / `#F7D9BC` / `#A0603A` | Loud, generous and terrible at maps | Mist · Broadside · burst | A gold medal in Trick shots |
| 093 | Azulejo | `azulejo` | Cream curls painted with blue tile flowers, a red carnation, a golden face with happy closed eyes, a white dress painted with blue tile flowers and a blue wave at the hem, a black lace shawl with gold flowers and a long fringe, a red sash with a bow, playing a Portuguese guitar among falling petals | `#FFF4E6` / `#F0B93A` / `#2A5AC8` | Sings fado to the sea | Bloom · Fado · echo | Growing your island to stage 7 of 10 |
| 094 | Kepler | `kepler` | Cream curls, big amber eyes behind round gold glasses, brown-tipped ears, a mouth open in wonder, a sky-blue scarf, a navy capelet edged in gold and worked with gold constellations, a starry bow tie, one hoof up at what he sees through a brass telescope on a wooden tripod | `#FFF0D4` / `#F7D9BC` / `#C8963A` | Has named a star after every friend | Mist · Star Chart · echo | A bronze medal in Comet Chase |
| 095 | Orbit | `orbit` | A robot sheep: cream curls round a black screen face with green pixel eyes and a smile, yellow metal ears, a spring antenna with a red ball, a white egg-shaped body with a yellow ring, a leather tool belt, bellows arms and legs, a gripper hand, a horseshoe-magnet hand pulling a nut, thruster hooves with blue flames | `#FFF4E6` / `#2A2E3A` / `#FFC830` | Built to help, loves to beep | Spark · Magnet Pull · drain | A bronze medal in Ring Rally |
| 096 | Urze | `urze` | A natural ewe: long creamy fleece hanging in shaggy locks, short horns swept back, amber eyes with lashes, a woven heather-red collar with white diamonds, a brass bell and a sprig of heather, tufts of heather at her hooves | `#E8DCC8` / `#D8CCBC` / `#C8B08A` | Knows every hill by heart | Bloom · Heather Hill · shield | Growing your island to stage 3 of 10 |
| 097 | Bram | `bram` | A natural Jacob sheep: cream wool with dark brown patches, four dark ridged horns, two standing tall and two curling at the sides, a black face with a white blaze and muzzle, amber eyes, a green leather collar with a brass compass medallion | `#F0E6D8` / `#2A2228` / `#4A3A30` | Four horns, zero worries | Bloom · Four Horns · stun | Growing your island to stage 6 of 10 |
| 098 | Saffron | `saffron` | A natural lamb: ginger ringlets, white socks, a white blaze and muzzle, big brown eyes, ears pricked up, a blue bandana with a patchwork bib of gingham and flowers and a white star, caught mid-leap over crocuses with a butterfly | `#B8703A` / `#C88A5A` / `#4A80D8` | Leaps first, looks later | Bloom · Spring Leap · burst | Growing your island to stage 4 of 10 |
| 099 | Onyx | `onyx` | A natural black ram: thick black wool with a shaggy mane, big dark ridged horns curling right round, half-lidded amber eyes, a grey muzzle, a gold silk scarf knotted at the shoulder with two tassels, its long end flying behind like a cape | `#241E22` / `#1E1A1E` / `#3A2E28` | Quiet strength, gold at heart | Spark · Obsidian Charge · burst | Growing your island to stage 9 of 10 |
| 100 | Astral Crown | `astral` | A cosmic queen: galaxy curls running from teal and blue through violet to pink and orange, strewn with stars, a dark indigo face with star freckles, a brow star and big blue eyes, pearl ram horns ringed in gold, a gold crown with a shining star in a halo, a gold heart breastplate with a teal gem, a purple starry cape lined in indigo, three planets in orbit | `#8FD8FF` / `#1E1A4A` / `#F2C640` | The flock's guiding star | Mist · Galaxy Crown · shield | Growing your island to stage 10 of 10 |

## Lowfold · 101

Sheep Devil is not from the concept zip: Fred asked for him on 16 December 2026 as the villain of Lowfold's story,
The Wool Run, and as a new name on the full character list. His look is the city's own figure of him.

| # | Name | ID | Look (traits to keep in every art style) | Colours | Personality | Battle move | Earned by |
|---|---|---|---|---|---|---|---|
| 101 | Sheep Devil | `devil` | A wool baron: crimson curls, a dark face, yellow eyes under mean brows, tall black horns hooked at the tip, a black goatee beard, a black cape with a high collar, a gold chain and bobbin medallion, an arrow tail | `#B3202A` / `#2A1418` / `#15111A` | The wool baron of Brimstone Mill: all bluster and small print, and not half as bad as his name | Spark · Small Print · drain | Any medal in Devil's Due, the last job of The Wool Run in Lowfold |

## How they are earned

- **Medals (42).** Every game but the practice table opens three pilots, one for each medal tier.
- **District ranks (13).** Bronze, Silver and Gold rank in the Speed, Sport, Sky and Story districts, and
  Bronze in Moonpool (WallSheep).
- **Island growth (9).** One pilot for every growth stage from 2 to 10.
- **Wild Flock (10).** The ten new Wild Flock sheep are caught, like the first twelve, on two new trails.
- **Milestones (6).** The first launch, the Aureus gate, gold in every district, a second street car, a
  rocket part from the shop, and a vehicle part at rank 3.
- **Lowfold's story (1).** Sheep Devil joins once he has been caught: any medal in Devil's Due, the last job
  of The Wool Run. His is the one rule that names a single event of a game, not the whole game.

Every rule reads something that only grows (medal tiers, island stage, owned parts and cars, set-once flags),
so an earned pilot never locks again. WallSheep opens with Moonpool's Bronze rank rather than by opening the
WallSheep market district: opening the market stays a free choice with nothing to win. Vinyl opens with a
rocket part rather than a repaint, because paint is free and can be set back.

Aureus keeps the 1,000,000 $YHWH gate, as Fred decided for the Aureus sheep; every other pilot is earned by playing
and none is sold. Wardrobe groups follow the gallery: Starters, Wild Flock (twelve plus ten), then the six new groups.

## Notes

- Sheep Devil (101) has a model and a portrait in all four universes. The house's is built in Blender like
  the gallery's pilots (`art/fleecefall/sheep/lowfold.py`), in the look the three art universes share: crimson
  curls, a dark face with a smirk, yellow eyes with slit pupils, tall black horns hooked at a round tip, a
  black goatee, a black cape with gold piping and a high collar, a gold chain with a bobbin of his own red
  wool, a rolled contract in one hoof and a whip tail with an arrowhead. His tail is a part of its own in the
  game model, so it swishes at rest and flicks at a run as it does in the art universes; the rocket pack sits
  on his cape; and Lowfold draws the same model at Brimstone Mill and at the wheel of his van. While the model
  downloads he is the placeholder sheep in his own pieces (`devilParts` in `fleecefall/src/models.js`), tail
  and all, so he is never a plain sheep.
- `nova` is Supernova's ID, so the new Nova is `streak`. Nova and Supernova are close; a new display name is easy.
- `candy` is free in the catalog: an early Candy Sheep was modelled for the starters but never shipped
  (BeetjiceeSheep took the slot), so the new Candy Sheep builds on it.
- `manta`, `halo` and `orbit` are also vehicle or class names in the garage. Pilot and vehicle IDs live in
  separate lists, so they do not clash.
- The art arrived in batches of ten by gallery group (`art/fleecefall/sheep/gallery.py`, then one file per
  batch: `gallery_b2.py` to `gallery_b8.py`). Batch 1, pilots 021 to 030 (RocketSheep to Mochi), batch 2,
  pilots 031 to 040 (Blaze to Pip), batch 3, pilots 041 to 050 (Mare to Gale), batch 4, pilots 051 to 060
  (Axle to Tachyon), batch 5, pilots 061 to 070 (Sporeling to Flicker, the ten new Wild Flock sheep),
  batch 6, pilots 071 to 080 (Kiri to Zephyr, the heroes and adventurers), batch 7, pilots 081 to 090
  (Taffy to Tambor, the sweet shop and the band), and batch 8, pilots 091 to 100 (Postie to Astral Crown,
  the islanders and the cosmic legends), have all landed: each is a Blender model with its phone version
  and a wardrobe portrait. Sheep Devil (101) came on his own after batch 6 (`lowfold.py`). So all hundred
  of the gallery, and Sheep Devil, now have a model of their own; the simple placeholder sheep in a
  pilot's colours shows only while its model downloads.
- In Blender, Nova (029) is named Streak, so it never mixes with the Wild Flock's Supernova (`nova`); Crown of
  Lyra, Cinder Regent and The Night Weaver are Lyra, Cinder and Weaver, and WallSheep is Wallsheep.
- Some pieces stay in the stills and out of the game models, where they would hide the jetpack or only work
  standing still: Blaze's speed hull, Crown of Lyra's sea spray, Rimewing's aurora and Kumo's paper cranes;
  and from the island sports flock, Mare's and Toru's surfboards and Mare's wave, Slush's snowboard and rail,
  Solstice's ice trail, Clementine's clay dust, the pool balls round Mint and Rose, Skippa's skateboard and
  Gale's mountain bike; and from the racing and workshop flock, Axle's wheel, Vinyl's paint drops, Vesper's
  confetti and Tachyon's trail of pixels; and from the new Wild Flock, Sporeling's fern, Puddle's falling
  raindrops, Bramble's acorns, Dune's swirl of sand, Nori's bubbles, Opaline's opal shell, Cumulus's gust and
  leaves, Crackle's egg and Flicker's trail of lights; and from the heroes and adventurers, Kiri's mist and
  leaves, Tsubaki's petals, Sumi's stroke of ink, Ryoku's jade swirl, Lotus's orbs, lotus and petals, Orion's
  galaxy, Fernwick's and Zephyr's blown leaves, and Morel's moth and flying page; and from the sweet shop
  and the band, Sorbet's puff tail, Mac's macarons and their crumbs, Truffle's ribbon of chocolate, Boba's
  splashes of tea, Pogo's pogo stick, Tempo's and Aria's music notes, the foot of Aria's microphone stand and
  Tambor's confetti; and from the islanders and the cosmic legends, Postie's paper plane, Captain Brine's
  treasure chest, Azulejo's falling petals, Kepler's telescope and its tripod, the nut flying to Orbit's
  magnet and the flames of his thrusters, the heather at Urze's hooves, Saffron's crocuses and butterfly,
  and Astral Crown's planets and their orbits. In the game they keep what they hold and wear: rackets,
  cues, skates, helmets, Vinyl's holographic wrap, Vesper's trophy, Rivet's spanner, Puddle's umbrella,
  Gloam's star, Nori's starfish, Tsubaki's fans, Sumi's brush, Fernwick's map, Iona's shield, Morel's
  spellbook, Zephyr's leaf glider, Taffy's ribbon of taffy, Sorbet's sundae, Truffle's whisk and bowl,
  Boba's cup and straw, Tempo's deck, Riff's guitar, Aria's microphone, Tambor's drum and sticks, Postie's
  mailbag and love letter, Captain Brine's spyglass, Azulejo's guitar, Orbit's magnet and tool belt, and
  the sprig of heather in Urze's collar.
- The racing flock's vehicles are not modelled yet: Drift's car, Piston's rally truck, Wooldart's jet dart and
  Rivet's turbine on its toolbox. Drift holds her steering wheel and Rivet her spanner instead.
- Toru's portrait shows him standing with his board rather than mid-wipeout, and Rose's fleece is cream under
  her tailcoat so her crimson rose curls stand out, as in her reference art.
- Three of the racing flock follow their reference art where it shows more than three colours can say:
  Vinyl's face is lilac pink like her fleece, Vesper's fleece is brown under her crimson hair and her face is
  peach, and Rivet's face is a warm rust tan. Vinyl's lilac, Wooldart's gold and Manta's magenta are a step
  deeper in Blender than in their colour rows, so they hold their colour in the portraits' pale light. The
  colour rows, which the game reads, are unchanged.
- Vinyl's goggles are the one lens in the flock you can see through, since they sit over her eyes, and
  Tachyon's fleece shines like glass in the game: both are written into the style guide.
- Four of the new Wild Flock follow their reference art where it shows more than three colours can say:
  Bramble's fleece is cream (his brown is the pinecone on his back), Nori's face is a navy mask round a white
  muzzle, Cumulus's face is a darker, warmer storm grey, and Dune's face is a deeper sand. The colour rows,
  which the game reads, are unchanged.
- Each of the new Wild Flock wears a star somewhere, the flock's mark: a badge, a pendant, a brooch, a gem,
  freckles, antennae, or one held in the hooves.
- Cumulus has no legs: a whirlwind carries him, with his hooves riding round in it, and in the game its tip
  rests on the ground like any pilot's hooves. His thundercloud rides on his head, which makes him the tallest
  pilot. Crackle has hatched in the game and keeps a piece of his shell as a hat; his portrait shows him still
  in the egg. Opaline's fleece shines like pearl in the game (the glossy fleece the style guide describes), and
  Flicker's glows a little in his portrait, where the stage's pink light would turn his yellow tan.
- Three of the heroes stand where their reference art shows them in the air: Ryoku is on guard rather than
  mid-kick, with the jade swirl round one hoof; Morel holds his spellbook open in one hoof rather than riding
  it, so he keeps it in the game; and Lotus sits on the lotus in the portrait only. Orion's puff tail stays in
  his portrait too: it sits where the jetpack goes.
- Five of the heroes follow their reference art where it shows more than three colours can say: Sumi's white
  fleece carries black ink patches, Ryoku's face is a golden tan, Orion's face is the fleece's grey round a
  pale muzzle, Iona's horns are a deeper pink than her curls, and Zephyr's cream fleece and face carry brown
  patches. The colour rows, which the game reads, are unchanged.
- From batch 6 on a pilot can carry two sets of colours for its deep parts: the deep ones of its portrait and
  lighter game colours. The portraits are lit bright and soft, and the game's film look darkens a deep colour
  to near black, so Sumi's navy kimono, Morel's purple robe and the dark faces of Kiri, Lotus and Iona are a
  step lighter in the game models than in the portraits (the style guide's lighting section has the rule).
- Two of the sweet shop ride their set pieces in the portraits only: Mac surfs a giant macaron and Pogo
  bounces on a pogo stick, and both stand on their own hooves in the game. Boba stays in the cup of bubble
  tea in the game too, straw and all: the cup is worn round the middle, with the legs out through its base.
  Sorbet's puff tail stays in the portrait: it sits where the jetpack goes.
- Six of the sweet shop and the band follow their reference art where it shows more than three colours can
  say: Sorbet's fleece is three scoops (lemon curls on the head, strawberry shoulders, a pistachio body),
  Boba's ears are brown, Pogo's brown face has a cream muzzle, Tempo's lilac curls carry a hot-pink streak,
  Riff's mohawk is hot pink over cream wool, and Aria's hair is a deeper gold than her fleece. Pale fleeces
  run a little deeper in Blender than in their colour rows, so they hold their colour in the portraits' pale
  light. The colour rows, which the game reads, are unchanged.
- The four brown faces (Pogo, Riff, Aria, Tambor) are deeper and warmer in the portraits than their colour
  rows, which the stage's bright light would wash out to grey. In the game models they are a step lighter
  than in the portraits, like batch 6's dark faces, and so are Truffle's cocoa fleece, Tempo's purple
  jacket, Riff's black vest, Aria's gown and orchid, and Tambor's red jacket, teal shako and drum.
- A pilot can also be built a little differently for the game than for its portrait, where slimming would
  spoil a small part: Pogo's cream muzzle is a thin part of its own in the game model (a slimmed face cannot
  hold the edge between two colours), Aria's pearls and Truffle's coat buttons are built with fewer faces and
  kept whole, and Taffy's swirl lollipops and wrapped sweets are built lighter so her phone version stays
  within its budget.
- Three of the islanders are in the air in their portraits only: Postie rides a paper plane, Orbit hovers
  on his thrusters and Saffron is caught mid-leap, and all three stand on their own hooves in the game.
  Kepler's telescope stays in his portrait, so in the game he simply throws up his hooves in wonder.
- Six of the last ten follow their reference art where it shows more than three colours can say: Azulejo's
  cream curls are painted with blue tile flowers like her dress, Bram's black face carries a white blaze
  and muzzle and his cream wool dark brown patches, Saffron has white socks, a white blaze and a white
  muzzle, Onyx's muzzle is grey, and Astral Crown wears her sky blue only on the crown of her head: her
  fleece is cream, her hair runs through the galaxy's colours, and her horns are pearl ringed in gold, the
  gold of her colour row. Orbit has no eyes of his own: his face is a screen, and its green pixels are his
  eyes and smile. Azulejo's face is golden in her reference art, and her colour row now says so (it had
  the flock's peach); the other colour rows, which the game reads, are unchanged.
- The four natural breeds of this batch (Urze, Bram, Saffron, Onyx) keep truer proportions, like Flint and
  Pip before them: a plain muzzle with no teeth (closed on the three grown sheep; Saffron, the lamb,
  laughs), smaller eyes, horns and coats as the breed wears them (Urze's long locks, Bram's four horns and
  patches, Saffron's white socks, Onyx's mane), and a collar, a bandana or a scarf as their one piece of
  dress.
- The deep colours of this batch are a step lighter in the game models than in the portraits, like batch
  6's and 7's: Bram's black face, dark patches and horns, Saffron's ginger wool and face, all of Onyx
  (wool, face, horns, and a scarf of a lighter gold that is plain silk, not the portrait's metal thread),
  and Astral Crown's indigo face, galaxy hair and cape. Azulejo's golden face, her cheek marks and the top
  of her guitar are deeper in her portrait too, where the stage's bright light would bleach them to pale
  butter; the game keeps the gold of her colour row.
- Nine of this batch are also built a little differently for the game, where slimming would spoil them or
  they would weigh too much: Urze's long fleece has fewer, fatter locks, kept whole; Astral Crown's galaxy
  hair is made of fewer, larger curls and her stars of fewer faces; the woolliest (Urze, Bram, Saffron,
  Onyx, Astral Crown) have fewer, larger curls on the body, which slim to cleaner shapes; the muzzles of
  Bram, Saffron and Onyx and the blazes of Bram and Saffron are thin parts of their own, like Pogo's; the
  tile paint on Azulejo's curls and dress and the gold flowers of her shawl are drawn with fewer faces;
  and three kinds of small part are made of a few pieces of few faces and kept whole, like Truffle's
  buttons: the gold buttons of Postie's jacket and Captain Brine's coat, the fringes of Postie's and
  Kepler's scarves, and Urze's sprig of heather, which is also a lighter purple in the game. Urze and
  Astral Crown, who are made of many small pieces that the phone version cannot slim, are exported at
  15,200 and 15,500 triangles so that their phone versions stay within budget.
- Pip (040) is the youngest and the smallest: he flies at 0.88 of the others' size.

![Gallery batch 1, pilots 021 to 030: the game models in three.js and their Blender portraits](style/pilots-batch-1.jpg)

![Gallery batch 2, pilots 031 to 040: the game models in three.js and their Blender portraits](style/pilots-batch-2.jpg)

![Gallery batch 3, pilots 041 to 050: the game models in three.js and their Blender portraits](style/pilots-batch-3.jpg)

![Gallery batch 4, pilots 051 to 060: the game models in three.js and their Blender portraits](style/pilots-batch-4.jpg)

![Gallery batch 5, pilots 061 to 070: the game models in three.js and their Blender portraits](style/pilots-batch-5.jpg)

![Gallery batch 6, pilots 071 to 080: the game models under the game's own light and their Blender portraits](style/pilots-batch-6.jpg)

![Gallery batch 7, pilots 081 to 090: the game models under the game's own light and their Blender portraits](style/pilots-batch-7.jpg)

![Gallery batch 8, pilots 091 to 100: the game models under the game's own light and their Blender portraits](style/pilots-batch-8.jpg)

![Sheep Devil, pilot 101: his Blender portrait, four sides of the model, and the game model in the game itself: worn on the home island from the front and from the back with the rocket pack on his cape, at Brimstone Mill in Lowfold, and at the wheel of his van in Devil's Due](style/pilot-sheep-devil.jpg)
