// Holiday Edition question packs. All questions are original; point values are made up.
// Format: [prompt, [[answer, points, ...alternate wordings], ...]]
import { makeSet } from './starterQuestions.js';

const CHRISTMAS = [
  ['Name something kids leave out for Santa.', [['Cookies', 52, 'cookie'], ['Milk', 24], ['Carrots', 10, 'carrot', 'reindeer food'], ['A Letter', 6, 'letter', 'note', 'list'], ['Hot Cocoa', 3, 'cocoa', 'hot chocolate']]],
  ['Name one of Santa\'s reindeer.', [['Rudolph', 36], ['Dasher', 14], ['Comet', 10], ['Prancer', 9], ['Dancer', 8], ['Blitzen', 7], ['Donner', 6], ['Cupid', 4]]],
  ['Name a Christmas movie or TV special.', [['Home Alone', 30], ['Elf', 22], ['A Christmas Story', 14], ['It\'s a Wonderful Life', 10, 'wonderful life'], ['The Grinch', 9, 'grinch', 'how the grinch stole christmas'], ['Miracle on 34th Street', 6, 'miracle'], ['The Polar Express', 5, 'polar express']]],
  ['Name something people put on top of a Christmas tree.', [['Star', 56], ['Angel', 28], ['Bow', 6, 'ribbon'], ['Snowflake', 4], ['The Cat', 2, 'cat']]],
  ['Name a kind of Christmas cookie.', [['Sugar Cookie', 30, 'sugar', 'cutout'], ['Gingerbread', 26, 'gingerbread man'], ['Snickerdoodle', 10], ['Shortbread', 9], ['Peanut Butter Blossom', 8, 'blossom', 'kiss cookie'], ['Thumbprint', 7], ['Spritz', 5]]],
  ['Name something that can go wrong on Christmas morning.', [['No Batteries', 26, 'batteries', 'batteries not included'], ['Kids Up Too Early', 22, 'early', 'woke up early'], ['Burnt Breakfast', 14, 'burnt', 'burned food'], ['A Toy Breaks', 12, 'broken toy', 'broke'], ['Wrong Size', 10, 'doesn\'t fit'], ['Dog Eats the Wrapping', 6, 'dog', 'pet'], ['Power Outage', 4, 'power']]],
  ['Name something people do on Christmas Eve.', [['Go to Church', 26, 'church', 'mass', 'service', 'midnight mass'], ['Open One Present', 20, 'open a gift', 'presents'], ['Wrap Gifts', 16, 'wrap presents', 'wrapping'], ['Watch a Movie', 12, 'movie'], ['Track Santa', 9, 'santa tracker'], ['Bake Cookies', 8, 'bake'], ['Read a Story', 5, 'story']]],
  ['Name a Christmas song.', [['Jingle Bells', 26], ['Silent Night', 20], ['White Christmas', 14], ['Rudolph the Red-Nosed Reindeer', 12, 'rudolph'], ['Deck the Halls', 9], ['Frosty the Snowman', 8, 'frosty'], ['Feliz Navidad', 6]]],
  ['Name something you might find in a Christmas stocking.', [['Candy', 34, 'candy cane', 'chocolate'], ['An Orange', 16, 'orange', 'tangerine', 'clementine'], ['Small Toys', 15, 'toys', 'toy'], ['Socks', 10], ['Gift Card', 8], ['Lip Balm', 6, 'chapstick'], ['Coal', 5, 'lump of coal']]],
  ['Name someone or something in a nativity scene.', [['Baby Jesus', 34, 'jesus'], ['Mary', 18], ['Joseph', 12], ['The Manger', 10, 'manger'], ['Wise Men', 9, 'three kings', 'magi', 'kings'], ['Shepherds', 7, 'shepherd'], ['Animals', 6, 'sheep', 'donkey', 'cow', 'camel'], ['An Angel', 3, 'angel', 'star']]],
  ['Name a place Santa might get stuck.', [['Chimney', 62], ['Roof', 13, 'rooftop'], ['Doggy Door', 8, 'pet door'], ['Window', 6], ['Air Vent', 4, 'vent']]],
  ['Name something that is red and green.', [['Holly', 24], ['Watermelon', 20], ['Christmas Sweater', 14, 'sweater'], ['Elf Costume', 12, 'elf'], ['Wrapping Paper', 10], ['Poinsettia', 8], ['Apple', 5]]],
  ['Name a job one of Santa\'s elves might have.', [['Making Toys', 40, 'toymaker', 'building toys', 'toys'], ['Wrapping Presents', 22, 'wrapping', 'gift wrapping'], ['Feeding the Reindeer', 12, 'reindeer'], ['Checking the List', 10, 'naughty or nice', 'list'], ['Baking Cookies', 6, 'baking'], ['Driving the Sleigh', 4, 'sleigh']]],
  ['Name something under a Christmas tree besides presents.', [['Tree Skirt', 24, 'skirt'], ['Pine Needles', 22, 'needles'], ['A Pet', 16, 'cat', 'dog'], ['Train Set', 14, 'train'], ['Tree Stand', 10, 'stand', 'water'], ['Wrapping Scraps', 6, 'paper'], ['Lost Ornament', 4, 'ornament']]],
  ['Name a food served at Christmas dinner.', [['Ham', 34], ['Turkey', 22], ['Roast Beef', 12, 'prime rib', 'beef'], ['Mashed Potatoes', 10, 'potatoes'], ['Green Bean Casserole', 8, 'green beans'], ['Rolls', 6, 'bread'], ['Figgy Pudding', 3, 'pudding']]],
];

