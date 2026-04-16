from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import uuid

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    accounts = db.relationship('Account', backref='user', lazy=True)

class Account(db.Model):
    __tablename__ = 'accounts'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    account_type = db.Column(db.String(50), nullable=False, default="checkings")
    balance = db.Column(db.Float, default=0.0)
    
    # FSM Status: SAFE, ELEVATED_RISK, FROZEN
    fsm_status = db.Column(db.String(20), default='SAFE')
    risk_score = db.Column(db.Float, default=0.0)
    
    transactions = db.relationship('Transaction', backref='account', lazy=True)

class Transaction(db.Model):
    __tablename__ = 'transactions'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    account_id = db.Column(db.String(36), db.ForeignKey('accounts.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Geographic data
    location_lat = db.Column(db.Float, nullable=False)
    location_lng = db.Column(db.Float, nullable=False)
    location_city = db.Column(db.String(100))
    
    # Meta
    type = db.Column(db.String(20), default='PURCHASE') # PURCHASE, DEPOSIT
    status = db.Column(db.String(20), default='PENDING') # PENDING, APPROVED, REJECTED
    risk_score = db.Column(db.Float, default=0.0)
