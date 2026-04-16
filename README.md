# Algorithmic Fraud Detection Dashboard
A full-stack banking fraud simulator visualizing Object-Oriented Rule Engines and Finite State Machines in real-time.

## Prerequisites
Before moving this software to a new machine, ensure it has:
- **Node.js**: v18 or later (for running the React/Vite development server)
- **Python**: v3.9 or later
- **MySQL Server**: (e.g., MySQL Workbench installed and running locally)

## Step 1: Database Initialization
On the new machine, open your MySQL instance and create an empty database schema named `fraud_dashboard`:
```sql
CREATE DATABASE fraud_dashboard;
```

## Step 2: Backend Setup
Open a terminal inside the `/backend` directory.

1. Ensure you have a `.env` file mapping to the new machine's MySQL credentials:
```env
MYSQL_USER=your_username
MYSQL_PASSWORD=your_password
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DB=fraud_dashboard
FLASK_SECRET_KEY=super_secret_dev_key
```

2. Install Python dependencies:
```bash
# Optional: Setup a virtual environment
python -m venv venv
# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

# Install the Python libraries
pip install -r requirements.txt
```

3. Start the Flask real-time server:
```bash
python app.py
```

## Step 3: Frontend Setup
Open a separate terminal inside the `/frontend` directory.

1. Install the Node modules:
```bash
npm install
```

2. Boot the Vite React server:
```bash
npm run dev
```

## Step 4: Simulator Bootup
1. Open your browser to the local Vite URL (usually `http://localhost:5173`).
2. Click **Initialize Target DB** to populate the empty MySQL target schema with your structural personas.
3. Establish your Throughput/Accounts configuration from the UI.
4. Click **Start Baseline** to begin streaming the geographic FSM visualizations!
