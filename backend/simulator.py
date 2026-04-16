import threading
import time
import random
from models import Account, Transaction
from sqlalchemy.orm import scoped_session, sessionmaker

simulator_thread = None
stop_event = threading.Event()
current_tps = 1.0

# Base Mumbai coordinates
BASE_LAT = 19.0760
BASE_LNG = 72.8777

def get_session(app, db):
    # Depending on how Flask-SQLAlchemy is configured, we need app context inside threads.
    return app.app_context()

def simulator_loop(app, db, socketio, max_tx):
    global current_tps
    while not stop_event.is_set():
        try:
            with app.app_context():
                accounts = Account.query.filter_by(fsm_status='SAFE').all()
                # Filter accounts that already met max transactions
                valid_accounts = []
                for acc in accounts:
                    tx_count = Transaction.query.filter_by(account_id=acc.id).count()
                    if tx_count < max_tx:
                        valid_accounts.append(acc)

                if valid_accounts:
                    acc = random.choice(valid_accounts)
                    
                    # Randomize a location across the wider Mumbai area
                    lat_offset = random.uniform(-0.15, 0.15)
                    lng_offset = random.uniform(-0.15, 0.15)
                    amount = round(random.uniform(10.0, 500.0), 2)
                    
                    import requests
                    requests.post("http://localhost:5000/api/transactions", json={
                        "account_id": acc.id,
                        "amount": amount,
                        "lat": BASE_LAT + lat_offset,
                        "lng": BASE_LNG + lng_offset,
                        "city": "Mumbai"
                    })
        except Exception as e:
            print(f"Simulator error: {e}")
            
        time.sleep(1.0 / current_tps)

def start_simulator(app, db, socketio, tps, max_tx=10):
    global simulator_thread, current_tps
    current_tps = tps
    if simulator_thread is None or not simulator_thread.is_alive():
        stop_event.clear()
        simulator_thread = threading.Thread(target=simulator_loop, args=(app, db, socketio, max_tx), daemon=True)
        simulator_thread.start()

def stop_simulator():
    stop_event.set()

def card_testing_attack_loop(app, db, socketio, account_id):
    # rapid fire 10 micro-transactions
    try:
        import requests
        for _ in range(10):
            if stop_event.is_set():
                break
            requests.post("http://localhost:5000/api/transactions", json={
                "account_id": account_id,
                "amount": round(random.uniform(0.5, 2.0), 2),
                "lat": BASE_LAT,
                "lng": BASE_LNG,
                "city": "Mumbai"
            })
            time.sleep(0.1) # rapid fire
    except Exception as e:
        print(f"Attack error: {e}")

def trigger_card_testing(app, db, socketio, account_id):
    t = threading.Thread(target=card_testing_attack_loop, args=(app, db, socketio, account_id))
    t.start()

def travel_attack_loop(app, db, socketio, account_id):
    try:
        import requests
        # First transaction in Mumbai
        requests.post("http://localhost:5000/api/transactions", json={
            "account_id": account_id,
            "amount": 100.0,
            "lat": BASE_LAT,
            "lng": BASE_LNG,
            "city": "Mumbai"
        })
        time.sleep(1) 
        
        # Immediate transaction in New York
        requests.post("http://localhost:5000/api/transactions", json={
            "account_id": account_id,
            "amount": 500.0,
            "lat": 40.7128,
            "lng": -74.0060,
            "city": "New York"
        })
    except Exception as e:
        print(f"Attack error: {e}")

def trigger_impossible_travel(app, db, socketio, account_id):
    t = threading.Thread(target=travel_attack_loop, args=(app, db, socketio, account_id))
    t.start()
