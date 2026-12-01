# Security Specification - 7even Homes

## Data Invariants
1. A **property** can only be created/edited by an admin.
2. A **booking** must have a valid `propertyId` and `userId`.
3. A user can only view their own **bookings**, unless they are an admin.
4. Property prices must be positive.
5. `createdAt` must be the server time.

## The "Dirty Dozen" Payloads (Red Team Audit)

1. **Identity Spoofing**: Attempt to create a property with an `adminId` that is not the current user's UID.
2. **Price Manipulation**: Attempt to update a property price to a negative value.
3. **Unauthorized Property creation**: A non-admin user attempting to create a property.
4. **Booking Hijacking**: A user attempting to read another user's booking.
5. **Admin Escalation**: A user attempting to add themselves to the `admins` collection.
6. **Immutable Field Tampering**: Attempting to change `createdAt` on a property.
7. **Phantom Booking**: Creating a booking for a `propertyId` that does not exist.
8. **Shadow Field Injection**: Adding an `isVerified: true` field to a property that isn't in the schema.
9. **Bulk Scrape Attempt**: Trying to list all properties without being signed in (if restricted).
10. **State Skipping**: Manually setting a booking status to 'Confirmed' without admin intervention.
11. **PII Leak**: Accessing the `users` collection (private info) of another user.
12. **Large Payload**: Attempting to inject a 10MB string as a property description.

## Rules Draft Strategy
- `admins` collection will hold UIDs of authorized administrators.
- `properties` will be public read, but restricted write to `isAdmin()`.
- `bookings` will be restricted read/write to `isOwner() || isAdmin()`.
