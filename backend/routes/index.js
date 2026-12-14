const fs = require('fs');
const path = require('path');
const router = require('express').Router();

const userApi = require('./user.api');
const authApi = require('./auth.api');
const todoApi = require('./todo.api');

router.get('/api/hello', (req, res) => {
  let version = 'dev';
  try {
    version = fs.readFileSync(path.join(__dirname, '../VERSION'), 'utf8').trim() || 'dev';
  } catch {
    // VERSION file is only created during deployment
  }
  res.status(200).json({ status: 'ok', version });
});

router.use('/api/user', userApi);
router.use('/api/auth', authApi);
router.use('/api/todo', todoApi);

module.exports = router;
