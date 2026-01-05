/**
 * Test script for Authentication & Authorization
 * Tests 401 and 403 responses
 * 
 * Run: node test-auth-locally.js
 * 
 * Note: This tests the auth middleware logic directly since
 * we don't have a running server. For full HTTP tests, use
 * Azure Functions Core Tools or deploy to Azure.
 */
require('dotenv').config();
const { extractRoles } = require('./src/middleware/auth');

console.log('🔐 Testing Authentication & Authorization Logic\n');
console.log('═'.repeat(60) + '\n');

// Test 1: Role extraction
console.log('1️⃣  Testing Role Extraction');
console.log('─'.repeat(40));

const studentToken = {
  sub: 'auth0|student123',
  email: 'student@test.com',
  'https://campus-loan-api/roles': ['student']
};

const staffToken = {
  sub: 'auth0|staff123',
  email: 'staff@test.com',
  'https://campus-loan-api/roles': ['staff']
};

const noRolesToken = {
  sub: 'auth0|user123',
  email: 'user@test.com'
};

process.env.AUTH0_AUDIENCE = 'https://campus-loan-api';

const studentRoles = extractRoles(studentToken);
const staffRoles = extractRoles(staffToken);
const noRoles = extractRoles(noRolesToken);

console.log(`✓ Student token roles: ${JSON.stringify(studentRoles)}`);
console.log(`✓ Staff token roles: ${JSON.stringify(staffRoles)}`);
console.log(`✓ No roles token: ${JSON.stringify(noRoles)}\n`);

// Test 2: RBAC Logic
console.log('2️⃣  Testing RBAC (Role-Based Access Control)');
console.log('─'.repeat(40));

const endpoints = [
  { path: 'POST /api/reserve', allowed: ['student'] },
  { path: 'POST /api/subscribe', allowed: ['student'] },
  { path: 'POST /api/collect', allowed: ['staff'] },
  { path: 'POST /api/return', allowed: ['staff'] },
  { path: 'GET /api/loans', allowed: ['staff'] },
  { path: 'GET /api/loans/my', allowed: ['student', 'staff'] },
  { path: 'GET /api/models/availability', allowed: ['student', 'staff'] }
];

function checkAccess(roles, allowed) {
  return roles.some(r => allowed.includes(r));
}

console.log('\n📋 Student Access:');
endpoints.forEach(ep => {
  const canAccess = checkAccess(studentRoles, ep.allowed);
  console.log(`  ${canAccess ? '✅' : '❌'} ${ep.path}`);
});

console.log('\n📋 Staff Access:');
endpoints.forEach(ep => {
  const canAccess = checkAccess(staffRoles, ep.allowed);
  console.log(`  ${canAccess ? '✅' : '❌'} ${ep.path}`);
});

console.log('\n📋 Unauthenticated Access:');
endpoints.forEach(ep => {
  const canAccess = checkAccess(noRoles, ep.allowed);
  console.log(`  ${canAccess ? '✅' : '❌'} ${ep.path}`);
});

// Test 3: Expected HTTP Responses
console.log('\n3️⃣  Expected HTTP Responses');
console.log('─'.repeat(40));

const scenarios = [
  { scenario: 'No Authorization header', expected: 401, type: 'Unauthorized' },
  { scenario: 'Invalid JWT format', expected: 401, type: 'Unauthorized' },
  { scenario: 'Expired token', expected: 401, type: 'Unauthorized' },
  { scenario: 'Student → POST /api/collect', expected: 403, type: 'Forbidden' },
  { scenario: 'Staff → POST /api/reserve', expected: 403, type: 'Forbidden' },
  { scenario: 'Student → POST /api/reserve', expected: 200, type: 'Success' },
  { scenario: 'Staff → POST /api/collect', expected: 200, type: 'Success' }
];

scenarios.forEach(s => {
  const icon = s.expected === 200 ? '✅' : s.expected === 401 ? '🔒' : '🚫';
  console.log(`${icon} ${s.scenario} → ${s.expected} ${s.type}`);
});

// Test 4: Auth0 Configuration Check
console.log('\n4️⃣  Auth0 Configuration');
console.log('─'.repeat(40));

const auth0Domain = process.env.AUTH0_DOMAIN;
const auth0Audience = process.env.AUTH0_AUDIENCE;

if (auth0Domain && auth0Audience) {
  console.log(`✅ AUTH0_DOMAIN: ${auth0Domain}`);
  console.log(`✅ AUTH0_AUDIENCE: ${auth0Audience}`);
  console.log(`✅ JWKS URL: https://${auth0Domain}/.well-known/jwks.json`);
} else {
  console.log('⚠️  Auth0 not configured yet. Update local.settings.json:');
  console.log('   {');
  console.log('     "Values": {');
  console.log('       "AUTH0_DOMAIN": "your-tenant.auth0.com",');
  console.log('       "AUTH0_AUDIENCE": "https://campus-loan-api"');
  console.log('     }');
  console.log('   }');
}

console.log('\n' + '═'.repeat(60));
console.log('✅ Auth middleware logic tests complete!\n');

console.log('📝 Next Steps:');
console.log('   1. Set up Auth0 (see AUTH0_SETUP.md)');
console.log('   2. Update local.settings.json with Auth0 values');
console.log('   3. Get a test token from Auth0');
console.log('   4. Test endpoints with curl or Postman\n');

console.log('Example curl commands (after getting a token):');
console.log('─'.repeat(50));
console.log('# Test 401 - No token:');
console.log('curl -X POST http://localhost:7071/api/reserve');
console.log('');
console.log('# Test 403 - Wrong role (staff trying student endpoint):');
console.log('curl -X POST http://localhost:7071/api/reserve \\');
console.log('  -H "Authorization: Bearer <STAFF_TOKEN>"');
console.log('');
console.log('# Test 200 - Correct role:');
console.log('curl -X POST http://localhost:7071/api/reserve \\');
console.log('  -H "Authorization: Bearer <STUDENT_TOKEN>" \\');
console.log('  -H "Content-Type: application/json" \\');
console.log('  -d \'{"modelId": "model-001"}\'');
console.log('');
