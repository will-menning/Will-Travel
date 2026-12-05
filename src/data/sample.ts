// Sample data copied from the prototype. Later this will come from the backend
// (Supabase or Firebase) instead of being typed in here.

export type Member = {
  id: string;
  name: string;
  country: string;
  color: string;
  role: string;
  city?: string;
};

export const ME_ID = 'jesse';

export const MEMBERS: Member[] = [
  { id: 'jesse', name: 'Jesse', country: 'United States', color: '#0B6E69', role: 'Organizer (you)', city: 'Boston' },
  { id: 'maya', name: 'Maya', country: 'United Kingdom', color: '#7B3FA0', role: 'Member', city: 'London' },
  { id: 'sam', name: 'Sam', country: 'Canada', color: '#A03A2C', role: 'Member', city: 'Toronto' },
  { id: 'priya', name: 'Priya', country: 'United States', color: '#2D5DA8', role: 'Co-organizer', city: 'Chicago' },
  { id: 'liam', name: 'Liam', country: 'Ireland', color: '#3E7A2A', role: 'Member', city: 'Dublin' },
  { id: 'rosa', name: 'Rosa', country: 'Mexico', color: '#B0471A', role: 'Member', city: 'Mexico City' },
  { id: 'kenji', name: 'Kenji', country: 'Australia', color: '#5A5A12', role: 'Member', city: 'Sydney' },
  { id: 'ana', name: 'Ana', country: 'United States', color: '#8C2F5F', role: 'Member', city: 'Austin' },
];

export const FRIENDS: Member[] = [
  { id: 'noah', name: 'Noah', country: 'Canada', color: '#2F6F8F', role: 'Friend' },
  { id: 'elena', name: 'Elena', country: 'Spain', color: '#9A3B6B', role: 'Friend' },
  { id: 'omar', name: 'Omar', country: 'Egypt', color: '#7A5A1E', role: 'Friend' },
  { id: 'chloe', name: 'Chloé', country: 'France', color: '#3B6B4A', role: 'Friend' },
];

export const member = (id: string) =>
  MEMBERS.find((m) => m.id === id) ?? FRIENDS.find((m) => m.id === id);

export const TRIP = {
  destination: 'Lisbon, Portugal',
  startDate: '2027-05-11',
  endDate: '2027-05-18',
  datesLabel: 'May 11 – 18, 2027',
};

export type DateOption = { id: string; label: string; yes: number };
export const DATES: DateOption[] = [
  { id: 'may4', label: 'May 4 – 11, 2027', yes: 5 },
  { id: 'may11', label: 'May 11 – 18, 2027', yes: 8 },
  { id: 'may25', label: 'May 25 – June 1, 2027', yes: 6 },
];

export type Flight = {
  id: string;
  airline: string;
  route: string;
  when: string;
  length: string;
  price: number;
  votes: number;
  notes: string[];
  warn?: string;
};
export const FLIGHTS: Flight[] = [
  { id: 'A', airline: 'Atlantic Air (sample)', route: 'Boston (BOS) to Lisbon (LIS), nonstop', when: 'Tue, May 11 · leaves 7:40 PM · lands 7:05 AM', length: '6 h 25 min', price: 780, votes: 4, notes: ['Wheelchair help at both airports', 'Aisle seats held together'] },
  { id: 'B', airline: 'Coastal Airways (sample)', route: 'Boston to Lisbon, 1 stop in Newark', when: 'Tue, May 11 · leaves 3:10 PM · lands 9:50 AM', length: '12 h 40 min', price: 610, votes: 2, notes: ['2 h 05 min change of planes', 'Cheapest option'], warn: 'Long day with a plane change' },
  { id: 'C', airline: 'Northstar (sample)', route: 'Boston to Lisbon, nonstop, daytime', when: 'Tue, May 11 · leaves 10:15 AM · lands 10:30 PM', length: '7 h 15 min', price: 845, votes: 1, notes: ['Arrive the same evening', 'Extra legroom rows available'] },
];

export type Lodging = {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  night: number;
  rooms: number;
  notes: string[];
  warn?: string;
};
export const LODGING: Lodging[] = [
  { id: 'casa', name: 'Casa do Rio Guesthouse (sample)', rating: 4.7, reviews: 212, night: 165, rooms: 4, notes: ['Elevator to all floors', 'Step-free entrance', '10 min flat walk to the river'] },
  { id: 'alfama', name: 'Alfama Garden Apartments (sample)', rating: 4.5, reviews: 98, night: 130, rooms: 2, notes: ['Two large apartments with kitchens'], warn: 'Third floor, stairs only. Steep street.' },
  { id: 'mira', name: 'Hotel Miradouro (sample)', rating: 4.8, reviews: 530, night: 198, rooms: 4, notes: ['Elevator and breakfast included', 'Front desk open all night'] },
];