const WINTER = [
  ['Name something you wear in the snow.', [['Boots', 32], ['Gloves', 22, 'mittens'], ['Hat', 16, 'beanie'], ['Scarf', 12], ['Coat', 10, 'jacket', 'parka'], ['Snow Pants', 5]]],
  ['Name something people build in the snow.', [['Snowman', 58], ['Snow Fort', 18, 'fort'], ['Igloo', 10], ['Snow Angel', 8, 'angel'], ['Snowballs', 4, 'snowball']]],
  ['Name a winter sport.', [['Skiing', 34, 'ski'], ['Ice Skating', 20, 'skating'], ['Hockey', 16, 'ice hockey'], ['Snowboarding', 14], ['Sledding', 8, 'sled'], ['Curling', 4]]],
  ['Name something you put in hot chocolate.', [['Marshmallows', 54], ['Whipped Cream', 22], ['Peppermint', 8, 'candy cane'], ['Cinnamon', 5], ['Sprinkles', 4], ['Caramel', 3]]],
  ['Name something you need for driving in a snowstorm.', [['Snow Tires', 24, 'tires', 'chains'], ['Ice Scraper', 22, 'scraper'], ['Shovel', 14], ['Four-Wheel Drive', 12, '4wd', 'awd'], ['Patience', 10], ['Headlights', 8, 'lights'], ['Blanket', 5, 'emergency kit']]],
  ['Name something people do on a snow day.', [['Sleep In', 28], ['Build a Snowman', 20, 'snowman'], ['Go Sledding', 16, 'sled', 'sledding'], ['Drink Hot Chocolate', 12, 'cocoa', 'hot chocolate'], ['Watch Movies', 9, 'tv'], ['Shovel', 6, 'shovel snow'], ['Snowball Fight', 5, 'snowballs']]],
  ['Name an animal that lives where it is very cold.', [['Polar Bear', 40], ['Penguin', 30], ['Seal', 8], ['Arctic Fox', 7, 'fox'], ['Walrus', 6], ['Reindeer', 5, 'caribou']]],
  ['Name something that melts.', [['Ice', 34, 'ice cube'], ['Snow', 24, 'snowman'], ['Ice Cream', 18], ['Chocolate', 10], ['Butter', 6], ['Candle Wax', 4, 'candle', 'wax'], ['Cheese', 3]]],
  ['Name a sound you hear in winter.', [['Wind', 26], ['Crunching Snow', 22, 'crunch', 'footsteps'], ['Shoveling', 14, 'shovel'], ['Crackling Fire', 12, 'fire'], ['Sleigh Bells', 10, 'bells'], ['Snowplow', 7, 'plow'], ['Chattering Teeth', 4, 'teeth']]],
  ['Name something people do to warm up.', [['Drink Something Hot', 30, 'hot chocolate', 'coffee', 'tea'], ['Sit by a Fire', 22, 'fire', 'fireplace'], ['Get Under a Blanket', 18, 'blanket'], ['Take a Hot Shower', 10, 'shower', 'bath'], ['Turn Up the Heat', 8, 'thermostat', 'heater'], ['Rub Their Hands', 6, 'rub hands'], ['Cuddle', 4, 'hug']]],
  ['Name something you would find at a ski lodge.', [['Fireplace', 30, 'fire'], ['Hot Chocolate', 20, 'cocoa'], ['Skis', 14], ['Ski Boots', 10, 'boots'], ['Lockers', 8], ['Wet Socks', 6, 'socks'], ['Chili', 4, 'soup']]],
  ['Name something people complain about in winter.', [['The Cold', 34, 'cold', 'freezing'], ['Shoveling', 18, 'snow'], ['Dark Early', 14, 'darkness', 'short days'], ['Icy Roads', 12, 'ice', 'driving'], ['Dry Skin', 8], ['Heating Bill', 6, 'bills'], ['Getting Sick', 4, 'colds', 'flu']]],
  ['Name something you might see on a frozen pond.', [['Ice Skaters', 40, 'skaters', 'skating'], ['Hockey Game', 18, 'hockey'], ['Ice Fishing', 14, 'fishing'], ['Ducks', 10, 'geese', 'birds'], ['Cracks', 8], ['Kids Sliding', 6, 'sliding']]],
  ['Name a winter item that gets lost easily.', [['Gloves', 38, 'mittens', 'glove'], ['Hat', 26], ['Scarf', 16], ['Earmuffs', 8], ['Sunglasses', 5], ['Lip Balm', 3, 'chapstick']]],
  ['Name something you shovel or scrape in winter.', [['Driveway', 40], ['Sidewalk', 24, 'walkway'], ['Car Windshield', 16, 'windshield', 'car'], ['Steps', 8, 'stairs', 'porch'], ['Roof', 6], ['Mailbox', 4]]],
];

