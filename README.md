# FixMyCity - Civic Issue Reporting Web Portal

FixMyCity is a modern, real-time web application built for residents of Hyderabad to report civic issues (like potholes, broken streetlights, stray animals, etc.) directly to the municipal authorities, and track their resolution status transparently. 

The application features a **Next.js** React frontend and a **Python FastAPI** backend powered by an SQLite database, with real-time WebSocket updates via Socket.IO.

## Prerequisites
- Node.js (v18+)
- Python (v3.10+)

---

## 🚀 How to Run the Application Locally

To get the application up and running, you will need to start both the Python backend server and the Next.js frontend development server.

### 1. Setup and Run the Python Backend
The backend manages the database, API endpoints, file uploads, and real-time Socket.IO connections.

Open your terminal, navigate to the `server` directory, create the `provenv` virtual environment, install the dependencies, and start the server:

```powershell
# Navigate into the backend directory
cd server

# Create a new Python virtual environment named 'provenv'
python -m venv provenv

# Activate the virtual environment (Windows)
.\provenv\Scripts\activate

# Install the required Python packages
pip install -r requirements.txt

# Start the FastAPI server using Uvicorn on port 3001
uvicorn main:app --port 3001
```
*(Keep this terminal window running)*

### 2. Setup and Run the Next.js Frontend
The frontend provides the Citizen Portal and the Admin Dashboard. It is already configured to automatically proxy API requests to the backend on `localhost:3001`.

Open a **new** terminal window, ensure you are in the root directory (where `package.json` is located), and start the Next.js app:

```powershell
# Install Node dependencies (only needed the first time)
npm install

# Start the Next.js development server
npm run dev
```

### 3. Access the Application
Once both servers are running:
- **Citizen Portal**: Open [http://localhost:3000](http://localhost:3000) in your web browser.
- **Admin Dashboard**: Open [http://localhost:3000/admin](http://localhost:3000/admin). Use the password `admin123` to log in.

> **Tip!** Open the Admin Dashboard in one window, and the Citizen Track page (or Map View) in another. When an admin updates a complaint's status, the screen will instantly update via WebSockets!

---

## Technical Stack
- **Frontend**: Next.js (App Router), React 18, React-Leaflet (Maps), Socket.io-client
- **Backend**: Python, FastAPI, python-socketio, SQLite3, Uvicorn
- **Styling**: Custom CSS (Vanilla, using Glassmorphism & Indian Civic branding)