export type Place = {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  rating: number;
  access: string;
  review: [string, string];
};
// x and y are positions on the simple Lisbon sketch map (400 × 300).
export const PLACES: Place[] = [
  { id: 'A', name: 'Casa do Rio Guesthouse', kind: 'Where we stay', x: 200, y: 160, rating: 4.7, access: 'Step-free entrance, elevator', review: ['Priya', 'Spotless rooms and the staff carried our bags up.'] },
  { id: 'B', name: 'São Jorge Castle', kind: 'Landmark and viewpoint', x: 262, y: 92, rating: 4.6, access: 'Uneven cobblestones, some steps.', review: ['Maya', 'Best view of the city. Wear good shoes.'] },
  { id: 'C', name: 'Taberna da Esquina', kind: 'Restaurant', x: 138, y: 118, rating: 4.5, access: 'Two steps at the door, staff will help', review: ['Sam', 'Grilled sardines were the highlight of the trip.'] },
  { id: 'D', name: 'Belém Tower', kind: 'Landmark', x: 58, y: 236, rating: 4.4, access: 'Flat riverside path. Tower stairs are narrow.', review: ['Kenji', 'Lovely walk along the water.'] },
  { id: 'E', name: 'Senhora do Monte viewpoint', kind: 'Viewpoint', x: 318, y: 52, rating: 4.8, access: 'Steep hill. Take Tram 28 or a taxi up.', review: ['Rosa', 'Sunset here was magical.'] },
  { id: 'F', name: 'Central Pharmacy', kind: 'Pharmacy', x: 176, y: 206, rating: 4.3, access: 'Step-free, open until 10 PM', review: ['Ana', 'Pharmacist spoke English and was very patient.'] },
];

export type TeamSpot = { id: string; x?: number; y?: number; seen?: string; near?: string; off?: boolean };
export const TEAM_SPOTS: TeamSpot[] = [
  { id: 'jesse', x: 224, y: 184, seen: 'just now', near: 'Casa do Rio Guesthouse' },
  { id: 'maya', x: 236, y: 70, seen: '2 min ago', near: 'São Jorge Castle' },
  { id: 'sam', x: 112, y: 100, seen: 'just now', near: 'Taberna da Esquina' },
  { id: 'priya', x: 174, y: 140, seen: '5 min ago', near: 'Casa do Rio Guesthouse' },
  { id: 'liam', x: 90, y: 212, seen: '8 min ago', near: 'Belém Tower' },
  { id: 'rosa', x: 350, y: 78, seen: '1 min ago', near: 'Senhora do Monte viewpoint' },
  { id: 'kenji', x: 206, y: 228, seen: '12 min ago', near: 'Central Pharmacy' },
  { id: 'ana', off: true },
];

export type ChatMessage =
  | { kind: 'system'; text: string }
  | { kind: 'text'; from: string; text: string; time: string; reactions?: Record<string, number> }
  | { kind: 'poll'; pollId: string };

export const CHAT: ChatMessage[] = [
  { kind: 'system', text: 'Jesse confirmed the dates: May 11 – 18, 2027' },
  { kind: 'text', from: 'maya', text: 'Has everyone looked at the flight choices? I like the nonstop one.', time: '2:14 PM' },
  { kind: 'text', from: 'sam', text: 'Nonstop for me too. Changing planes eats a whole day.', time: '2:20 PM', reactions: { '👍': 3, '😂': 1 } },
  { kind: 'text', from: 'priya', text: 'Whatever hotel we pick, please make sure it has an elevator and step-free access.', time: '2:31 PM' },
  { kind: 'text', from: 'rosa', text: 'May 11 works. I finish my exams the week before.', time: '3:02 PM' },
  { kind: 'poll', pollId: 'p1' },
];

export type Poll = {
  id: string;
  by: string;
  question: string;
  closes: string;
  options: { name: string; voters: string[] }[];
};
export const POLLS: Poll[] = [
  {
    id: 'p1',
    by: 'priya',
    question: 'Dinner on Friday, May 14',
    closes: 'Thursday, 8 PM',
    options: [
      { name: 'Taberna da Esquina', voters: ['maya', 'sam', 'rosa'] },
      { name: 'Seafood place by the river', voters: ['liam', 'kenji'] },
      { name: 'Rooftop pizza near the hotel', voters: ['priya'] },
    ],
  },
];

