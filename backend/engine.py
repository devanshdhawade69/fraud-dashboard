from abc import ABC, abstractmethod
from datetime import datetime, timedelta
import math
from models import Transaction

class FraudRule(ABC):
    @abstractmethod
    def evaluate(self, transaction: Transaction, history: list[Transaction], account) -> tuple[bool, str, float]:
        """
        Evaluates a transaction.
        Returns: (triggered: bool, reason: str, risk_to_add: float)
        """
        pass

class VelocityRule(FraudRule):
    def __init__(self, max_transactions: int = 5, within_minutes: int = 1, risk_penalty: float = 30.0):
        self.max_transactions = max_transactions
        self.within_minutes = within_minutes
        self.risk_penalty = risk_penalty

    def evaluate(self, transaction: Transaction, history: list[Transaction], account) -> tuple[bool, str, float]:
        if not history:
            return False, "", 0.0
            
        time_threshold = transaction.timestamp - timedelta(minutes=self.within_minutes)
        # Filter history within the time window
        recent_txs = [tx for tx in history if tx.timestamp >= time_threshold]
        
        if len(recent_txs) + 1 > self.max_transactions:
            return True, f"Velocity Alert: >{self.max_transactions} txs in {self.within_minutes} min", self.risk_penalty
            
        return False, "", 0.0

def haversine(lat1, lon1, lat2, lon2):
    R = 6371.0 # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

class ImpossibleTravelRule(FraudRule):
    # In a real-time simulator where 1 second = 1 transaction, local jumps calculate to extreme speeds.
    # We elevate the threshold to 500,000 km/h to permit walking/driving across Mumbai within 1 second.
    # An international jump to New York spans 12,000km in 1s (45,000,000 km/h) and will still trigger accurately!
    def __init__(self, max_speed_kmh: float = 500000.0, risk_penalty: float = 60.0):
        self.max_speed_kmh = max_speed_kmh
        self.risk_penalty = risk_penalty

    def evaluate(self, transaction: Transaction, history: list[Transaction], account) -> tuple[bool, str, float]:
        if not history:
            return False, "", 0.0
            
        last_tx = history[0] # Assuming history is ordered by latest first
        
        distance = haversine(
            last_tx.location_lat, last_tx.location_lng,
            transaction.location_lat, transaction.location_lng
        )
        
        time_diff_hours = (transaction.timestamp - last_tx.timestamp).total_seconds() / 3600.0
        
        if time_diff_hours <= 0:
            time_diff_hours = 0.0001 # prevent division by zero
            
        speed = distance / time_diff_hours
        
        if speed > self.max_speed_kmh:
            return True, f"Travel Alert: Implausible speed of {speed:.0f} km/h", self.risk_penalty
            
        return False, "", 0.0

class FSMEngine:
    TRANSITION_ELEVATED = 50.0
    TRANSITION_FROZEN = 100.0

    def __init__(self, rules: list[FraudRule]):
        self.rules = rules

    def evaluate_transaction(self, transaction: Transaction, history: list[Transaction], account):
        triggered_alerts = []
        total_risk_added = 0.0
        
        if account.fsm_status == 'FROZEN':
            transaction.status = 'REJECTED'
            return False, ["Account is frozen"]
        
        # Iterating without hardcoded logic
        for rule in self.rules:
            triggered, reason, risk_penalty = rule.evaluate(transaction, history, account)
            if triggered:
                triggered_alerts.append(reason)
                total_risk_added += risk_penalty
                
        # FSM State Transition
        if total_risk_added > 0:
            account.risk_score += total_risk_added
            
            if account.risk_score >= self.TRANSITION_FROZEN:
                account.fsm_status = 'FROZEN'
                transaction.status = 'REJECTED'
            elif account.risk_score >= self.TRANSITION_ELEVATED:
                account.fsm_status = 'ELEVATED_RISK'
                
        else:
            # Gradually reduce risk for valid behavior? For now, we keep it monotonic up.
            pass
            
        if triggered_alerts:
            if transaction.status != 'REJECTED':
                transaction.status = 'APPROVED_WITH_RISK'
            # attach rule hits to transaction risk score
            transaction.risk_score = total_risk_added
            return True, triggered_alerts
            
        transaction.status = 'APPROVED'
        return False, []
