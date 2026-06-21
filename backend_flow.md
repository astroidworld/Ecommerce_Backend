# E-Commerce Backend System Flow & API UI Mapping

This document details the complete backend workflow, API endpoints, payload contracts, validation logic, and authentication sequences. It maps these flows directly to the required UI screens and states to guide the design and implementation of frontend screens.

---

## 🔑 System Architecture & Roles

The system supports two user categories:
1. **User (Customer)**: Standard customer authentication (sign-up, login).
2. **Seller**: A multi-step onboarding process requiring email & phone OTP verifications, business detail collection, two-factor authentication (2FA) setup/verification, and document uploads for platform approval.

* **Base URL**: `http://localhost:5000`
* **Swagger API Docs**: `http://localhost:5000/api-docs`

---

## 🔄 User Authentication Flow

### Flow Overview
```mermaid
sequenceDiagram
    actor Client as User Client
    participant API as Auth API (/api/auth)
    participant DB as MongoDB

    Note over Client, API: User Registration
    Client->>API: POST /register (firstName, lastName, email, password)
    DB->>API: Check unique email
    API->>DB: Save User (hashed password)
    API-->>Client: 201 Created (user details, session token)

    Note over Client, API: User Login
    Client->>API: POST /login (email, password)
    API->>DB: Fetch user (verify hash)
    API-->>Client: 200 OK (user details, session token)
```

### 1. User Registration
* **Endpoint**: `POST /api/auth/register`
* **Payload**:
  ```json
  {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "password": "SecureP@ss123"
  }
  ```
* **Validations**:
  * All fields are required.
  * `email` must be a valid email format.
  * Unique email check.
* **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "_id": "60d0fe4f5311236168a109ca",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com",
        "createdAt": "2026-06-21T15:00:00.000Z",
        "updatedAt": "2026-06-21T15:00:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```
* **Error Response (400 Bad Request)**:
  ```json
  {
    "success": false,
    "message": "User already exists"
  }
  ```

### 2. User Login
* **Endpoint**: `POST /api/auth/login`
* **Payload**:
  ```json
  {
    "email": "john.doe@example.com",
    "password": "SecureP@ss123"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "_id": "60d0fe4f5311236168a109ca",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com",
        "createdAt": "2026-06-21T15:00:00.000Z",
        "updatedAt": "2026-06-21T15:00:00.000Z"
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
  ```
* **Error Response (400 Bad Request)**:
  ```json
  {
    "success": false,
    "message": "Invalid credentials"
  }
  ```

---

## 🛠️ Seller Onboarding & Authentication Flow (Detailed)

Seller onboarding is highly secure, consisting of:
1. **Pre-Registration Contacts Verification** (Email & Phone OTPs)
2. **Account Registration** (Business detail validation using verified tokens)
3. **Multi-Factor Login** (Credentials -> 2FA verification/setup)
4. **Document Upload** (Cloudinary uploads for profile, Aadhaar, PAN, and optional GST certificates)

### 1. Pre-Registration Verification Flow
Before a seller can submit the registration form, they must verify both their email address and phone number via a 6-digit OTP code.

```mermaid
sequenceDiagram
    actor Client as Seller Client
    participant API as Seller API
    participant OTP as OTP Service

    Note over Client, API: Step 1a: Email OTP Request
    Client->>API: POST /send-email-otp (email)
    API->>OTP: Generate & send 6-digit OTP
    API-->>Client: 200 OK (OTP Sent)

    Note over Client, API: Step 1b: Verify Email OTP
    Client->>API: POST /verify-email (email, otp)
    API->>OTP: Verify OTP
    API-->>Client: 200 OK (Returns emailToken, valid for 15 mins)

    Note over Client, API: Step 2a: Phone OTP Request
    Client->>API: POST /send-phone-otp (phoneNumber)
    API->>OTP: Generate & send 6-digit OTP
    API-->>Client: 200 OK (OTP Sent)

    Note over Client, API: Step 2b: Verify Phone OTP
    Client->>API: POST /verify-phone (phoneNumber, otp)
    API->>OTP: Verify OTP
    API-->>Client: 200 OK (Returns phoneToken, valid for 15 mins)
```

#### A. Send Email OTP
* **Endpoint**: `POST /api/seller/send-email-otp`
* **Payload**:
  ```json
  { "email": "jane.smith@example.com" }
  ```
* **Response**: `200 OK` (Or `400 Bad Request` if email is already registered)
* **Dev/Mock Mode Note**: In development environments where SMTP is mock, the generated OTP is printed to the server terminal.