export type Update = { id: number; icon: string; text: string; time: string; unread: boolean };
export const UPDATES: Update[] = [
  { id: 1, icon: 'airplane', text: 'Flight vote is open. 7 of 8 people have voted.', time: 'Today, 3:40 PM', unread: true },
  { id: 2, icon: 'chatbubbles', text: 'Rosa sent a message in the team chat.', time: 'Today, 3:02 PM', unread: true },
  { id: 3, icon: 'wallet', text: 'Sam added “Fado dinner deposit” ($320) to the shared bill.', time: 'Yesterday', unread: true },
  { id: 4, icon: 'calendar', text: 'Dates confirmed: May 11 – 18, 2027.', time: 'Nov 28', unread: false },
  { id: 5, icon: 'star', text: 'You earned “Ambassador” for hosting a trip at home.', time: 'Oct 3', unread: false },
];

export type Expense = { what: string; amount: number; paidBy: string };
export const EXPENSES: Expense[] = [
  { what: 'Fado dinner deposit', amount: 320, paidBy: 'sam' },
  { what: 'Airport shuttle (both ways)', amount: 184, paidBy: 'jesse' },
  { what: 'Tram day passes', amount: 64, paidBy: 'priya' },
];

export type BadgeCategory = 'Travel' | 'Team' | 'Explore' | 'Planning';
export type Achievement = {
  id: string;
  name: string;
  how: string;
  icon: string;
  category: BadgeCategory;
  /** How far along you are, out of `need`. */
  have: number;
  need: number;
  earned?: string;
};
// 30 badges, earned only by traveling and doing things with your group.
export const ACHIEVEMENTS: Achievement[] = [
  // Travel
  { id: 'first', name: 'First Flight', how: 'Check in at an airport with your group', icon: 'airplane', category: 'Travel', have: 1, need: 1, earned: 'Jun 2019' },
  { id: 'continents', name: 'Three Continents', how: 'Check in on three continents', icon: 'globe', category: 'Travel', have: 3, need: 3, earned: 'Mar 2024' },
  { id: 'island', name: 'Island Hopper', how: 'Visit three islands on one trip', icon: 'boat', category: 'Travel', have: 3, need: 3, earned: 'Aug 2023' },
  { id: 'passport', name: 'Full Passport', how: 'Collect 10 passport stamps', icon: 'book', category: 'Travel', have: 6, need: 10 },
  { id: 'longhaul', name: 'Long Haul', how: 'Take a flight over 8 hours', icon: 'time', category: 'Travel', have: 1, need: 1, earned: 'Feb 2026' },
  { id: 'rails', name: 'On the Rails', how: 'Ride a train between two countries', icon: 'train', category: 'Travel', have: 0, need: 1 },
  { id: 'hemispheres', name: 'Both Halves', how: 'Visit both hemispheres in one year', icon: 'earth', category: 'Travel', have: 1, need: 1, earned: 'Aug 2024' },
  { id: 'frequent', name: 'Frequent Flyer', how: 'Fly 25 legs with WayWil groups', icon: 'speedometer', category: 'Travel', have: 14, need: 25 },
  // Team
  { id: 'ambassador', name: 'Ambassador', how: 'Host a group trip in your home country', icon: 'flag', category: 'Team', have: 1, need: 1, earned: 'Oct 2026' },
  { id: 'captain', name: 'Team Captain', how: 'Lead your team through all four planning steps', icon: 'people', category: 'Team', have: 1, need: 4 },
  { id: 'guide', name: 'Good Guide', how: 'Send the team directions to a meeting place', icon: 'navigate', category: 'Team', have: 0, need: 1 },
  { id: 'square', name: 'Square Deal', how: 'Settle every shared bill on a trip', icon: 'wallet', category: 'Team', have: 0, need: 3 },
  { id: 'ontime', name: 'Right on Time', how: 'Arrive first to five group meetups', icon: 'alarm', category: 'Team', have: 3, need: 5 },
  { id: 'bigcrew', name: 'Big Crew', how: 'Travel with a group of 8 or more', icon: 'people-circle', category: 'Team', have: 1, need: 1, earned: 'Jul 2025' },
  { id: 'recruiter', name: 'Recruiter', how: 'Invite 5 friends who join a trip', icon: 'person-add', category: 'Team', have: 2, need: 5 },
  { id: 'peacemaker', name: 'Peacemaker', how: 'Start a chat vote that everyone answers', icon: 'checkmark-done', category: 'Team', have: 1, need: 1, earned: 'Nov 2025' },
  // Explore
  { id: 'hills', name: 'Seven Hills', how: 'Check in at all 7 viewpoints in Lisbon', icon: 'trail-sign', category: 'Explore', have: 0, need: 7 },
  { id: 'reviewer', name: 'Trusted Reviewer', how: 'Write 10 helpful place reviews', icon: 'create', category: 'Explore', have: 6, need: 10 },
  { id: 'foodie', name: 'Local Table', how: 'Eat at 10 places locals recommend', icon: 'restaurant', category: 'Explore', have: 7, need: 10 },
  { id: 'museum', name: 'Culture Club', how: 'Visit 5 museums with your group', icon: 'business', category: 'Explore', have: 5, need: 5, earned: 'Jul 2025' },
  { id: 'summit', name: 'Summit', how: 'Reach a peak or lookout over 1,000 m', icon: 'triangle', category: 'Explore', have: 0, need: 1 },
  { id: 'walker', name: 'City Walker', how: 'Walk 50 km on trips', icon: 'walk', category: 'Explore', have: 31, need: 50 },
  { id: 'sunrise', name: 'Early Bird', how: 'Check in somewhere before 7 AM', icon: 'sunny', category: 'Explore', have: 0, need: 1 },
  { id: 'photo', name: 'Memory Maker', how: 'Share 50 photos in trip chats', icon: 'camera', category: 'Explore', have: 50, need: 50, earned: 'Apr 2025' },
  // Planning
  { id: 'dates', name: 'Date Setter', how: 'Get the whole group to agree on dates', icon: 'calendar', category: 'Planning', have: 1, need: 1, earned: 'Sep 2026' },
  { id: 'deal', name: 'Deal Finder', how: 'Book a flight under the group budget', icon: 'pricetag', category: 'Planning', have: 0, need: 1 },
  { id: 'roof', name: 'Roof Overhead', how: 'Book lodging for the whole group', icon: 'bed', category: 'Planning', have: 0, need: 1 },
  { id: 'budget', name: 'On Budget', how: 'Finish a trip under its planned budget', icon: 'cash', category: 'Planning', have: 0, need: 1 },
  { id: 'itinerary', name: 'Day Planner', how: 'Plan every day of a trip in the calendar', icon: 'list', category: 'Planning', have: 4, need: 6 },
  { id: 'host3', name: 'Seasoned Host', how: 'Host three trips', icon: 'ribbon', category: 'Planning', have: 1, need: 3 },
];

