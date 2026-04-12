#!/bin/bash

echo "=== QR Ödeme Sistemi Test ==="
echo ""

# 1. Create Bill
echo "1. Test hesabı oluşturuluyor..."
BILL_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/admin/bills \
  -H "Content-Type: application/json" \
  -d '{
    "tableNumber": "12",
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

echo "$BILL_RESPONSE" | jq '.'
TABLE_ID=$(echo "$BILL_RESPONSE" | jq -r '.tableId')
echo ""
echo "Masa ID: $TABLE_ID"
echo ""

# 2. Generate QR Token
echo "2. QR token oluşturuluyor..."
QR_RESPONSE=$(curl -s -X POST http://localhost:3000/api/v1/admin/qr/generate \
  -H "Content-Type: application/json" \
  -d "{
    \"tableId\": \"$TABLE_ID\",
    \"expiresInMinutes\": 60
  }")

echo "$QR_RESPONSE" | jq '.'
QR_TOKEN=$(echo "$QR_RESPONSE" | jq -r '.qrToken')
echo ""
echo "=== BAŞARILI ==="
echo ""
echo "Tarayıcıda bu URL'yi açın:"
echo "http://localhost:5177/pay/$QR_TOKEN"
echo ""