#### B. Verify Email OTP
* **Endpoint**: `POST /api/seller/verify-email`
* **Payload**:
  ```json
  {
    "email": "jane.smith@example.com",
    "otp": "123456"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Email verified successfully",
    "data": {
      "emailToken": "eyJhbGciOiJIUzI1..." // JWT verification token (expires in 15 mins)
    }
  }
  ```

#### C. Send Phone OTP
* **Endpoint**: `POST /api/seller/send-phone-otp`
* **Payload**:
  ```json
  { "phoneNumber": "+1234567890" }
  ```
* **Response**: `200 OK` (Or `400 Bad Request` if number is already registered)
* **Dev/Mock Mode Note**: If Twilio is not configured, the mock code prints to the server terminal.

#### D. Verify Phone OTP
* **Endpoint**: `POST /api/seller/verify-phone`
* **Payload**:
  ```json
  {
    "phoneNumber": "+1234567890",
    "otp": "654321"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Phone number verified successfully",
    "data": {
      "phoneToken": "eyJhbGciOiJIUzI1..." // JWT verification token (expires in 15 mins)
    }
  }
  ```

---

### 2. Seller Account Registration
Once both verification tokens are obtained, the user can submit the main registration form.

* **Endpoint**: `POST /api/seller/register`
* **Payload**:
  ```json
  {
    "firstName": "Jane",
    "middleName": "Marie", // Optional
    "lastName": "Smith",
    "country": "USA",
    "countryCode": "+1",
    "phoneNumber": "+1234567890",
    "email": "jane.smith@example.com",
    "password": "SellerP@ss99",
    "emailToken": "eyJhbGciOi...", // Received from Verify Email OTP
    "phoneToken": "eyJhbGciOi...", // Received from Verify Phone OTP
    "isBusinessRegistered": true,   // true for registered company, false for individual
    "gstNumber": "27ABCDE1234F1Z1", // Required if isBusinessRegistered is true
    "panNumber": "ABCDE1234F",      // Required if isBusinessRegistered is false
    "acceptedTerms": true
  }
  ```
* **Validation Rules**:
  * Form fields cannot be empty.
  * `acceptedTerms` must be `true`.
  * **GST Regex Check (for registered business)**: `/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/`
  * **PAN Regex Check (for individual)**: `/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/`
  * Validates that the submitted email matches the email used in `emailToken`.
  * Validates that the submitted phone matches the phone used in `phoneToken`.
* **Success Response (201 Created)**:
  ```json
  {
    "success": true,
    "message": "Seller registered successfully",
    "data": {
      "seller": {
        "_id": "60d0fe4f5311236168a109cb",
        "firstName": "Jane",
        "middleName": "Marie",
        "lastName": "Smith",
        "country": "USA",
        "countryCode": "+1",
        "phoneNumber": "+1234567890",
        "email": "jane.smith@example.com",
        "isEmailVerified": true,
        "isPhoneVerified": true,
        "isBusinessRegistered": true,
        "gstNumber": "27ABCDE1234F1Z1",
        "panNumber": null,
        "verified": false,
        "twoFactorEnabled": false,
        "verificationStatus": "not_started"
      },
      "token": "eyJhbGciOi..." // General session JWT token
    }
  }
  ```

---

### 3. Seller Multi-Factor Login Flow
Sellers are forced to log in via a multi-factor sequence. The initial login response informs the client if they need to setup 2FA or verify it, returning a short-lived `tempToken`.

```mermaid
sequenceDiagram
    actor Client as Seller Client
    participant API as Seller API
    participant 2FA as Authenticator App

    Client->>API: POST /login (emailOrPhone, password)
    API-->>Client: 200 OK (tempToken, twoFactorSetupRequired, twoFactorVerifyRequired)

    alt Setup 2FA (First Login)
        Client->>API: POST /2fa/setup (Authorization: Bearer tempToken)
        API-->>Client: 200 OK (qrCodeUrl, secret)
        Client->>2FA: Scan QR Code
        2FA-->>Client: Generate 6-digit TOTP
        Client->>API: POST /2fa/verify-setup (Authorization: Bearer tempToken, body: code)
        API-->>Client: 200 OK (Full session token + Seller profiles)
    else Verify 2FA (Subsequent Logins)
        2FA-->>Client: Get 6-digit TOTP
        Client->>API: POST /2fa/verify (Authorization: Bearer tempToken, body: code)
        API-->>Client: 200 OK (Full session token + Seller profiles)
    end
```

#### A. Initial Credentials Submission
* **Endpoint**: `POST /api/seller/login`
* **Payload**:
  ```json
  {
    "emailOrPhone": "jane.smith@example.com",
    "password": "SellerP@ss99"
  }
  ```
