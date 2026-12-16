/** Creates a real (48 h) programme and prints its admin key once. Usage: npm run create-programme -- "Name" */
import { getDb } from "../src/lib/db";
import { createProgramme } from "../src/lib/programmes";

const name = process.argv[2];
if (!name) throw new Error('usage: npm run create-programme -- "Programme name"');
const { slug, adminToken } = createProgramme(getDb(), { name, demo: false });
console.log(`reporter link: /p/${slug}\nadmin key (shown once, keep it safe): ${adminToken}`);
