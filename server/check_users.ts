import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import { User } from './src/models/user.model.js';
import { Admin } from './src/models/admin.model.js';

async function check() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  
  const users = await User.find({}, 'name email role status isVerified createdAt');
  console.log('=== USERS COLLECTION ===');
  console.log(JSON.stringify(users, null, 2));

  const admins = await Admin.find({}, 'name email role lastLogin createdAt');
  console.log('=== ADMINS COLLECTION ===');
  console.log(JSON.stringify(admins, null, 2));

  await mongoose.disconnect();
}

check().catch((err) => {
  console.error(err);
  process.exit(1);
});
