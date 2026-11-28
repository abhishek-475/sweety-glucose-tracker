require('dotenv').config();

// Tests always use the separate test database, never the dev one
process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    'postgres://sweety:sweety123@localhost:5432/sweety_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';