* **Success Response (200 OK)**:
  * **Case 1: Setup Required (First Login)**:
    ```json
    {
      "success": true,
      "message": "Credentials verified. 2FA Setup required.",
      "data": {
        "twoFactorSetupRequired": true,
        "twoFactorVerifyRequired": false,
        "tempToken": "eyJhbGciOi..." // Valid for 15 minutes only
      }
    }
    ```
  * **Case 2: Verify Required (2FA already activated)**:
    ```json
    {
      "success": true,
      "message": "Credentials verified. 2FA Verification required.",
      "data": {
        "twoFactorSetupRequired": false,
        "twoFactorVerifyRequired": true,
        "tempToken": "eyJhbGciOi..." // Valid for 15 minutes only
      }
    }
    ```

#### B. Setup 2FA (Returns QR Code)
* **Endpoint**: `POST /api/seller/2fa/setup`
* **Headers**: `Authorization: Bearer <tempToken>`
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "2FA setup initiated successfully",
    "data": {
      "qrCodeUrl": "data:image/png;base64,iVBORw0KGgoAAA...", // Base64 image url
      "secret": "JBSWY3DPEHPK3PXP" // For manual entry in Authenticator apps
    }
  }
  ```

#### C. Confirm 2FA Setup (First time activation)
* **Endpoint**: `POST /api/seller/2fa/verify-setup`
* **Headers**: `Authorization: Bearer <tempToken>`
* **Payload**:
  ```json
  { "code": "123456" }
  ```
* **Success Response (200 OK - Activates account + logs in)**:
  ```json
  {
    "success": true,
    "message": "2FA setup verified and activated",
    "data": {
      "seller": { ... },
      "token": "eyJhbGciOi..." // Full access session JWT token
    }
  }
  ```

#### D. Verify 2FA (For normal login)
* **Endpoint**: `POST /api/seller/2fa/verify`
* **Headers**: `Authorization: Bearer <tempToken>`
* **Payload**:
  ```json
  { "code": "123456" }
  ```
* **Success Response (200 OK - Logs in)**:
  ```json
  {
    "success": true,
    "message": "2FA login verification successful",
    "data": {
      "seller": { ... },
      "token": "eyJhbGciOi..." // Full access session JWT token
```

---

### 4. Seller Verification Documents Upload
After successful login using the full access token, the seller must upload verification documents.

* **Endpoint**: `POST /api/seller/upload-documents`
* **Headers**:
  * `Authorization: Bearer <sessionToken>` (Must be full access token)
  * `Content-Type: multipart/form-data`
* **Files (Form fields)**:
  * `profilePhoto` (Required - JPEG/PNG/WebP/PDF, max 5MB)
  * `panCardDoc` (Required - JPEG/PNG/WebP/PDF, max 5MB)
  * `adharCardDoc` (Required - JPEG/PNG/WebP/PDF, max 5MB)
  * `gstCertificateDoc` (Required **only** if `isBusinessRegistered` is true - JPEG/PNG/WebP/PDF, max 5MB)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Documents uploaded successfully",
    "data": {
      "_id": "60d0fe4f5311236168a109cb",
      "profilePhoto": "http://res.cloudinary.com/...",
      "panCardDoc": "http://res.cloudinary.com/...",
      "adharCardDoc": "http://res.cloudinary.com/...",
      "gstCertificateDoc": "http://res.cloudinary.com/...", // or null
      "verificationStatus": "pending"
    }
  }
  ```

---

## 🖥️ UI Screens & State Flow Specification

To fully implement the backend capabilities, the frontend application requires the following screens and view states.

### 1. User Auth Screens

#### Screen U1: User Registration
* **Input Fields**: First Name (`text`), Last Name (`text`), Email Address (`email`), Password (`password`).
* **Actions**: Register Button -> triggers `POST /api/auth/register`.
* **State Updates**: On success, saves token to local storage and routes user to the Customer Home Screen.

#### Screen U2: User Login
* **Input Fields**: Email Address (`email`), Password (`password`).
* **Actions**: Login Button -> triggers `POST /api/auth/login`.
* **State Updates**: On success, saves token to local storage and routes user to Customer Dashboard/Home.

---

### 2. Seller Authentication & Onboarding Screens

#### Screen S1: Seller Pre-Verification (Send OTP)
* **Role**: Verify communication channels prior to displaying registration form.
* **Layout/Subsections**:
  * **Email Section**: Input email, action button "Send Email OTP". On click, triggers `POST /api/seller/send-email-otp`. Once verified, disabled and green checked.
  * **Phone Section**: Input country selector (`+1`, `+91`, etc.), Phone number (`text`), action button "Send Phone OTP". On click, triggers `POST /api/seller/send-phone-otp`. Once verified, disabled and green checked.
* **Transition**: A "Proceed to Registration" button is enabled **only** when both items have been marked verified. It passes the obtained `emailToken` and `phoneToken` state variables down.

#### Screen S2: OTP Input Sub-modal
* **Role**: Rendered dynamically when an OTP is sent.
* **Input Fields**: 6-digit OTP code (`text`/`number` code input).
* **Actions**:
  * "Verify" Button: Calls `/verify-email` or `/verify-phone` depending on context. Saves the corresponding token (`emailToken` or `phoneToken`).
  * "Resend OTP": Re-calls the OTP send endpoints.
* **Transitions**: Closes sub-modal on success, updating Screen S1's verification status.

#### Screen S3: Seller Register Details Form
* **Role**: Detailed demographic and business information form.
* **Input Fields**:
  * Personal: First Name (`text`), Middle Name (`text`, optional), Last Name (`text`), Country (`text`/select).
  * Password: Password (`password`), Confirm Password (`password`).
  * Business Registration Type Toggle: "Registered Business" vs. "Individual/Sole Proprietorship".
  * Dynamic Business Input (based on toggle):
    * If Registered Business: GST Number (`text`, uppercase, 15 chars).
    * If Individual: PAN Number (`text`, uppercase, 10 chars).
  * Checkbox: "I accept the Platform Terms and Conditions" (required).
* **Actions**: "Submit Registration" -> calls `POST /api/seller/register` supplying all fields + pre-verified `emailToken` and `phoneToken`.
* **Transitions**: Routes to Login Screen (Screen S4) on success with a confirmation alert.

#### Screen S4: Seller Login
* **Input Fields**: Email Address or Phone Number (`text`), Password (`password`).
* **Actions**: "Login" -> calls `POST /api/seller/login`.
* **Flow Redirects**:
  * Saves returned `tempToken` in temporary memory.
  * If `twoFactorSetupRequired === true` -> Route to Screen S5 (2FA Setup).
  * If `twoFactorVerifyRequired === true` -> Route to Screen S6 (2FA Verification).

#### Screen S5: Seller 2FA Setup
* **Role**: Generates and registers 2FA authenticator secret key.
* **Actions on Load**: Calls `POST /api/seller/2fa/setup` using the `tempToken` as Bearer header.
* **UI Elements**:
  * QR Code Base64 Image: Displayed prominently.
  * Secret key text container: With "Copy to Clipboard" utility.
  * Text input: Enter 6-digit verification code.
* **Actions**: "Verify and Enable" Button -> calls `POST /api/seller/2fa/verify-setup` with code.
* **Transitions**: Stores the returned full-access session token and routes to Document Upload screen (Screen S7) if documents aren't uploaded, or Seller Dashboard if they are.

#### Screen S6: Seller 2FA Verification (OTP Input)
* **Role**: Standard 2FA challenge page for subsequent logins.
* **UI Elements**: 6-digit OTP code input.
* **Actions**: "Submit" -> calls `POST /api/seller/2fa/verify` using `tempToken` in headers and code in body.
* **Transitions**: Stores full session token and redirects to dashboard (Screen S8).

#### Screen S7: Document Upload Screen
* **Role**: Upload identity verification files. Needs active authorization token.
* **Input Fields (File Selectors)**:
  * Profile Photo (`file`, JPG/PNG/WebP/PDF limit 5MB)
  * PAN Card Document (`file`, JPG/PNG/WebP/PDF limit 5MB)
  * Aadhaar Card Document (`file`, JPG/PNG/WebP/PDF limit 5MB)
  * GST Certificate (`file`, required only if registered business profile)
* **Actions**: "Upload Documents" -> calls `POST /api/seller/upload-documents` (as multipart/form-data with session token header).
* **Transitions**: Shows loading progress indicator, then redirects to dashboard pending state (Screen S8) on success.

#### Screen S8: Seller Dashboard (Status View)
* **Role**: Portal landing page. Displays onboarding progress state.
* **Conditional States**:
  * **Not Started**: If `verificationStatus === "not_started"`, show an alert/button prompting them to Upload Verification Documents (redirects to Screen S7).
  * **Pending Verification**: If `verificationStatus === "pending"`, show a lock screen overlay with a message: *"Your documents are currently under review. Our administrative team will verify your account within 24-48 hours. Most actions are locked."*
  * **Rejected**: If `verificationStatus === "rejected"`, display rejection banner explaining that verification was rejected and provide a button to re-upload documents.
  * **Approved (Active)**: Full dashboard access. Enables product catalog management, order listings, analytics panel, and business configuration views.
