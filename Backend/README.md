# /users/register

This endpoint allows a new user to register.

## Description

• Method: POST  
• URL: /users/register  
• Access: Public

## Request Body

• fullname.firstname (string, minimum length 3)  
• fullname.lastname (string, minimum length 3)  
• email (valid email string)  
• password (string, minimum length 5)

## Possible Responses

• 201: Registration successful (returns token and user data)  
• 400: Validation errors or missing fields  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 201,
  "message": "Registration successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "60d0fe4f5311236168a109ca",
      "fullname": {
        "firstname": "John",
        "lastname": "Doe"
      },
      "email": "john.doe@example.com"
    }
  }
}
```

### Error Response

```json
{
  "status": 400,
  "message": "Validation errors",
  "errors": [
    {
      "field": "email",
      "message": "Email is invalid"
    },
    {
      "field": "password",
      "message": "Password must be at least 5 characters long"
    }
  ]
}
```

## /users/login

This endpoint allows a user to log in.

## Description

• Method: POST  
• URL: /users/login  
• Access: Public

## Request Body

• email (valid email string)  
• password (string, minimum length 8)

## Possible Responses

• 200: Login successful  
• 400: Validation errors or missing fields  
• 401: Invalid email or password  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "60d0fe4f5311236168a109ca",
      "fullname": {
        "firstname": "John",
        "lastname": "Doe"
      },
      "email": "john.doe@example.com"
    }
  }
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Invalid email or password"
}
```

## /users/profile

This endpoint allows a user to get their profile information.

## Description

• Method: GET  
• URL: /users/profile  
• Access: Private (requires authentication)

## Possible Responses

• 200: Profile retrieved successfully  
• 401: Unauthorized (if the user is not authenticated)  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "60d0fe4f5311236168a109ca",
    "fullname": {
      "firstname": "John",
      "lastname": "Doe"
    },
    "email": "john.doe@example.com"
  }
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Unauthorized"
}
```

## /users/logout

This endpoint allows a user to log out.

## Description

• Method: GET  
• URL: /users/logout  
• Access: Private (requires authentication)

## Possible Responses

• 200: Logout successful  
• 401: Unauthorized (if the user is not authenticated)  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Logged out"
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Unauthorized"
}
```


## /captains/register

This endpoint allows a new captain to register.

## Description

• Method: POST  
• URL: /captains/register  
• Access: Public

## Request Body

• fullname.firstname (string, minimum length 3)  
• fullname.lastname (string, minimum length 3)  
• email (valid email string)  
• password (string, minimum length 6)  
• vehicle.color (string, minimum length 3)  
• vehicle.plate (string, minimum length 3)  
• vehicle.capacity (integer, minimum value 1)  
• vehicle.vehicleType (string, one of 'car', 'motorcycle', 'auto')

## Possible Responses

• 201: Registration successful (returns token and captain data)  
• 400: Validation errors or missing fields  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 201,
  "message": "Registration successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "captain": {
      "id": "60d0fe4f5311236168a109ca",
      "fullname": {
        "firstname": "John",
        "lastname": "Doe"
      },
      "email": "john.doe@example.com",
      "vehicle": {
        "color": "Red",
        "plate": "ABC123",
        "capacity": 4,
        "vehicleType": "car"
      }
    }
  }
}
```

### Error Response

```json
{
  "status": 400,
  "message": "Validation errors",
  "errors": [
    {
      "field": "email",
      "message": "Email is invalid"
    },
    {
      "field": "password",
      "message": "Password must be at least 6 characters long"
    }
  ]
}
```

## /captains/login

This endpoint allows a captain to log in.

## Description

• Method: POST  
• URL: /captains/login  
• Access: Public

## Request Body

• email (valid email string)  
• password (string, minimum length 6)

## Possible Responses

• 200: Login successful  
• 400: Validation errors or missing fields  
• 401: Invalid email or password  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "captain": {
      "id": "60d0fe4f5311236168a109ca",
      "fullname": {
        "firstname": "John",
        "lastname": "Doe"
      },
      "email": "john.doe@example.com",
      "vehicle": {
        "color": "Red",
        "plate": "ABC123",
        "capacity": 4,
        "vehicleType": "car"
      }
    }
  }
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Invalid email or password"
}
```

## /captains/profile

This endpoint allows a captain to get their profile information.

## Description

• Method: GET  
• URL: /captains/profile  
• Access: Private (requires authentication)

## Possible Responses

