const mongoose = require('mongoose');
const User = require('../server/src/models/User');
const Device = require('../server/src/models/Device');
const Reading = require('../server/src/models/Reading');
const Alert = require('../server/src/models/Alert');

const MONGODB_URI = 'mongodb://127.0.0.1:27017/air-quality-monitoring';

async function dump() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to DB for dumping sample records.\n');

  const user = await User.findOne({});
  const device = await Device.findOne({});
  const reading = await Reading.findOne({});
  const alert = await Alert.findOne({});

  console.log('--- SAMPLE USER DOCUMENT ---');
  console.log(JSON.stringify(user, null, 2));
  
  console.log('\n--- SAMPLE DEVICE DOCUMENT ---');
  console.log(JSON.stringify(device, null, 2));

  console.log('\n--- SAMPLE SENSOR READING DOCUMENT ---');
  console.log(JSON.stringify(reading, null, 2));

  console.log('\n--- SAMPLE ALERT INCIDENT DOCUMENT ---');
  console.log(JSON.stringify(alert, null, 2));

  await mongoose.disconnect();
}

dump().catch(console.error);
