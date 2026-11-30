// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex) Reasoning effort: Max"
// [GenAI Use] Context: "src/pages/StoreDirectory.jsx at 289f932, tests/home.spec.js, and the approved fictional clothing and accessories catalog."
// [GenAI Use] Changes made/location: "Moved the six directory samples into this shared module. Added demo coordinates and style information for Explore, plus three fictional records."
// [GenAI Use] Reflection: In this file, the agent added code for the location via latitude and longitude as well as style
//                         information, and some additional fictional stores. These were additional areas, specifically Echo
//                         Park and Silver Lake (interesting, but sure, I guess). The directory still works as intended. This
//                         was essentially adding a parameter for the location needed to place our placeholder stores into the
//                         map.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Share the frontend catalog and give the demo fashion stores locations."
// [GenAI Use] LLM Response Start
// Fictional shop locations for the frontend demo, in [latitude, longitude] order.
export const sampleStores = [
  {
    id: 1,
    name: 'Bruin Books',
    categories: ['Books', 'Stationery'],
    location: 'Floor 1, Unit 104',
    hours: '9am - 8pm',
    phone: '(310) 555-0101',
  },
  {
    id: 2,
    name: 'Westwood Coffee Co.',
    categories: ['Food & Drink', 'Cafe'],
    location: 'Floor 1, Unit 110',
    hours: '7am - 6pm',
    phone: '(310) 555-0142',
  },
  {
    id: 3,
    name: 'Pixel Electronics',
    categories: ['Electronics'],
    location: 'Floor 2, Unit 201',
    hours: '10am - 9pm',
    phone: '(310) 555-0177',
  },
  {
    id: 4,
    name: 'Threadline Apparel',
    categories: ['Clothing'],
    location: 'Floor 2, Unit 215',
    hours: '10am - 9pm',
    phone: '(310) 555-0123',
    neighborhood: 'Silver Lake',
    coordinates: [34.0858, -118.2735],
    styles: ['Denim', 'Basics'],
    description: 'An edit of relaxed denim, cotton tees, and easy everyday layers.',
    monogram: 'TA',
    swatch: 'denim',
  },
  {
    id: 5,
    name: 'Green Leaf Market',
    categories: ['Grocery', 'Food & Drink'],
    location: 'Floor 1, Unit 120',
    hours: '8am - 10pm',
    phone: '(310) 555-0190',
  },
  {
    id: 6,
    name: 'Sole Search Shoes',
    categories: ['Clothing', 'Shoes'],
    location: 'Floor 2, Unit 222',
    hours: '10am - 8pm',
    phone: '(310) 555-0158',
    neighborhood: 'Echo Park',
    coordinates: [34.0756, -118.2582],
    styles: ['Sneakers'],
    description: 'Low tops, trail shoes, and colorful laces for putting your own spin on a pair.',
    monogram: 'SS',
    swatch: 'clay',
  },
  {
    id: 7,
    name: 'Loop & Latch',
    categories: ['Accessories'],
    location: 'Echo Park',
    neighborhood: 'Echo Park',
    coordinates: [34.0816, -118.2644],
    hours: '11am - 6pm',
    phone: '(323) 555-0107',
    styles: ['Jewelry', 'Metalwork'],
    description: 'Sculptural rings, small hoops, and mixed-metal pieces to wear together.',
    monogram: 'LL',
    swatch: 'brass',
  },
  {
    id: 8,
    name: 'Second Sunday Vintage',
    categories: ['Clothing', 'Vintage'],
    location: 'Silver Lake',
    neighborhood: 'Silver Lake',
    coordinates: [34.0916, -118.2806],
    hours: '11am - 7pm',
    phone: '(323) 555-0108',
    styles: ['Secondhand', 'Workwear'],
    description: 'A rotating rack of vintage work jackets, patterned knits, and worn-in denim.',
    monogram: 'SSV',
    swatch: 'plum',
  },
  {
    id: 9,
    name: 'Fieldwork Goods',
    categories: ['Accessories'],
    location: 'Echo Park',
    neighborhood: 'Echo Park',
    coordinates: [34.0794, -118.2492],
    hours: '10am - 6pm',
    phone: '(323) 555-0109',
    styles: ['Bags', 'Canvas'],
    description: 'Canvas totes, crossbody bags, and small pouches made for daily use.',
    monogram: 'FG',
    swatch: 'sage',
  },
]
// [GenAI Use] LLM Response End

export async function getStores() {
  return sampleStores
}

export async function getStore(id) {
  return sampleStores.find((s) => String(s.id) === String(id)) ?? null
}