• 200: Profile retrieved successfully  
• 401: Unauthorized (if the captain is not authenticated)  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "60d0fe4f5311236168a109ca",
    "fullname": {
      "firstname": "John",
      "lastname": "Doe"
    },
    "email": "john.doe@example.com",
    "vehicle": {
      "color": "Red",
      "plate": "ABC123",
      "capacity": 4,
      "vehicleType": "car"
    }
  }
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Unauthorized"
}
```

## /captains/logout

This endpoint allows a captain to log out.

## Description

• Method: GET  
• URL: /captains/logout  
• Access: Private (requires authentication)

## Possible Responses

• 200: Logout successful  
• 401: Unauthorized (if the captain is not authenticated)  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Logged out"
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Unauthorized"
}
```

## /rides/get-fare

This endpoint allows a user to get the fare estimate for a ride.

## Description

• Method: GET  
• URL: /rides/get-fare  
• Access: Private (requires authentication)

## Query Parameters

• pickup (string, minimum length 3)  
• destination (string, minimum length 3)

## Possible Responses

• 200: Fare retrieved successfully  
• 400: Validation errors or missing fields  
• 401: Unauthorized (if the user is not authenticated)  
• 500: Server error

## Example Response

### Success Response

```json
{
  "status": 200,
  "message": "Fare retrieved successfully",
  "data": {
    "auto": 150,
    "car": 250,
    "bike": 100
  }
}
```

### Error Response

```json
{
  "status": 401,
  "message": "Unauthorized"
}
```

---

# Extended Account, Safety, Notifications & Wired Dispatch APIs

All existing endpoints above remain unchanged and backwards-compatible. The sections below document the new MongoDB schemas, wired dispatch rules, real-time notifications, SOS alerts, live trip sharing, and KYC document endpoints.

## MongoDB Collections & Schema Updates

No manual migration or destructive drop is needed — Mongoose automatically creates the new collections and applies defaults for existing documents.

1. **`users`** (`Backend/models/user.model.js`)
   - Added fields: `avatar`, `phone`, `gender`, `dob`, `emergencyContact { name, phone, relation }`, `savedPlaces[] { label, address, type, coords }`, and `preferences` (`defaultPayment`, `upiId`, `language`, `ridePinEnabled`, `shareLiveLocation`, `sosAutoAlert`, `audioSafety`, `notifyRideUpdates`, `notifyReceipts`, `notifySafety`, `notifyPromos`, `accessibilityNeed`, `quietRide`, `acPreference`, `communicationPref`).
2. **`captains`** (`Backend/models/captain.model.js`)
   - Added fields: `avatar`, `phone`, `city`, `gender`, `dob`, `vehicle.year`, `vehicle.acAvailable`, `documents.{drivingLicense,rc,insurance,puc,permit} { number, expiry, imageData, submittedAt, reviewedAt, reviewNote, status }`, `payout { method, upiId, accountHolder, bankName, accountNumberLast4, ifsc, instantPayoutEnabled }`, `emergencyContact`, and `preferences` (`language`, `autoAcceptRides`, `maxPickupKm`, `homeDestination`, `navigationApp`, `soundAlerts`, `vibrationAlerts`, `nightShiftMode`, `womenSafetyPriority`, `sosAutoAlert`, `shareLiveLocation`, `acceptCash`, `acceptUpi`, `notifyRideRequests`, `notifyEarnings`, `notifyDocuments`, `notifyPromos`).
3. **`rides`** (`Backend/models/ride.model.js`)
   - Added fields: `paymentMethod`, `paymentStatus`, `otpRequired`, `riderPreferences`, `shareToken`, `audioCheckInActive`, `sosTriggered`.
4. **`notifications`** (new collection — `Backend/models/notification.model.js`)
   - Stores persisted in-app notifications scoped by `(recipient, recipientRole)` with `category` (`ride`, `receipt`, `safety`, `promo`, `earnings`, `document`), `title`, `body`, `meta`, `read`, `createdAt`.
5. **`sosalerts`** (new collection — `Backend/models/sosAlert.model.js`)
   - Stores SOS emergency triggers with `reporter`, `reporterRole`, `ride`, `location`, `emergencyContact`, `audioNoteAttached`, `message`, `status` (`active`|`resolved`), `resolvedAt`.

### MongoDB Indexes (auto-created by Mongoose on startup)
```js
db.notifications.createIndex({ recipient: 1, recipientRole: 1, createdAt: -1 })
db.notifications.createIndex({ recipient: 1, recipientRole: 1, read: 1 })
db.sosalerts.createIndex({ reporter: 1, reporterRole: 1, createdAt: -1 })
db.sosalerts.createIndex({ status: 1, createdAt: -1 })
db.rides.createIndex({ shareToken: 1 }, { sparse: true })
```

