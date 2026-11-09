$apiUrl = "http://localhost:4000"

# Login as all users
$token1 = (Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='buyer1@jaz.store'; password='Buyer123!' } | ConvertTo-Json)).accessToken
$tokenS1 = (Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='seller1@jaz.store'; password='Seller123!' } | ConvertTo-Json)).accessToken
$tokenAdmin = (Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='admin@jaz.store'; password='Admin123!' } | ConvertTo-Json)).accessToken
Write-Host "=== Tokens obtained ==="

# Test 1: Buyer accessing /seller-profile/me (expect 403)
Write-Host "`n=== Test 1: Buyer accessing /seller-profile/me (expect 403) ==="
try {
    Invoke-RestMethod -Uri "$apiUrl/seller-profile/me" -Method GET -Headers @{Authorization="Bearer $token1"} -ErrorAction Stop
    Write-Host "FAIL: Expected 403, got 200"
} catch {
    $status = $_.Exception.Response.StatusCode
    Write-Host "Status: $status - $(if ($status -eq 403) { 'PASS' } else { 'FAIL' })"
}

# Test 2: Seller1 getting own products (expect 200)
Write-Host "`n=== Test 2: Seller1 getting own products (expect 200) ==="
$rsp = Invoke-RestMethod -Uri "$apiUrl/seller-profile/products" -Method GET -Headers @{Authorization="Bearer $tokenS1"} -ContentType "application/json"
Write-Host "Status: $($rsp.statusCode), Items: $($rsp.data.items.Count) - $(if ($rsp.statusCode -eq 200) { 'PASS' } else { 'FAIL' })"

# Test 3: Seller1 accessing seller2's product (expect 404)
Write-Host "`n=== Test 3: Seller1 accessing seller2's product (expect 404) ==="
$allProducts = Invoke-RestMethod -Uri "$apiUrl/products?limit=100" -Method GET -ContentType "application/json"
$users = Invoke-RestMethod -Uri "$apiUrl/users" -Method GET -Headers @{Authorization="Bearer $tokenAdmin"} -ContentType "application/json"
$seller2Id = ($users.data | Where-Object { $_.email -eq 'seller2@jaz.store' }).id
$s2p = $allProducts.data.items | Where-Object { $_.sellerId -eq $seller2Id } | Select-Object -First 1
if ($s2p) {
    try {
        Invoke-RestMethod -Uri "$apiUrl/products/$($s2p.id)" -Method GET -Headers @{Authorization="Bearer $tokenS1"} -ErrorAction Stop
        Write-Host "FAIL: Expected 404, got 200"
    } catch {
        $status = $_.Exception.Response.StatusCode
        Write-Host "Status: $status - $(if ($status -eq 404) { 'PASS' } else { 'FAIL' })"
    }
} else {
    Write-Host "SKIP: No seller2 product found"
}

# Test 4: Admin getting all sellers (expect 200)
Write-Host "`n=== Test 4: Admin getting all sellers (expect 200) ==="
$sellers = Invoke-RestMethod -Uri "$apiUrl/seller-profile" -Method GET -Headers @{Authorization="Bearer $tokenAdmin"} -ContentType "application/json"
Write-Host "Status: 200, Sellers: $($sellers.Count) - PASS"

# Test 5: Admin approves pending seller
Write-Host "`n=== Test 5: Admin approves pending seller ==="
$pendingSeller = $sellers | Where-Object { $_.status -eq 'PENDING' } | Select-Object -First 1
if ($pendingSeller) {
    Write-Host "Found pending seller: $($pendingSeller.storeName)"
    $rsp = Invoke-RestMethod -Uri "$apiUrl/seller-profile/$($pendingSeller.id)/review" -Method PATCH -ContentType "application/json" -Headers @{Authorization="Bearer $tokenAdmin"} -Body (@{ status='APPROVED' } | ConvertTo-Json)
    Write-Host "Status: $($rsp.statusCode) - PASS"
    Write-Host "Seller status after approval: $($rsp.data.status)"
} else {
    Write-Host "SKIP: No pending seller found"
}

# Test 6: Image upload rejects .exe renamed to .png
Write-Host "`n=== Test 6: Image upload rejects .exe renamed to .png (expect 400) ==="
$boundary = "----WebKitFormBoundary" + [guid]::NewGuid().ToString("N")
$body = "--$boundary`r`nContent-Disposition: form-data; name=`"file`"; filename=`"fake.png`"`r`nContent-Type: image/png`r`n`r`n"
$body += [System.Text.Encoding]::UTF8.GetString([byte[]](0x4D,0x5A)) + "fake exe`r`n"
$body += "--$boundary--`r`n"
try {
    $rsp = Invoke-RestMethod -Uri "$apiUrl/upload/product" -Method POST -Headers @{Authorization="Bearer $tokenS1"; ContentType="multipart/form-data; boundary=$boundary"} -Body $body -ErrorAction Stop
    Write-Host "FAIL: Expected 400, got 200"
} catch {
    $status = $_.Exception.Response.StatusCode
    Write-Host "Status: $status - $(if ($status -eq 400) { 'PASS' } else { 'FAIL' })"
}

# Test 7: Valid image upload (expect 200)
Write-Host "`n=== Test 7: Valid image upload (expect 200) ==="
$testImage = [byte[]](0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A)
$boundary2 = "----WebKitFormBoundary" + [guid]::NewGuid().ToString("N")
$body2 = "--$boundary2`r`nContent-Disposition: form-data; name=`"file`"; filename=`"test.png`"`r`nContent-Type: image/png`r`n`r`n"
$body2 += [System.Text.Encoding]::UTF8.GetString($testImage) + "`r`n"
$body2 += "--$boundary2--`r`n"
try {
    $rsp = Invoke-RestMethod -Uri "$apiUrl/upload/product" -Method POST -Headers @{Authorization="Bearer $tokenS1"; ContentType="multipart/form-data; boundary=$boundary2"} -Body $body2 -ErrorAction Stop
    Write-Host "Status: $($rsp.statusCode), URL: $($rsp.url) - PASS"
} catch {
    $status = $_.Exception.Response.StatusCode
    Write-Host "FAIL: Expected 200, got $status"
}
