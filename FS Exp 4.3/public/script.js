// Connect to Socket.IO server
const socket = io();

// DOM Elements
const seatsContainer = document.getElementById('seatsContainer');
const logsContainer = document.getElementById('logsContainer');
const userIdInput = document.getElementById('userId');
const resetBtn = document.getElementById('resetBtn');
const lockBtn = document.getElementById('lockBtn');
const confirmBtn = document.getElementById('confirmBtn');
const seatInfo = document.getElementById('seatInfo');

// State
let selectedSeat = null;
let seatsData = {};

// Initialize the application
function init() {
    renderSeats();
    setupEventListeners();
    
    // Request initial seat data
    fetch('/api/seats')
        .then(response => response.json())
        .then(seats => {
            seats.forEach(seat => {
                seatsData[seat.id] = seat;
            });
            updateSeatsDisplay();
        });
    
    // Request initial logs
    fetch('/api/logs')
        .then(response => response.json())
        .then(logs => {
            logs.forEach(log => addLogToDisplay(log));
        });
}

// Render seats grid
function renderSeats() {
    seatsContainer.innerHTML = '';
    for (let row = 1; row <= 10; row++) {
        for (let col = 1; col <= 10; col++) {
            const seatId = `${row}-${col}`;
            const seatElement = document.createElement('div');
            seatElement.className = 'seat available';
            seatElement.textContent = col;
            seatElement.dataset.seatId = seatId;
            seatElement.addEventListener('click', () => selectSeat(seatId));
            seatsContainer.appendChild(seatElement);
        }
    }
}

// Update seats display based on data
function updateSeatsDisplay() {
    Object.values(seatsData).forEach(seat => {
        const seatElement = document.querySelector(`.seat[data-seat-id="${seat.id}"]`);
        if (seatElement) {
            // Update classes
            seatElement.className = 'seat ' + seat.status;
            seatElement.textContent = seat.col;
            
            // Highlight selected seat
            if (selectedSeat && selectedSeat.id === seat.id) {
                seatElement.classList.add('selected');
            }
        }
    });
    
    // Update seat info if a seat is selected
    if (selectedSeat) {
        updateSeatInfo(seatsData[selectedSeat.id]);
    }
}

// Select a seat
function selectSeat(seatId) {
    // Remove previous selection
    const previousSelected = document.querySelector('.seat.selected');
    if (previousSelected) {
        previousSelected.classList.remove('selected');
    }
    
    // Select new seat
    const seatElement = document.querySelector(`.seat[data-seat-id="${seatId}"]`);
    if (seatElement) {
        seatElement.classList.add('selected');
    }
    
    // Update selected seat
    selectedSeat = { id: seatId };
    const seat = seatsData[seatId];
    updateSeatInfo(seat);
    
    // Enable/disable buttons based on seat status
    updateButtonStates(seat);
}

// Update seat information display
function updateSeatInfo(seat) {
    if (!seat) {
        seatInfo.innerHTML = '<p>Select a seat to view information</p>';
        return;
    }
    
    let infoHTML = `
        <div class="seat-info-item"><strong>Seat ID:</strong> ${seat.id}</div>
        <div class="seat-info-item"><strong>Status:</strong> ${seat.status}</div>
    `;
    
    if (seat.status === 'locked') {
        infoHTML += `
            <div class="seat-info-item"><strong>Locked By:</strong> ${seat.lockedBy}</div>
            <div class="seat-info-item"><strong>Locked At:</strong> ${new Date(seat.lockedAt).toLocaleString()}</div>
        `;
    } else if (seat.status === 'booked') {
        infoHTML += `
            <div class="seat-info-item"><strong>Booked By:</strong> ${seat.bookedBy}</div>
            <div class="seat-info-item"><strong>Booked At:</strong> ${new Date(seat.bookedAt).toLocaleString()}</div>
        `;
    }
    
    seatInfo.innerHTML = infoHTML;
}

