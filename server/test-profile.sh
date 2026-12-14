B=localhost:5000/api; J=jar.txt; H="Content-Type: application/json"; rm -f $J
echo "== verify"; curl -s -w "\n" -c $J -X POST $B/auth/customer/verify-otp -H "$H" -d "{\"email\":\"amitmallick837@gmail.com\",\"otp\":\"$1\",\"purpose\":\"login\"}"
echo "== whatsapp"; curl -s -w "\n" -b $J -X PATCH $B/profile/whatsapp -H "$H" -d '{"whatsappNumber":"+917319481073","altWhatsappNumber":"+919999999999"}'
echo "== addr 1"; curl -s -w "\n" -b $J -X POST $B/profile/addresses -H "$H" -d '{"label":"Hostel","line1":"Room 204, Block C, NIT Jalandhar","landmark":"Near main gate"}'
echo "== addr 2"; curl -s -w "\n" -b $J -X POST $B/profile/addresses -H "$H" -d '{"label":"Home","line1":"House 12, Kartarpur, Punjab"}'
echo "== addr 3 (expect 400)"; curl -s -w "\n" -b $J -X POST $B/profile/addresses -H "$H" -d '{"line1":"Third address should fail"}'
echo "== list (cookie)"; curl -s -w "\n" -b $J $B/profile/addresses
echo "== list (no cookie, expect 401)"; curl -s -w "\n" $B/profile/addresses
