#!/bin/bash

echo "=== Test Bill Oluşturuluyor ==="
echo ""

# Create Bill
BILL_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/admin/bills \
  -H "Content-Type: application/json" \
  -d '{
    "tableNumber": "15",
    "restaurantName": "Lezzet Durağı",
    "restaurantImage": "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800",
    "items": [
      {
        "name": "Adana Kebap",
        "quantity": 2,
        "unitPrice": 85.00
      },
      {
        "name": "Ayran",
        "quantity": 2,
        "unitPrice": 15.00
      },
      {
        "name": "Künefe",
        "quantity": 1,
        "unitPrice": 65.00
      }
    ],
    "subtotal": 265.00,
    "tax": 23.85,
    "serviceCharge": 13.25,
    "discount": 0,
    "grandTotal": 302.10
  }')

echo "Bill Response:"
echo "$BILL_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$BILL_RESPONSE"
echo ""

TABLE_ID=$(echo "$BILL_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['tableId'])" 2>/dev/null)

if [ -z "$TABLE_ID" ]; then
  echo "❌ Bill oluşturulamadı!"
  exit 1
fi

echo "✅ Bill oluşturuldu!"
echo "Table ID: $TABLE_ID"
echo ""

# Generate QR Token
echo "=== QR Token Oluşturuluyor ==="
QR_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/admin/qr/generate \
  -H "Content-Type: application/json" \
  -d "{
    \"tableId\": \"$TABLE_ID\",
    \"expiresInMinutes\": 60
  }")

echo "$QR_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$QR_RESPONSE"
echo ""

QR_TOKEN=$(echo "$QR_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['qrToken'])" 2>/dev/null)

if [ -z "$QR_TOKEN" ]; then
  echo "❌ QR token oluşturulamadı!"
  exit 1
fi

echo "✅ QR Token oluşturuldu!"
echo ""
echo "=========================================="
echo "Tarayıcıda bu URL'yi açın:"
echo ""
echo "http://localhost:5177/pay/$QR_TOKEN"
echo ""
echo "=========================================="
