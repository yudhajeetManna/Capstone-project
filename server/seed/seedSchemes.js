import dotenv from 'dotenv';
import { connectDatabase } from '../config/db.js';
import Scheme from '../models/Scheme.js';
import { DEMO_SCHEMES } from '../../src/data/schemes.js';

dotenv.config();

async function seed() {
  try {
    await connectDatabase(process.env.MONGODB_URI);
    let upserted = 0;
    for (const scheme of DEMO_SCHEMES) {
      await Scheme.findOneAndUpdate(
        { id: scheme.id },
        {
          $set: {
            ...scheme,
            schemeLevel: scheme.stateScope?.includes('All India') ? 'Central' : 'State',
            verificationStatus: scheme.isDemoData ? 'Demo / Unverified' : 'Verified Official',
            isActive: true,
          },
        },
        { upsert: true, new: true }
      );
      upserted += 1;
    }
    console.log(`Seeded ${upserted} government schemes into MongoDB.`);
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
