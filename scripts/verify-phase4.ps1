$apiUrl = "http://localhost:4000"
$results = @()

function Test-Request {
    param($Method, $Url, $Body, $Token, $ExpectStatus)
    try {
        $headers = @{}
        if ($Token) { $headers["Authorization"] = "Bearer $Token" }
        if ($Body) { $headers["Content-Type"] = "application/json" }
        
        $rsp = Invoke-RestMethod -Uri $Url -Method $Method -Headers $headers -Body $Body -ErrorAction SilentlyContinue
        $status = $rsp.statusCode
        $actualStatus = if ($rsp.IsSuccessStatusCode) { 200 } elseif ($rsp.StatusCode -eq 404) { 404 } elseif ($rsp.StatusCode -eq 403) { 403 } else { $rsp.StatusCode }
        
        $pass = ($actualStatus -eq $ExpectStatus)
        $results += [PSCustomObject]@{ Test = $Method + " " + $Url; Expected = $ExpectStatus; Actual = $actualStatus; Pass = $pass }
        return $rsp
    } catch {
        $results += [PSCustomObject]@{ Test = $Method + " " + $Url; Expected = $ExpectStatus; Actual = "ERROR"; Pass = $false }
        return $null
    }
}

# 1. Login as buyer1
Write-Host "=== Logging in as buyer1 ==="
$rsp = Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='buyer1@jaz.store'; password='Buyer123!' } | ConvertTo-Json)
$token1 = $rsp.accessToken
Write-Host "buyer1 token: $token1"

# 2. Login as seller1
Write-Host "=== Logging in as seller1 ==="
$rsp = Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='seller1@jaz.store'; password='Seller123!' } | ConvertTo-Json)
$tokenS1 = $rsp.accessToken
Write-Host "seller1 token: $tokenS1"

# 3. Login as admin
Write-Host "=== Logging in as admin ==="
$rsp = Invoke-RestMethod -Uri "$apiUrl/auth/login" -Method POST -ContentType "application/json" -Body (@{ email='admin@jaz.store'; password='Admin123!' } | ConvertTo-Json)
$tokenAdmin = $rsp.accessToken
Write-Host "admin token: $tokenAdmin"

# 4. Buyer tries to access /seller-profile/me (should be 403)
Write-Host "=== Buyer accessing /seller-profile/me (expect 403) ==="
Test-Request -Method GET -Url "$apiUrl/seller-profile/me" -Token $token1 -ExpectStatus 403

# 5. Buyer tries to access /admin/overview (should 404 since no such API route, but /seller-profile is 403)
Write-Host "=== Buyer accessing seller-profile/products (expect 403) ==="
Test-Request -Method GET -Url "$apiUrl/seller-profile/products" -Token $token1 -ExpectStatus 403

# 6. Seller1 gets their own products
Write-Host "=== Seller1 getting own products (expect 200) ==="
Test-Request -Method GET -Url "$apiUrl/seller-profile/products" -Token $tokenS1 -ExpectStatus 200

# 7. Seller1 tries to access seller2's product via products API (should be 404)
Write-Host "=== Get all products to find seller2's product (expect 200) ==="
$allProducts = Invoke-RestMethod -Uri "$apiUrl/products?limit=100" -Method GET -ContentType "application/json"
$seller2Product = $allProducts.data.items | Where-Object { $_.sellerId -eq (Invoke-RestMethod -Uri "$apiUrl/users" -Method GET -Headers @{Authorization="Bearer $tokenAdmin"}).data | Where-Object { $_.email -eq 'seller2@jaz.store' } | Select-Object -ExpandProperty id }
if ($seller2Product) {
    $s2p = $seller2Product[0]
    Write-Host "Found seller2 product: $($s2p.id) - $($s2p.name)"
    Test-Request -Method GET -Url "$apiUrl/products/$($s2p.id)" -Token $tokenS1 -ExpectStatus 404
}

# 8. Seller1 edits own product (should be 200)
Write-Host "=== Seller1 editing own product (expect 200) ==="
$s1p = $allProducts.data.items | Where-Object { $_.sellerId -eq (Invoke-RestMethod -Uri "$apiUrl/users" -Method GET -Headers @{Authorization="Bearer $tokenAdmin"}).data | Where-Object { $_.email -eq 'seller1@jaz.store' } | Select-Object -ExpandProperty id } | Select-Object -First 1
if ($s1p) {
    $rsp = Invoke-RestMethod -Uri "$apiUrl/products/$($s1p.id)" -Method PATCH -ContentType "application/json" -Headers @{Authorization="Bearer $tokenS1"} -Body (@{ name="Updated Product Name" } | ConvertTo-Json)
    Write-Host "Seller1 edit own product: $($rsp.statusCode)"
}

