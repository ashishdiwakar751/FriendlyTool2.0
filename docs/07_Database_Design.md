# FriendlyTool - Database Design

Version: 1.0

---

# Database

MongoDB Atlas

Database Name:

friendlytool

---

# Collections

1. users
2. admins
3. tools
4. files
5. history
6. feedback
7. subscriptions
8. notifications
9. settings
10. activityLogs

---

# users

_id

name

email

password

googleId

profileImage

role

language

theme

isVerified

isPremium

status

createdAt

updatedAt

---

# admins

_id

name

email

password

role

lastLogin

createdAt

updatedAt

---

# tools

_id

toolName

slug

category

icon

description

status

isPremium

usageCount

createdAt

updatedAt

---

# files

_id

userId

toolId

originalName

storedName

mimeType

size

cloudinaryUrl

status

createdAt

updatedAt

---

# history

_id

userId

toolId

fileId

toolName

status

processingTime

downloadCount

createdAt

---

# feedback

_id

userId

rating

message

status

createdAt

---

# subscriptions

_id

userId

plan

startDate

endDate

status

paymentId

createdAt

---

# notifications

_id

userId

title

message

isRead

createdAt

---

# settings

_id

siteName

maintenanceMode

maxUploadSize

defaultLanguage

defaultTheme

updatedAt

---

# activityLogs

_id

userId

action

ip

device

browser

status

createdAt

---

# Relationships

User

↓

Many Files

↓

Many History

↓

Many Feedback

↓

One Subscription

---

Tool

↓

Many Files

↓

Many History

---

File

↓

One History

---

# Indexes

users.email

tools.slug

history.userId

files.userId

activityLogs.userId

---

# Security

Passwords → bcrypt

JWT Authentication

Mongo Validation

Input Validation

Rate Limiting

Audit Logs

HTTPS Only

Environment Variables

---

# Future Collections

payments

apiKeys

teams

workspaces

bookmarks

favorites

auditLogs