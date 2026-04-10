/**
 * QR Token Generator Script
 * Generates signed QR tokens for testing
 */

const crypto = require('crypto');

// Config (from .env)
const QR_TOKEN_SECRET = process.env.QR_TOKEN_SECRET || 'dev-qr-token-secret-change-in-production-12345678';

function generateSignedToken(data, secret) {
  const timestamp = Date.now();
  const payload = JSON.stringify({ data, timestamp });
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  
  const token = Buffer.from(payload).toString('base64url');
  return `${token}.${signature}`;
}

async function main() {
  // Get table ID from command line or use default
  const tableIdArg = process.argv[2];
  
  if (!tableIdArg) {
    console.log('\n📋 Usage:');
    console.log('  node scripts/generate-qr-token.js <tableId>');
    console.log('\n💡 Tip: Get table IDs from database:');
    console.log('  SELECT id, number FROM tables;');
    console.log('\nExample:');
    console.log('  node scripts/generate-qr-token.js abc-123-uuid\n');
    process.exit(1);
  }

  const tableId = tableIdArg;
  const token = generateSignedToken({ tableId }, QR_TOKEN_SECRET);

  console.log('\n✅ QR Token Generated!\n');
  console.log('Table ID:', tableId);
  console.log('\nToken:');
  console.log(token);
  console.log('\n📤 Test with:');
  console.log(`
POST http://localhost:3000/api/v1/public/qr/validate
Content-Type: application/json

{
  "token": "${token}"
}
  `);
  console.log('⏰ Token expires in 30 minutes\n');
}

main().catch(console.error);