# 9. Admin approves pending seller
Write-Host "=== Admin getting all sellers (expect 200) ==="
$sellers = Invoke-RestMethod -Uri "$apiUrl/seller-profile" -Method GET -Headers @{Authorization="Bearer $tokenAdmin"} -ContentType "application/json"
$pendingSeller = $sellers | Where-Object { $_.status -eq 'PENDING' } | Select-Object -First 1
if ($pendingSeller) {
    Write-Host "Found pending seller: $($pendingSeller.id) - $($pendingSeller.storeName)"
    $rsp = Invoke-RestMethod -Uri "$apiUrl/seller-profile/$($pendingSeller.id)/review" -Method PATCH -ContentType "application/json" -Headers @{Authorization="Bearer $tokenAdmin"} -Body (@{ status='APPROVED' } | ConvertTo-Json)
    Write-Host "Admin approved seller: $($rsp.statusCode)"
}

# 10. Image upload rejects .exe renamed to .png
Write-Host "=== Image upload rejects .exe renamed to .png (expect 400) ==="
# Create a fake exe file renamed to .png
$fakeExe = [System.Text.Encoding]::ASCII.GetBytes("MZ`$fake exe content`r`n")
$fileBytes = [System.IO.File]::ReadAllBytes("C:\dev\jaz-store/web/src/app/seller/products/page.tsx")
# Just test with a small fake png that's actually an exe
$boundary = "----WebKitFormBoundary" + [guid]::NewGuid().ToString("N")
$body = "--$boundary`r`nContent-Disposition: form-data; name=`"file`"; filename=`"fake.png`"`r`nContent-Type: image/png`r`n`r`n"
$body += [System.Text.Encoding]::UTF8.GetString([byte[]](0x4D,0x5A)) + "fake exe`r`n"
$body += "--$boundary--`r`n"
try {
    $rsp = Invoke-RestMethod -Uri "$apiUrl/upload/product" -Method POST -Headers @{Authorization="Bearer $tokenS1"; ContentType="multipart/form-data; boundary=$boundary"} -Body $body -ErrorAction SilentlyContinue
    Write-Host "Fake png upload status: $($rsp.StatusCode)"
} catch {
    Write-Host "Fake png upload error (expected): $($_.Exception.Response.StatusCode)"
}

# 10b. Valid image upload should succeed
Write-Host "=== Valid image upload (expect 200) ==="
$testImage = [byte[]](0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A) # PNG header
$boundary2 = "----WebKitFormBoundary" + [guid]::NewGuid().ToString("N")
$body2 = "--$boundary2`r`nContent-Disposition: form-data; name=`"file`"; filename=`"test.png`"`r`nContent-Type: image/png`r`n`r`n"
$body2 += [System.Text.Encoding]::UTF8.GetString($testImage) + "`r`n"
$body2 += "--$boundary2--`r`n"
try {
    $rsp = Invoke-RestMethod -Uri "$apiUrl/upload/product" -Method POST -Headers @{Authorization="Bearer $tokenS1"; ContentType="multipart/form-data; boundary=$boundary2"} -Body $body2 -ErrorAction SilentlyContinue
    Write-Host "Valid png upload status: $($rsp.StatusCode)"
    if ($rsp.url) { Write-Host "Uploaded URL: $($rsp.url)" }
} catch {
    Write-Host "Valid png upload error: $($_.Exception.Response.StatusCode)"
}

# Summary
Write-Host ""
Write-Host "=== SUMMARY ==="
$passed = $results | Where-Object { $_.Pass -eq $true } | Measure-Object | Select-Object -ExpandProperty Count
$failed = $results | Where-Object { $_.Pass -eq $false } | Measure-Object | Select-Object -ExpandProperty Count
Write-Host "Passed: $passed / $($results.Count)"
$results | Where-Object { $_.Pass -eq $false } | ForEach-Object { Write-Host "  FAIL: $($_.Test) - Expected $($_.Expected), Got $($_.Actual)" }
