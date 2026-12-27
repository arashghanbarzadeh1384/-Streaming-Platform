import { writeFileSync } from 'node:fs';
import {
  categories,
  collections,
  genres,
  titles,
} from '../../src/data/mock/catalog.js';
import {
  defaultSettings,
  notifications,
  people,
  plans,
  reviews,
  subscriptions,
  users,
} from '../../src/data/mock/admin.js';

const snapshot = {
  generatedAt: new Date().toISOString(),
  titles,
  genres,
  categories,
  collections,
  people,
  users,
  reviews,
  plans,
  subscriptions,
  notifications,
  settings: defaultSettings,
};

writeFileSync(
  new URL('./demo-data.json', import.meta.url),
  `${JSON.stringify(snapshot, null, 2)}\n`,
  'utf8',
);

console.log(
  `Generated demo-data.json: ${titles.length} titles, ${users.length} users, ${plans.length} plans`,
);