// Update button states based on seat status
function updateButtonStates(seat) {
    if (!seat || !userIdInput.value) {
        lockBtn.disabled = true;
        confirmBtn.disabled = true;
        return;
    }
    
    const userId = userIdInput.value;
    
    if (seat.status === 'available') {
        lockBtn.disabled = false;
        confirmBtn.disabled = true;
    } else if (seat.status === 'locked') {
        lockBtn.disabled = true;
        confirmBtn.disabled = (seat.lockedBy !== userId);
    } else if (seat.status === 'booked') {
        lockBtn.disabled = true;
        confirmBtn.disabled = true;
    }
}

// Lock a seat
async function lockSeat() {
    if (!selectedSeat || !userIdInput.value) return;
    
    const userId = userIdInput.value;
    const seatId = selectedSeat.id;
    
    try {
        const response = await fetch(`/api/seats/${seatId}/lock`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Update local data
            seatsData[seatId] = result.seat;
            updateSeatsDisplay();
            updateButtonStates(result.seat);
        } else {
            alert(`Error: ${result.error}\n${result.message || ''}`);
        }
    } catch (error) {
        console.error('Error locking seat:', error);
        alert('An error occurred while locking the seat');
    }
}

// Confirm booking
async function confirmBooking() {
    if (!selectedSeat || !userIdInput.value) return;
    
    const userId = userIdInput.value;
    const seatId = selectedSeat.id;
    
    try {
        const response = await fetch(`/api/seats/${seatId}/confirm`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userId })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            // Update local data
            seatsData[seatId] = result.seat;
            updateSeatsDisplay();
            updateButtonStates(result.seat);
        } else {
            alert(`Error: ${result.error}\n${result.message || ''}`);
        }
    } catch (error) {
        console.error('Error confirming booking:', error);
        alert('An error occurred while confirming the booking');
    }
}

// Reset all seats
async function resetSeats() {
    if (!confirm('Are you sure you want to reset all seats?')) return;
    
    try {
        const response = await fetch('/api/reset', {
            method: 'POST'
        });
        
        if (response.ok) {
            // Refresh seat data
            const response = await fetch('/api/seats');
            const seats = await response.json();
            seats.forEach(seat => {
                seatsData[seat.id] = seat;
            });
            updateSeatsDisplay();
            selectedSeat = null;
            seatInfo.innerHTML = '<p>Select a seat to view information</p>';
        } else {
            alert('Error resetting seats');
        }
    } catch (error) {
        console.error('Error resetting seats:', error);
        alert('An error occurred while resetting seats');
    }
}

// Add log entry to display
function addLogToDisplay(log) {
    const logElement = document.createElement('div');
    logElement.className = 'log-entry';
    logElement.innerHTML = `
        <span class="log-timestamp">${new Date(log.timestamp).toLocaleTimeString()}</span>
        <span class="log-message">${log.message}</span>
    `;
    
    logsContainer.appendChild(logElement);
    logsContainer.scrollTop = logsContainer.scrollHeight;
}

// Setup event listeners
function setupEventListeners() {
    resetBtn.addEventListener('click', resetSeats);
    lockBtn.addEventListener('click', lockSeat);
    confirmBtn.addEventListener('click', confirmBooking);
    
    userIdInput.addEventListener('input', () => {
        if (selectedSeat && seatsData[selectedSeat.id]) {
            updateButtonStates(seatsData[selectedSeat.id]);
        }
    });
}

// Socket.IO event handlers
socket.on('seatsUpdate', (seats) => {
    seats.forEach(seat => {
        seatsData[seat.id] = seat;
    });
    updateSeatsDisplay();
});

socket.on('log', (log) => {
    addLogToDisplay(log);
});

socket.on('initialLogs', (logs) => {
    logsContainer.innerHTML = '';
    logs.forEach(log => addLogToDisplay(log));
});

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', init);