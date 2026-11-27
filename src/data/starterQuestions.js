// Original starter questions. Point values are made-up "survey" numbers.
// Each answer: [text, points, ...alternate spellings accepted in the Lightning Round]
const raw = [
  ['Name something people do right after waking up.', [
    ['Check phone', 32, 'phone', 'look at phone'], ['Use the bathroom', 22, 'pee', 'bathroom', 'toilet'],
    ['Brush teeth', 14, 'teeth'], ['Make coffee', 12, 'coffee'], ['Shower', 9, 'bath'],
    ['Stretch', 5], ['Hit snooze', 4, 'snooze', 'go back to sleep'],
  ]],
  ['Name a food people eat at the movies.', [
    ['Popcorn', 58], ['Candy', 18, 'sweets', 'chocolate'], ['Nachos', 10],
    ['Hot dog', 6], ['Pretzel', 4], ['Pizza', 2],
  ]],
  ['Name something you would find in a junk drawer.', [
    ['Batteries', 24], ['Rubber bands', 18], ['Pens', 16, 'pencils'], ['Keys', 12],
    ['Tape', 10], ['Scissors', 8], ['Takeout menus', 6, 'menus'], ['Coins', 4, 'change', 'money'],
  ]],
  ['Name a reason you might be late for work.', [
    ['Traffic', 40], ['Overslept', 25, 'slept in', 'alarm'], ['Car trouble', 12, 'flat tire', 'car'],
    ['Kids', 8, 'children'], ['Weather', 6, 'snow', 'rain'], ['Lost keys', 5, 'keys'], ['Train delay', 3, 'train', 'bus'],
  ]],
  ['Name something people take to the beach.', [
    ['Towel', 30], ['Sunscreen', 25, 'sunblock', 'lotion'], ['Umbrella', 15], ['Cooler', 10],
    ['Chair', 8, 'beach chair'], ['Book', 6], ['Sunglasses', 4, 'shades'],
  ]],
  ['Name an animal you would see on a farm.', [
    ['Cow', 35], ['Pig', 22], ['Horse', 15], ['Chicken', 13, 'hen', 'rooster'], ['Sheep', 8, 'lamb'], ['Goat', 5],
  ]],
  ['Name something that has keys.', [
    ['Piano', 30], ['Computer keyboard', 28, 'keyboard', 'computer', 'laptop'], ['Car', 18],
    ['Door', 12, 'lock', 'house'], ['Typewriter', 6], ['Jail cell', 3, 'jail'],
  ]],
  ['Name a job where people wear a uniform.', [
    ['Police officer', 30, 'police', 'cop'], ['Nurse', 20, 'doctor'], ['Firefighter', 15, 'fireman'],
    ['Soldier', 13, 'military', 'army'], ['Chef', 8, 'cook'], ['Pilot', 6], ['Mail carrier', 5, 'mailman', 'postal worker'],
  ]],
  ['Name something people are afraid of.', [
    ['Spiders', 30], ['Snakes', 20], ['Heights', 18], ['The dark', 12, 'dark'],
    ['Clowns', 8], ['Public speaking', 7, 'speaking'], ['Needles', 5, 'shots'],
  ]],
  ['Name a popular pizza topping.', [
    ['Pepperoni', 45], ['Sausage', 15], ['Mushrooms', 13], ['Extra cheese', 9, 'cheese'],
    ['Onions', 6], ['Peppers', 5, 'green peppers'], ['Pineapple', 4], ['Olives', 3],
  ]],
  ['Name something you do at a birthday party.', [
    ['Eat cake', 35, 'cake'], ['Sing', 22, 'sing happy birthday'], ['Open presents', 18, 'presents', 'gifts'],
    ['Play games', 10, 'games'], ['Blow out candles', 8, 'candles'], ['Dance', 4],
  ]],
  ['Name a place where you have to be quiet.', [
    ['Library', 52], ['Church', 15, 'temple', 'mosque'], ['Hospital', 12], ['Movie theater', 9, 'movies', 'cinema'],
    ['Exam room', 6, 'test', 'exam'], ['Funeral', 4],
  ]],
  ['Name something people lose all the time.', [
    ['Keys', 42], ['Phone', 20, 'cell phone'], ['Socks', 12], ['TV remote', 10, 'remote'],
    ['Glasses', 7, 'sunglasses'], ['Wallet', 5, 'purse'], ['Patience', 2, 'temper'],
  ]],
  ['Name a sport played with a ball.', [
    ['Soccer', 28], ['Basketball', 25], ['Football', 20], ['Baseball', 14, 'softball'],
    ['Tennis', 7], ['Volleyball', 4], ['Golf', 2],
  ]],
  ['Name something you might see at a wedding.', [
    ['Cake', 30], ['Bride', 22, 'wedding dress', 'dress'], ['Flowers', 15, 'bouquet'], ['Rings', 12, 'ring'],
    ['Dancing', 9, 'dance'], ['Tears', 6, 'crying'], ['DJ or band', 4, 'dj', 'band', 'music'],
  ]],
  ['Name a fruit that is red.', [
    ['Apple', 40], ['Strawberry', 30], ['Cherry', 15], ['Raspberry', 7], ['Watermelon', 5], ['Tomato', 3],
  ]],
  ['Name something people do on a long road trip.', [
    ['Sing', 25, 'sing along', 'music'], ['Sleep', 20, 'nap'], ['Snack', 18, 'eat', 'snacks'],
    ['Play games', 15, 'games', 'i spy'], ['Stop for gas', 10, 'gas'], ['Argue', 7, 'fight'], ['Listen to podcasts', 5, 'podcast'],
  ]],
  ['Name something kids hide from their parents.', [
    ['Report card', 35, 'grades', 'bad grades'], ['Candy', 20, 'sweets', 'junk food'], ['Something they broke', 15, 'broken', 'broke'],
    ['Phone', 10], ['A pet', 8, 'pet', 'animal'], ['Vegetables', 7, 'veggies'], ['A mess', 5, 'mess'],
  ]],
  ['Name a reason someone calls in sick.', [
    ['Cold or flu', 45, 'cold', 'flu'], ['Fever', 15], ['Headache', 12, 'migraine'], ['Stomach bug', 10, 'stomach', 'food poisoning'],
    ['Mental health day', 8, 'tired', 'stress'], ['Hangover', 6],
  ]],
  ['Name something you bring camping.', [
    ['Tent', 40], ['Sleeping bag', 22], ['Flashlight', 12, 'lantern', 'torch'], ['Marshmallows', 9, 'smores'],
    ['Bug spray', 7, 'bug repellent'], ['Lighter', 5, 'matches'], ['Cooler', 3],
  ]],
  ['Name a household chore people hate.', [
    ['Dishes', 35, 'washing dishes'], ['Laundry', 22, 'folding laundry'], ['Cleaning the bathroom', 18, 'bathroom', 'toilet'],
    ['Vacuuming', 10, 'vacuum'], ['Taking out the trash', 8, 'trash', 'garbage'], ['Dusting', 5],
  ]],
  ['Name something with wheels.', [
    ['Car', 38], ['Bicycle', 25, 'bike'], ['Skateboard', 12], ['Bus', 9], ['Wheelchair', 6],
    ['Shopping cart', 5, 'cart'], ['Stroller', 3, 'baby stroller'],
  ]],
  ['Name a holiday people decorate for.', [
    ['Christmas', 55], ['Halloween', 25], ['Easter', 7], ['Fourth of July', 5, 'independence day', 'july 4th'],
    ['Thanksgiving', 4], ["Valentine's Day", 3, 'valentines'],
  ]],
  ['Name something that is cold.', [
    ['Ice', 38], ['Snow', 25], ['Ice cream', 15], ['Freezer', 9], ['Winter', 7], ['Refrigerator', 4, 'fridge'],
  ]],
  ['Name something you would see in a classroom.', [
    ['Desk', 30, 'desks'], ['Whiteboard', 25, 'chalkboard', 'board'], ['Teacher', 18], ['Books', 12, 'textbook'],
    ['Clock', 6], ['Globe', 4, 'map'], ['Computers', 3, 'computer'],
  ]],
  ['Name an excuse for not doing homework.', [
    ['The dog ate it', 40, 'dog'], ['Forgot', 22], ['Too busy', 12, 'busy'], ['Left it at home', 10, 'left it'],
    ['Was sick', 8, 'sick'], ["Didn't understand it", 6, 'too hard', 'confused'],
  ]],
  ['Name something people put on a hot dog.', [
    ['Ketchup', 35], ['Mustard', 30], ['Relish', 12], ['Onions', 10], ['Chili', 6], ['Cheese', 4], ['Sauerkraut', 3],
  ]],
  ['Name something you find in a bathroom.', [
    ['Toilet', 35], ['Toothbrush', 18, 'toothpaste'], ['Towel', 15], ['Soap', 12], ['Mirror', 10], ['Toilet paper', 7],
  ]],
  ['Name a superpower people wish they had.', [
    ['Flying', 40, 'flight', 'fly'], ['Invisibility', 22, 'invisible'], ['Teleportation', 15, 'teleport'],
    ['Reading minds', 10, 'mind reading', 'telepathy'], ['Super strength', 6, 'strength'], ['Time travel', 5],
  ]],
  ['Name a breakfast food.', [
    ['Eggs', 32], ['Pancakes', 20], ['Bacon', 18], ['Cereal', 14], ['Waffles', 8], ['Toast', 5], ['Oatmeal', 3],
  ]],
];

/** Builds a read-only built-in set from the compact [prompt, [[text, points, ...alts], ...]] format. */
export function makeSet(id, name, rows) {
  return {
    id,
    name,
    builtIn: true,
    questions: rows.map(([prompt, answers], i) => ({
      id: `${id}-${i + 1}`,
      prompt,
      answers: answers.map(([text, points, ...alts]) => ({ text, points, alts })),
    })),
  };
}

export const STARTER_SET = makeSet('starter', 'Starter Pack', raw);
