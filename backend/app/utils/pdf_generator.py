from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_prescription_pdf(doctor_name, patient_name, date_str, prescription_items):
    """
    Generate a professional prescription PDF using ReportLab.
    Returns a bytes stream (BytesIO) containing the PDF data.
    
    :param doctor_name: Dr's username/fullname
    :param patient_name: Patient's username/fullname
    :param date_str: Formatted prescription date
    :param prescription_items: List of dicts, e.g. [{"drug_name": "...", "dosage": "...", "duration": "..."}]
    """
    buffer = BytesIO()
    
    # 0.5 inch margins
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=letter,
        rightMargin=36, 
        leftMargin=36, 
        topMargin=36, 
        bottomMargin=36
    )
    
    story = []
    styles = getSampleStyleSheet()
    
    # Custom colors & styles
    primary_color = colors.HexColor('#1E3D59') # Deep blue
    secondary_color = colors.HexColor('#17B890') # Premium teal
    text_color = colors.HexColor('#333333')
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        textColor=primary_color,
        spaceAfter=10
    )
    
    meta_style = ParagraphStyle(
        'MetaText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_color,
        leading=14
    )
    
    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.white
    )
    
    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_color
    )
    
    # Document Header
    story.append(Paragraph("ORDONNANCE MEDICALE", title_style))
    story.append(Spacer(1, 10))
    
    # Doctor / Patient Metadata Table
    meta_data = [
        [
            Paragraph(f"<b>Médecin:</b> {doctor_name}<br/><b>Établissement:</b> Hôpital Général", meta_style),
            Paragraph(f"<b>Patient:</b> {patient_name}<br/><b>Date:</b> {date_str}", meta_style)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[270, 270])
    meta_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(meta_table)
    
    # Divider line
    story.append(Spacer(1, 10))
    divider = Table([[""]], colWidths=[540])
    divider.setStyle(TableStyle([
        ('LINEBELOW', (0,0), (-1,-1), 2, secondary_color),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 20))
    
    # Prescription Items Table Header
    items_data = [
        [
            Paragraph("Médicament", table_header_style), 
            Paragraph("Posologie / Dosage", table_header_style), 
            Paragraph("Durée", table_header_style)
        ]
    ]
    
    # Populating items
    for item in prescription_items:
        items_data.append([
            Paragraph(item.get('drug_name', 'N/A'), table_cell_style),
            Paragraph(item.get('dosage', 'N/A'), table_cell_style),
            Paragraph(item.get('duration', 'N/A'), table_cell_style)
        ])
        
    items_table = Table(items_data, colWidths=[240, 180, 120])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), primary_color),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8F9FA')]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E9ECEF')),
    ]))
    story.append(items_table)
    
    story.append(Spacer(1, 50))
    
    # Footer Signature Area
    signature_data = [
        [
            Paragraph("", meta_style),
            Paragraph("Cachet & Signature du Médecin<br/><br/><br/>____________________________", meta_style)
        ]
    ]
    signature_table = Table(signature_data, colWidths=[340, 200])
    signature_table.setStyle(TableStyle([
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP')
    ]))
    story.append(signature_table)
    
    # Build PDF doc
    doc.build(story)
    
    buffer.seek(0)
    return buffer.getvalue()