export const STAMPS: { city: string; country: string; when: string }[] = [
  { city: 'Tokyo', country: 'Japan', when: 'Feb 2026' },
  { city: 'Paris', country: 'France', when: 'Nov 2025' },
  { city: 'Rome', country: 'Italy', when: 'Jul 2025' },
  { city: 'Reykjavík', country: 'Iceland', when: 'Apr 2025' },
  { city: 'Mexico City', country: 'Mexico', when: 'Dec 2024' },
  { city: 'Sydney', country: 'Australia', when: 'Aug 2024' },
];

export type CalEvent = { date: string; time: string; title: string; where?: string };
export const CAL_EVENTS: CalEvent[] = [
  { date: '2027-05-11', time: '7:40 PM', title: 'Flight to Lisbon', where: 'Boston Logan (BOS)' },
  { date: '2027-05-12', time: '10:00 AM', title: 'Check in', where: 'Casa do Rio Guesthouse' },
  { date: '2027-05-13', time: '10:00 AM', title: 'São Jorge Castle', where: 'São Jorge Castle' },
  { date: '2027-05-14', time: '7:30 PM', title: 'Team dinner', where: 'Taberna da Esquina' },
  { date: '2027-05-16', time: '6:30 PM', title: 'Sunset at the viewpoint', where: 'Senhora do Monte' },
  { date: '2027-05-18', time: '11:00 AM', title: 'Flight home', where: 'Lisbon (LIS)' },
];

export const LOADING_JOKES = [
  'Checking everyone’s passports…',
  'Splitting the snacks 8 ways…',
  'Waiting on the one who’s always late…',
  'Counting heads. Again.',
  'Arguing about the aisle seat…',
  'Packing seven chargers for eight phones…',
  'Voting on where to eat (round 4)…',
  'Folding the map the wrong way…',
  'Taking the group photo (take 12)…',
  'Squeezing eight suitcases into one taxi…',
  'Charging the power bank (it’s at 3%)…',
  'Finding a table for eight…',
  'Zipping the suitcase that won’t zip…',
  'Rounding up the stragglers…',
];

export const LOADING_DONE = [
  'Everyone’s here. Let’s go!',
  'Bags packed. Let’s roll!',
  'All aboard!',
  'Let the adventure begin!',
  'Trip mode: on!',
];
