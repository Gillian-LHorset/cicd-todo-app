const { Sequelize } = require('sequelize');

const isTest = process.env.NODE_ENV === 'test';

let sequelize;
if (isTest) {
  // Fast, zero-setup DB for tests
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
} else {
  const mysqlOptions = {
    dialect: 'mysql', // Assurez-vous que le dialecte est correct
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    // don't add the timestamp attributes (updatedAt, createdAt)
    define: {
      timestamps: false
    },
    // The retry config if Deadlock Happened
    retry: {
      match: [/Deadlock/i],
      max: 3, // Maximum retry 3 times
      backoffBase: 1000, // Initial backoff duration in ms. Default: 100,
      backoffExponent: 1.5 // Exponent to increase backoff each try. Default: 1.1
    }
  };

  if (process.env.DB_URL) {
    sequelize = new Sequelize(process.env.DB_URL, mysqlOptions);
  } else if (process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME) {
    sequelize = new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD || '',
      {
        ...mysqlOptions,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306
      }
    );
  } else {
    throw new Error('Missing DB_URL or DB_HOST/DB_USER/DB_NAME environment variables');
  }
}

module.exports = {
  sequelize
};
