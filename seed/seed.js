const { Client } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { faker } = require('@faker-js/faker');

const dbConfig = {
  user: 'postgres',
  host: 'localhost',
  database: 'sfas',
  password: 'mydb',
  port: 5432,
};

async function seed() {
  const client = new Client(dbConfig);
  try {
    await client.connect();
    console.log('Connected to the database.');

    // Truncate tables to ensure a clean slate
    console.log('Truncating existing tables...');
    await client.query('TRUNCATE TABLE reports, request_funds, bills, items, vendors, users CASCADE');

    const users = [];
    const vendors = [];

    // Create 2 Users
    console.log('Seeding Users...');
    for (let i = 0; i < 2; i++) {
      const isFirstAdmin = i === 0;
      const isSecondFinance = i === 1;
      const role = isFirstAdmin ? 'ADMIN' : isSecondFinance ? 'FINANCE_OFFICER' : (i % 2 === 0 ? 'ADMIN' : 'FINANCE_OFFICER');
      const email = isFirstAdmin ? 'admin@ntgclarity.com' : isSecondFinance ? 'finance@ntgclarity.com' : faker.internet.email();
      const seedPassword = process.env.SEED_PASSWORD;
      if (!seedPassword) throw new Error('SEED_PASSWORD environment variable is required');
      const passwordHash = await bcrypt.hash(seedPassword, 10);

      const user = {
        id: uuidv4(),
        name: isFirstAdmin ? 'G. Mohamed Essam' : isSecondFinance ? 'Company Finance' : faker.person.fullName(),
        role: role,
        email: email,
        password: passwordHash
      };

      await client.query(
        'INSERT INTO users (id, name, role, email, password) VALUES ($1, $2, $3, $4, $5)',
        [user.id, user.name, user.role, user.email, user.password]
      );
      users.push(user);
    }

    const admins = users.filter(u => u.role === 'ADMIN');
    const financeOfficers = users.filter(u => u.role === 'FINANCE_OFFICER');

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
  } finally {
    await client.end();
  }
}

seed();
