const mongoose = require('mongoose');
const User = require('../server/src/models/User');

const MONGODB_URI = 'mongodb://127.0.0.1:27017/air-quality-monitoring';

async function check() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to DB');
  const users = await User.find({});
  console.log('Users found:', users.map(u => ({ id: u._id, name: u.name, email: u.email, passwordHash: u.passwordHash })));
  if (users.length > 0) {
    const match = await users[0].comparePassword('Password123');
    console.log('Password "Password123" matches?', match);
  }
  await mongoose.disconnect();
}

check().catch(console.error);
