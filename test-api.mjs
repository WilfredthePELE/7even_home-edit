// Quick API test
const BASE = 'http://localhost:3000';

async function main() {
  // Login
  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@7even.homes', password: 'Admin123!' }),
  });
  const loginData = await loginRes.json();
  console.log('Login:', loginData.user.email, '| Role:', loginData.user.role);
  const token = loginData.token;

  // Create property
  const createRes = await fetch(`${BASE}/api/properties`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    body: JSON.stringify({
      title: 'Waterfront Test Villa',
      neighborhood: 'Test Harbor',
      price: 7500000,
      type: 'Villa',
      description: 'A beautiful test villa',
      beds: 4, baths: 4, sqft: 3000,
    }),
  });
  const createData = await createRes.json();
  console.log('Create:', createRes.status, createData.property?.title || createData.error);

  // List properties
  const listRes = await fetch(`${BASE}/api/properties`);
  const listData = await listRes.json();
  console.log('Total properties:', listData.properties.length);
  console.log('First:', listData.properties[0].title);
}

main().catch(console.error);
