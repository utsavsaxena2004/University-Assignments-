# University Assignments

This repository contains all the Full Stack web development experiments completed as part of the university curriculum.

## Experiments

### FS Exp 4.2 - Card Management System

A RESTful API for managing playing cards with a simple web interface.

**Features:**
- Create, read, and delete playing cards
- Validation for card suits and values
- RESTful API endpoints
- Simple web interface for card management

**Technology Stack:**
- Node.js with Express.js (v5.1.0)
- JavaScript ES Modules
- HTML/CSS for frontend

**API Endpoints:**
- `GET /cards` - List all cards
- `GET /cards/:id` - Get a specific card
- `POST /cards` - Create a new card
- `DELETE /cards/:id` - Delete a card
- `GET /cards-ui` - Web interface for card management

**How to Run:**
```bash
cd "FS Exp 4.2"
npm install
npm start
```
Access the application at http://localhost:3000

### FS Exp 4.3 - Concurrent Ticket Booking System

A ticket booking system that handles concurrent seat reservation requests safely using a seat locking mechanism.

**Features:**
- View available seats in a theater layout
- Lock seats temporarily for users
- Confirm seat bookings
- Prevent double booking with seat locking mechanism
- Automatic expiration of locks after 1 minute
- Real-time updates with WebSocket
- Comprehensive logging system

**Technology Stack:**
- Node.js with Express.js
- Socket.IO for real-time communication
- HTML, CSS, JavaScript for frontend
- In-memory data storage

**How to Run:**
```bash
cd "FS Exp 4.3"
npm install
npm start
```
Access the application at http://localhost:3000

## Directory Structure
```
University Assignments/
├── FS Exp 4.2/
│   ├── src/
│   │   └── server.js
│   ├── public/
│   │   └── cards.html
│   ├── package.json
│   └── README.md
├── FS Exp 4.3/
│   ├── public/
│   │   ├── index.html
│   │   ├── styles.css
│   │   └── script.js
│   ├── server.js
│   ├── package.json
│   └── .gitignore
└── README.md (this file)
```

## Setup Instructions

1. Clone the repository
2. Navigate to the specific experiment directory
3. Install dependencies with `npm install`
4. Start the server with `npm start`
5. Access the application through your web browser

## Contributing

This repository is maintained for educational purposes. Each experiment demonstrates different concepts in full-stack web development.