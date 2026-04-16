import os
from datetime import datetime
from flask import Flask, request, jsonify
from flask_socketio import SocketIO
from flask_cors import CORS
from dotenv import load_dotenv
from threading import Lock

from models import db, User, Account, Transaction
from engine import FSMEngine, VelocityRule, ImpossibleTravelRule
import simulator

load_dotenv()

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.getenv('FLASK_SECRET_KEY', 'default_secret')

# MySQL Config
db_user = os.getenv('MYSQL_USER')
db_password = os.getenv('MYSQL_PASSWORD')
db_host = os.getenv('MYSQL_HOST')
db_port = os.getenv('MYSQL_PORT')
db_name = os.getenv('MYSQL_DB')
app.config['SQLALCHEMY_DATABASE_URI'] = f"mysql+pymysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize rules engine globally
rules = [VelocityRule(), ImpossibleTravelRule()]
fsm_engine = FSMEngine(rules)
db_lock = Lock()

def broadcast_update():
    # Notify frontend of relevant updates
    socketio.emit('state_update', {'message': 'refresh'})

@app.route('/api/seed', methods=['POST'])
def seed_database():
    data = request.json or {}
    num_accounts = data.get('num_accounts', 1)
    
    with app.app_context():
        db.create_all()
        
        # If DB is completely empty, populate users
        if not User.query.first():
            for i in range(num_accounts):
                user = User(name=f'Baseline Persona {i+1}')
                db.session.add(user)
                db.session.commit()
                
                account = Account(user_id=user.id, account_type='checking', balance=5000.0)
                db.session.add(account)
                db.session.commit()
                
            return jsonify({"message": f"Database seeded with {num_accounts} personas."}), 201
        
        # If DB exists, hitting this button should reset all accounts to SAFE so the Simulator doesn't eternally halt.
        accounts = Account.query.all()
        for acc in accounts:
            acc.fsm_status = 'SAFE'
            acc.risk_score = 0.0
            acc.balance = 5000.0 # Restock balance
        db.session.commit()
        
        return jsonify({"message": "Target Database restored to SAFE states."}), 200

@app.route('/api/database', methods=['DELETE'])
def clear_database():
    with app.app_context():
        # Clear all entries respecting foreign key dependencies
        Transaction.query.delete()
        Account.query.delete()
        User.query.delete()
        db.session.commit()
    
    # Broadcast to clear frontend graphs
    socketio.emit('state_update', {'message': 'wipe'})
    return jsonify({"message": "Database completely wiped."}), 200

@app.route('/api/transactions', methods=['POST'])
def handle_transaction():
    data = request.json
    account_id = data.get('account_id')
    amount = data.get('amount')
    lat = data.get('lat')
    lng = data.get('lng')
    city = data.get('city')
    
    with db_lock:
        account = db.session.get(Account, account_id)
        if not account:
            return jsonify({"error": "Account not found"}), 404
            
        history = Transaction.query.filter_by(account_id=account.id).order_by(Transaction.timestamp.desc()).limit(10).all()
        
        new_tx = Transaction(
            account_id=account.id,
            amount=amount,
            timestamp=datetime.utcnow(),
            location_lat=lat,
            location_lng=lng,
            location_city=city,
            type='PURCHASE'
        )
        
        # Engine decides
        triggered, alerts = fsm_engine.evaluate_transaction(new_tx, history, account)
        
        if new_tx.status == 'APPROVED' or new_tx.status == 'APPROVED_WITH_RISK':
            account.balance -= amount
            
        db.session.add(new_tx)
        db.session.commit()
    
    # Broadcast to frontend
    tx_data = {
        'id': new_tx.id,
        'account_id': new_tx.account_id,
        'amount': new_tx.amount,
        'timestamp': new_tx.timestamp.isoformat(),
        'lat': new_tx.location_lat,
        'lng': new_tx.location_lng,
        'city': new_tx.location_city,
        'status': new_tx.status,
        'fsm_status': account.fsm_status
    }
    socketio.emit('new_transaction', tx_data)
    
    if triggered:
        socketio.emit('fraud_alert', {
            'account_id': account.id,
            'fsm_status': account.fsm_status,
            'alerts': alerts
        })

    return jsonify(tx_data), 200

# Simulator Controls
@app.route('/api/simulator/control', methods=['POST'])
def control_simulator():
    data = request.json or {}
    action = data.get('action') # 'start', 'stop'
    tps = data.get('tps', 1.0)
    max_tx = data.get('max_transactions_per_account', 10)
    
    if action == 'start':
        simulator.start_simulator(app, db, socketio, tps, max_tx)
        return jsonify({"message": "Simulator started"})
    elif action == 'stop':
        simulator.stop_simulator()
        return jsonify({"message": "Simulator stopped"})
        
    return jsonify({"error": "Invalid action"}), 400

@app.route('/api/attacks/card-testing', methods=['POST'])
def attack_card_testing():
    data = request.json
    account_id = data.get('account_id')
    simulator.trigger_card_testing(app, db, socketio, account_id)
    return jsonify({"message": "Card testing attack injected"})

@app.route('/api/attacks/impossible-travel', methods=['POST'])
def attack_impossible_travel():
    data = request.json
    account_id = data.get('account_id')
    simulator.trigger_impossible_travel(app, db, socketio, account_id)
    return jsonify({"message": "Impossible travel attack injected"})
    
@app.route('/api/accounts', methods=['GET'])
def get_accounts():
    accounts = Account.query.all()
    res = []
    for acc in accounts:
        res.append({
            'id': acc.id,
            'user_id': acc.user_id,
            'balance': acc.balance,
            'fsm_status': acc.fsm_status,
            'risk_score': acc.risk_score
        })
    return jsonify(res)

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    socketio.run(app, debug=True, port=5000, allow_unsafe_werkzeug=True)
