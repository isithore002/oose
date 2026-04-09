# Railway Reservation System - Use Case Documentation

## 1. Actors

| Actor | Description |
|---|---|
| Passenger | Registers/logs in with OTP, tracks trains, checks PNR status, searches trains, books tickets (with payment), and cancels tickets. |
| Agent | Registers/logs in with OTP and books tickets on behalf of passengers after admin approval. |
| Manager | Views sales reports and cancellation reports. |
| Admin | Manages trains, approves agents, and blocks/unblocks users. |

## 2. Use Case Catalog

| ID | Use Case | Primary Actor(s) | Summary |
|---|---|---|---|
| UC-01 | Track Train | Passenger | Track current train location and running status. |
| UC-02 | Check PNR Status | Passenger | Check booking and seat confirmation status using PNR. |
| UC-03 | Search Train | Passenger, Agent | Search available trains by source, destination, and date. |
| UC-04 | Book Ticket | Passenger, Agent | Select train and book seat(s) for a journey. |
| UC-05 | Make Payment | Passenger, Agent | Process payment for booking. |
| UC-06 | Cancel Ticket | Passenger | Cancel booked ticket and initiate refund flow. |
| UC-07 | Register/Login | Passenger, Agent | Authenticate user into the system. |
| UC-08 | OTP Verification | Passenger, Agent | Send and verify OTP during authentication. |
| UC-09 | Book Ticket for Passenger | Agent | Agent books ticket on behalf of passenger. |
| UC-10 | View Sales Report | Manager | View total sales performance data. |
| UC-11 | View Cancellation Report | Manager | View cancellation and refund statistics. |
| UC-12 | Block/Unblock User | Admin | Control user access state. |
| UC-13 | Manage Trains | Admin | Add, modify, and delete train information. |
| UC-14 | Approve Agent | Admin | Approve or reject agent registration requests. |
| UC-15 | Process Refund | System | Execute refund after successful ticket cancellation. |

## 3. Use Case Relationships

### 3.1 Include Relationships

- UC-04 Book Ticket includes UC-05 Make Payment.
- UC-07 Register/Login includes UC-08 OTP Verification.

### 3.2 Extend Relationships

- UC-06 Cancel Ticket extends UC-15 Process Refund.

### 3.3 Association Relationships

- Passenger is associated with: UC-01 Track Train, UC-02 Check PNR Status, UC-03 Search Train, UC-04 Book Ticket, UC-06 Cancel Ticket, UC-07 Register/Login.
- Agent is associated with: UC-07 Register/Login, UC-09 Book Ticket for Passenger.
- Manager is associated with: UC-10 View Sales Report, UC-11 View Cancellation Report.
- Admin is associated with: UC-12 Block/Unblock User, UC-13 Manage Trains, UC-14 Approve Agent.

## 4. Detailed Use Case Specifications

## UC-07: Register/Login

| Field | Details |
|---|---|
| Use Case | Register/Login |
| Primary Actor(s) | Passenger, Agent |
| Description | Authenticates users via OTP verification to access the Railway Reservation Management System. |
| Preconditions | User has a valid mobile number or email for OTP delivery. |
| Postconditions | User is successfully logged in and redirected to the correct role-based dashboard. |
| Basic Flow | 1. User opens system portal. 2. User enters credentials. 3. System sends OTP. 4. User enters OTP. 5. System verifies OTP. 6. System logs in user and redirects to dashboard. |
| Alternate Flow | User requests a new OTP if previous OTP has expired. |
| Exceptions | Invalid OTP or network issues show an error message and keep user in authentication flow. |
| Relationships | Includes UC-08 OTP Verification; required before accessing protected features. |

## UC-04: Book Ticket

| Field | Details |
|---|---|
| Use Case | Book Ticket |
| Primary Actor(s) | Passenger, Agent |
| Description | Allows passengers or agents to search available trains and book seats for a journey. |
| Preconditions | User is logged in; train/service is available for selected date and route. |
| Postconditions | Booking is confirmed with a unique PNR and ticket details are generated. |
| Basic Flow | 1. User logs in. 2. User searches train by source, destination, and date. 3. User selects train. 4. User chooses class/seat. 5. User enters passenger details. 6. System triggers payment. 7. On success, system generates PNR. 8. System shows booking confirmation. |
| Alternate Flow | If seats are unavailable, system may offer waitlist option. |
| Exceptions | If payment fails, system prompts retry or cancellation of booking attempt. |
| Relationships | Includes UC-05 Make Payment. |

## UC-06: Cancel Ticket

| Field | Details |
|---|---|
| Use Case | Cancel Ticket |
| Primary Actor(s) | Passenger |
| Description | Allows passenger to cancel a previously booked ticket. |
| Preconditions | Passenger is logged in and has a valid active booking. |
| Postconditions | Ticket is cancelled, seat is released, and refund process is initiated. |
| Basic Flow | 1. Passenger logs in. 2. Passenger opens bookings. 3. Passenger selects booking. 4. Passenger clicks cancel. 5. Passenger confirms cancellation. 6. System cancels ticket and triggers refund process. |
| Alternate Flow | Partial cancellation may be supported for group bookings. |
| Exceptions | Cancellation is denied if train has already departed or booking is not eligible for cancellation rules. |
| Relationships | Extends UC-15 Process Refund. |

## 5. Role-to-Dashboard Mapping

- admin -> /dashboard/admin
- manager -> /dashboard/manager
- agent -> /dashboard/ticketagent

## 6. Notes for Implementation Alignment

- Agent booking actions (UC-09) should be enabled only after UC-14 Approve Agent.
- OTP verification (UC-08) is mandatory in both registration and login flow for Passenger and Agent.
- Refund behavior in UC-15 should follow business policy (time-based rules, payment gateway limits, and audit trail).
