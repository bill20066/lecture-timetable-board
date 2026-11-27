// Entry point: load .env first, check required settings, then start listening.
require('dotenv').config();

// Without JWT_SECRET nobody can log in, so refuse to start with a clear message.
if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET. Copy server/.env.example to server/.env and set a long random string.');
  process.exit(1);
}

const app = require('./app');
const PORT = Number(process.env.PORT || 5000);

app.listen(PORT, () => {
  console.log('Lecture Timetable Board running on http://localhost:' + PORT);
  console.log('Email alerts: ' + (process.env.EMAIL_ENABLED === 'true'
    ? 'ENABLED'
    : 'disabled (EMAIL_ENABLED is not true)'));
});