### Optional Environment Variable
```env
ADMIN_KEY=your_strong_admin_secret   # Optional: enables PATCH /captains/admin/:captainId/documents/:docKey/review
```

## New & Extended Endpoints

### Rider (`/users`)
- `PATCH /users/profile` — Updates `fullname`, `phone`, `gender`, `dob`, `emergencyContact`, `savedPlaces` (max 10), and `preferences`.
- `PATCH /users/avatar` / `DELETE /users/avatar` — Upload/remove validated JPEG, PNG, or WebP profile image (magic-byte check, max 1 MB decoded, route-scoped `2mb` JSON parser).
- `PATCH /users/password` — Updates password, blacklists old JWT, issues new JWT, creates a `safety` notification if enabled.
- `DELETE /users/account` — Password-confirmed account deletion (blocked with `409` if an active ride exists).
- `GET /users/notifications`, `PATCH /users/notifications/:id/read`, `PATCH /users/notifications/read-all` — In-app notification center.
- `POST /users/sos`, `GET /users/sos`, `PATCH /users/sos/:id/resolve` — Logs and manages SOS emergency alerts with `112` helpline & pre-filled `sms:` link.

### Captain (`/captains`)
- `PATCH /captains/profile` — Updates `fullname`, `phone`, `city`, `gender`, `dob`, `vehicle`, `documents` (client cannot spoof `verified`; expired dates auto-marked `expired`), `payout` (stores only `accountNumberLast4`), `emergencyContact`, and `preferences`.
- `PATCH /captains/avatar` / `DELETE /captains/avatar` — Upload/remove validated profile image.
- `POST /captains/documents/:docKey/upload` / `DELETE /captains/documents/:docKey/image` — Upload/remove KYC scan (`drivingLicense`, `rc`, `insurance`, `puc`, `permit`) with automatic expiry check and `document` notification.
- `PATCH /captains/admin/:captainId/documents/:docKey/review` — Admin review endpoint protected by `x-admin-key` matching `ADMIN_KEY`.
- `PATCH /captains/password` — Updates password, issues fresh JWT, logs `safety` notification.
- `DELETE /captains/account` — Password-confirmed deletion (blocked during active rides).
- `GET /captains/earnings?period=day|week|month` — Net (75%), gross, fee (25%), and daily breakdown.
- `GET /captains/notifications`, `PATCH /captains/notifications/:id/read`, `PATCH /captains/notifications/read-all`.
- `POST /captains/sos`, `GET /captains/sos`, `PATCH /captains/sos/:id/resolve`.

### Rides (`/rides`)
- `POST /rides/create` — Now accepts optional `paymentMethod` (`cash|upi|card|wallet`), captures `riderPreferences`, sets `otpRequired` from `ridePinEnabled`, generates `shareToken` when `shareLiveLocation` is enabled, filters captains by their personal `maxPickupKm` + `acceptCash`/`acceptUpi` preferences, prioritizes `womenSafetyPriority` during 19:00–06:00, and auto-assigns when a matched captain has `autoAcceptRides: true`.
- `POST /rides/start-ride` — Strictly enforces 6-digit timing-safe OTP whenever `ride.otpRequired !== false`; allows OTP-free start only if the rider explicitly disabled `ridePinEnabled` before booking.
- `POST /rides/end-ride` — Marks `paymentStatus: 'paid'`, clears `audioCheckInActive`, and creates `receipt` (rider) and `earnings` (captain) notifications respecting each user's toggles.
- `GET /rides/history` & `GET /rides/captain/history` — Supports `status`, `vehicleType`, `search` (regex-escaped), `limit`, populates `avatar`, and returns `{ rides, summary }`.
- `POST /rides/:rideId/share` — Returns/generates `shareToken` and `/track/:token` path.
- `GET /rides/track/:token` — Public read-only live-tracking payload (no emails, passwords, or OTPs).
- `PATCH /rides/:rideId/audio-safety` — Flags `audioCheckInActive` on an active ride.

## Socket.IO Events Added
- `notification` — Emitted to recipient when a preference-enabled notification is created.
- `ride-auto-accepted` — Emitted to a captain when `autoAcceptRides` automatically confirms an eligible ride.

## External Integrations Note
SMS delivery, payment gateway charging (Razorpay/Stripe/UPI intent), automated bank transfers, push notifications, and government KYC verification are not attached to paid third-party providers; all workflows operate end-to-end internally in MongoDB + Socket.IO and expose clear hooks (e.g., `smsHref`, `ADMIN_KEY`, `paymentMethod`) for connecting external credentials later.