const NEW_YEARS = [
  ['Name something people shout at midnight on New Year\'s Eve.', [['Happy New Year', 62], ['The Countdown', 14, 'ten nine eight', 'countdown', 'numbers'], ['Cheers', 10], ['Woo-hoo', 8, 'woo'], ['I Love You', 4]]],
  ['Name something you see at a New Year\'s Eve party.', [['Confetti', 26], ['Party Hats', 20, 'hats'], ['Champagne', 16, 'bubbly'], ['Noisemakers', 12, 'horns', 'kazoo'], ['Balloons', 10], ['Glitter', 6, 'sequins'], ['Ball Drop on TV', 4, 'ball drop', 'tv']]],
  ['Name a city famous for its New Year\'s celebration.', [['New York', 46, 'nyc', 'times square'], ['Sydney', 14], ['London', 12], ['Las Vegas', 10, 'vegas'], ['Paris', 6], ['Rio de Janeiro', 4, 'rio'], ['Tokyo', 3]]],
  ['Name something people try to give up in the new year.', [['Sugar', 26, 'sweets', 'candy'], ['Alcohol', 20, 'drinking'], ['Social Media', 14, 'phone'], ['Junk Food', 12, 'fast food'], ['Smoking', 10], ['Soda', 8], ['Coffee', 4]]],
  ['Name something that drops or falls at midnight on New Year\'s.', [['The Ball', 58, 'ball', 'times square ball'], ['Confetti', 20], ['Balloons', 10], ['Glitter', 5], ['Eyelids', 3, 'falling asleep']]],
  ['Name a reason someone might not stay up until midnight.', [['Fell Asleep', 52, 'tired', 'asleep'], ['Kids', 14, 'babysitting'], ['Work in the Morning', 10, 'work'], ['Sick', 8], ['Too Much to Drink', 6, 'drunk'], ['Stuck in Traffic', 4, 'traffic']]],
  ['Name something people do on New Year\'s Day.', [['Sleep In', 30], ['Watch Football', 18, 'football', 'bowl game'], ['Eat Leftovers', 12, 'leftovers'], ['Polar Bear Plunge', 10, 'plunge', 'swim'], ['Make Resolutions', 8, 'resolutions'], ['Watch a Parade', 7, 'parade'], ['Take Down Decorations', 6, 'decorations']]],
  ['Name a food some people eat on New Year\'s for good luck.', [['Black-Eyed Peas', 30, 'peas'], ['Grapes', 18], ['Pork', 14, 'ham'], ['Greens', 12, 'collard greens', 'cabbage'], ['Noodles', 8, 'long noodles'], ['Cornbread', 6], ['Lentils', 4]]],
  ['Name something people buy right after New Year\'s.', [['Gym Membership', 36, 'gym'], ['Planner', 16, 'calendar'], ['Workout Clothes', 14, 'sneakers'], ['Healthy Food', 12, 'salad'], ['Bathroom Scale', 8, 'scale'], ['Self-Help Books', 6, 'books']]],
  ['Name something people think back on at the end of the year.', [['Goals', 24, 'resolutions'], ['Photos', 22, 'pictures'], ['Family', 16], ['Mistakes', 12, 'regrets'], ['Money', 10, 'finances', 'budget'], ['Trips', 6, 'travel'], ['Health', 4]]],
  ['Name something that sparkles.', [['Diamonds', 32, 'diamond'], ['Glitter', 24], ['Stars', 14], ['Fireworks', 12, 'sparklers'], ['Champagne', 8], ['Snow', 5], ['Disco Ball', 3]]],
  ['Name someone or something a person might kiss at midnight besides their partner.', [['Their Dog', 38, 'dog', 'pet'], ['Their Kids', 20, 'kids'], ['Their Glass', 12, 'glass', 'drink'], ['The TV', 8, 'tv'], ['Their Cat', 7, 'cat'], ['The Mirror', 5, 'mirror', 'themselves']]],
  ['Name something people forget to do in January.', [['Write the New Year', 40, 'date', 'year'], ['Take Down Decorations', 18, 'decorations', 'lights'], ['Go to the Gym', 14, 'gym'], ['Send Thank-You Notes', 10, 'thank you cards'], ['Keep Resolutions', 8, 'resolutions'], ['Return Gifts', 6, 'returns']]],
  ['Name a way people celebrate New Year\'s around the world.', [['Fireworks', 44], ['Parties', 20, 'party'], ['Eating Grapes', 10, 'grapes'], ['Singing', 8, 'auld lang syne'], ['Jumping off a Chair', 6, 'jumping'], ['Wearing Red', 4, 'red underwear'], ['Cold Plunge', 3, 'plunge']]],
  ['Name something you need for a New Year\'s countdown.', [['A Clock', 40, 'clock', 'watch', 'time'], ['The TV', 22, 'tv', 'television', 'ball drop'], ['Friends', 12, 'people', 'crowd'], ['Champagne', 10, 'drinks'], ['Noisemakers', 8], ['Your Phone', 6, 'phone']]],
];

export const HOLIDAY_SETS = [
  makeSet('christmas', 'Christmas', CHRISTMAS),
  makeSet('winter', 'Winter Fun', WINTER),
  makeSet('new-years', 'New Year\'s', NEW_YEARS),
];

/** Which packs make up the "Holiday mix" for each Celebrating choice. */
export const HOLIDAY_MIX_PACKS = {
  all: ['christmas', 'winter', 'new-years'],
  christmas: ['christmas', 'winter'],
  winter: ['winter', 'new-years'],
};
