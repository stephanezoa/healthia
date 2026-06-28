from datetime import datetime
from app.extensions import db
from app.blueprints.pharmacie.models import Medicament, Stock, Dispensation
from app.blueprints.dme.models import Prescription

def get_inventory():
    """Get all current stock inventory rows."""
    stocks = Stock.query.all()
    return [stock.to_dict() for stock in stocks]

def add_stock(medicament_id, quantity, threshold=10, batch_number=None, expiry_date_str=None):
    """Add stock count for a specific medicament."""
    med = Medicament.query.get(medicament_id)
    if not med:
        return {"error": "Medicament not found"}
        
    expiry_date = datetime.fromisoformat(expiry_date_str) if expiry_date_str else None
    
    # Check if this batch exists
    stock = Stock.query.filter_by(medicament_id=medicament_id, batch_number=batch_number).first()
    if stock:
        stock.quantity += quantity
    else:
        stock = Stock(
            medicament_id=medicament_id,
            quantity=quantity,
            threshold=threshold,
            batch_number=batch_number,
            expiry_date=expiry_date
        )
        db.session.add(stock)
        
    db.session.commit()
    return {"status": "success", "stock": stock.to_dict()}

def validate_prescription_status(prescription_id):
    """Check if prescription is active and eligible for dispensing."""
    presc = Prescription.query.get(prescription_id)
    if not presc:
        return {"error": "Prescription not found", "valid": False}
        
    if presc.status != 'active':
        return {
            "error": f"Prescription is not active (status: {presc.status})", 
            "valid": False
        }
        
    return {
        "valid": True, 
        "prescription": presc.to_dict()
    }

def dispense_drugs(prescription_id, pharmacist_id):
    """Dispense prescription, adjust stock levels, and store record."""
    validation = validate_prescription_status(prescription_id)
    if not validation["valid"]:
        return {"error": validation["error"]}
        
    presc = Prescription.query.get(prescription_id)
    cost_total = 0.0
    
    # Process each drug in prescription and deduct from stock
    for item in presc.items:
        # Match by name
        med = Medicament.query.filter(Medicament.name.ilike(item.drug_name)).first()
        if not med:
            # If not in inventory system, continue but flag cost as partial
            continue
            
        # Deduct quantity from the first available batch that has stock
        stock_batch = Stock.query.filter(
            Stock.medicament_id == med.id, 
            Stock.quantity > 0
        ).order_by(Stock.expiry_date.asc()).first()
        
        if stock_batch:
            # We assume a base qty of 1 container/pack for simplicity
            stock_batch.quantity = max(0, stock_batch.quantity - 1)
            cost_total += med.price
            
    presc.status = 'dispensed'
    
    dispensation = Dispensation(
        prescription_id=prescription_id,
        pharmacist_id=pharmacist_id,
        cost_total=cost_total
    )
    
    db.session.add(dispensation)
    db.session.commit()
    
    return {"status": "success", "dispensation": dispensation.to_dict()}
