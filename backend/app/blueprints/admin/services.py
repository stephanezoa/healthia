from app.extensions import db
from app.blueprints.admin.models import Etablissement, Personnel

def create_etablissement(name, type, address=None, phone=None, email=None):
    """Create a new healthcare facility / pharmacy."""
    existing = Etablissement.query.filter_by(name=name).first()
    if existing:
        return {"error": "An establishment with this name already exists"}
        
    facility = Etablissement(
        name=name,
        type=type,
        address=address,
        phone=phone,
        email=email
    )
    db.session.add(facility)
    db.session.commit()
    return {"status": "success", "establishment": facility.to_dict()}

def get_establishments():
    """Retrieve all healthcare facilities."""
    facilities = Etablissement.query.all()
    return [fac.to_dict() for fac in facilities]

def link_user_to_personnel(user_id, etablissement_id=None, specialty=None, license_number=None):
    """Create or update staff profile for a user."""
    # Check if profile already exists
    personnel = Personnel.query.filter_by(user_id=user_id).first()
    if personnel:
        if etablissement_id:
            personnel.etablissement_id = etablissement_id
        if specialty:
            personnel.specialty = specialty
        if license_number:
            personnel.license_number = license_number
    else:
        personnel = Personnel(
            user_id=user_id,
            etablissement_id=etablissement_id,
            specialty=specialty,
            license_number=license_number
        )
        db.session.add(personnel)
        
    db.session.commit()
    return {"status": "success", "personnel": personnel.to_dict()}

def get_staff_list():
    """List all registered personnel."""
    staff = Personnel.query.all()
    return [s.to_dict() for s in staff]
