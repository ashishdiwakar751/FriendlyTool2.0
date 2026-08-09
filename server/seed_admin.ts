import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { User } from './src/models/user.model.js';

async function seedAdmin() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log('Connected to MongoDB');

  const email = 'alex.vance@friendlytool.io';
  const password = 'Admin123!';
  const hashedPassword = await bcrypt.hash(password, 10);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    existingUser.password = hashedPassword;
    existingUser.role = 'admin';
    existingUser.isVerified = true;
    existingUser.status = 'active';
    await existingUser.save();
    console.log(`Updated existing user ${email} to admin role with password: ${password}`);
  } else {
    await User.create({
      name: 'Alex Vance',
      email,
      password: hashedPassword,
      role: 'admin',
      isVerified: true,
      status: 'active',
      loginProvider: 'local',
    });
    console.log(`Created new admin user ${email} with password: ${password}`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
