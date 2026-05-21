from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
import os
import re

def make_links_clickable(text: str) -> str:
    # 1. Match emails
    email_pattern = r'\b([a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)\b'
    def replace_email(match):
        email = match.group(1)
        return f'<a href="mailto:{email}"><font color="#1A56DB"><u>{email}</u></font></a>'
    text = re.sub(email_pattern, replace_email, text)
    
    # 2. Match URLs, ignoring emails (no @)
    url_pattern = r'\b((?:https?://|www\.)[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b[-a-zA-Z0-9()@:%_\+.~#?&//=]*|(?:\b[a-zA-Z0-9-]+\.)?(?:github\.com|linkedin\.com|portfolio\.com|behance\.net|dribbble\.com)\b[-a-zA-Z0-9()@:%_\+.~#?&//=]*)'
    def replace_url(match):
        url = match.group(1)
        if '@' in url:
            return url
        href = url
        if not url.startswith('http://') and not url.startswith('https://'):
            href = 'https://' + url
        return f'<a href="{href}"><font color="#1A56DB"><u>{url}</u></font></a>'
    text = re.sub(url_pattern, replace_url, text)
    return text

def generate_ats_pdf(resume_text: str, filepath: str):
    """
    Generates a premium ATS-friendly PDF modeled after the reference resumes.
    Features:
    - Large centered name and tagline
    - Joined contact details separated by bullet points
    - Horizontal dividers beneath section titles
    - Left-aligned title/company and right-aligned dates via borderless tables
    """
    # Standard 0.75 in margins (54 pt)
    doc = SimpleDocTemplate(
        filepath, 
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    styles = getSampleStyleSheet()
    
    # Custom Typography & Styles
    name_style = ParagraphStyle(
        'ATS-Name',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        alignment=1, # Center
        textColor=colors.HexColor('#111111'),
        spaceAfter=4
    )

    tagline_style = ParagraphStyle(
        'ATS-Tagline',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=14,
        alignment=1, # Center
        textColor=colors.HexColor('#444444'),
        spaceAfter=4
    )
    
    contact_style = ParagraphStyle(
        'ATS-Contact',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13,
        alignment=1, # Center
        textColor=colors.HexColor('#555555'),
        spaceAfter=12
    )
    
    heading_style = ParagraphStyle(
        'ATS-Heading',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12.5,
        leading=16,
        spaceBefore=14,
        spaceAfter=3,
        textColor=colors.HexColor('#1E3A8A') # Deep Royal Navy
    )
    
    body_style = ParagraphStyle(
        'ATS-Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        spaceAfter=4,
        textColor=colors.HexColor('#333333')
    )
    
    bullet_style = ParagraphStyle(
        'ATS-Bullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=3,
        textColor=colors.HexColor('#333333')
    )

    # Table styles for left/right alignment
    left_cell_style = ParagraphStyle(
        'ATS-Table-Left',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor('#2B6CB0') # Medium Slate Blue
    )

    right_cell_style = ParagraphStyle(
        'ATS-Table-Right',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=13,
        alignment=2, # Right
        textColor=colors.HexColor('#333333')
    )
    
    story = []
    
    # Pre-process lines: split and filter out debug iteration headers
    raw_lines = resume_text.split('\n')
    lines = []
    for line in raw_lines:
        clean = line.strip()
        # Filter out mock iteration headers
        if re.search(r'(?i)rewritten resume \(iteration \d+\)', clean):
            continue
        if clean:
            lines.append(clean)
        
    # Split header lines (contact info, tagline) from the main body sections
    header_lines = []
    body_lines = []
    first_section_idx = -1

    section_keywords = [
        'EXPERIENCE', 'EDUCATION', 'SUMMARY', 'SKILLS', 'PROJECTS', 
        'CERTIFICATIONS', 'ACHIEVEMENTS', 'WORK EXPERIENCE', 'PROFESSIONAL SUMMARY',
        'CERTIFICATIONS AND TRAINING', 'STRENGTHS'
    ]

    for idx, line in enumerate(lines):
        is_heading = False
        if line.startswith('#'):
            is_heading = True
        elif line.isupper() and len(line) > 3 and not any(c in line for c in ['@', '|', '•', '/']):
            is_heading = True
        elif any(kw == line.upper() for kw in section_keywords):
            is_heading = True
            
        if is_heading:
            first_section_idx = idx
            break

    if first_section_idx != -1:
        header_lines = lines[:first_section_idx]
        body_lines = lines[first_section_idx:]
    else:
        header_lines = [lines[0]] if lines else []
        body_lines = lines[1:] if len(lines) > 1 else []

    # 1. Render Header (Name + Subtitle + Contact)
    if header_lines:
        # First line is Name
        name_line = header_lines.pop(0)
        story.append(Paragraph(name_line, name_style))
        
        # Look for tagline (next line if it's not contact info)
        tagline = ""
        contact_items = []
        
        for h_line in header_lines:
            # If it looks like contact info, collect it
            if '@' in h_line or '|' in h_line or any(c.isdigit() for c in h_line) or 'github.com' in h_line or 'linkedin.com' in h_line or 'Hyderabad' in h_line:
                # Split by custom separators if present
                split_parts = re.split(r'\s*\|\s*|\s*•\s*', h_line)
                for part in split_parts:
                    if part.strip():
                        contact_items.append(part.strip())
            else:
                # Otherwise treat as tagline (e.g. Video Editor or Content Lead)
                tagline = h_line

        if tagline:
            story.append(Paragraph(tagline, tagline_style))

        if contact_items:
            contact_str = "  •  ".join(contact_items)
            story.append(Paragraph(make_links_clickable(contact_str), contact_style))
        else:
            story.append(Spacer(1, 8))

    # Helper function to create horizontal rules
    def get_divider():
        # Width matches text width inside margins: 504 pt (612 page width minus 2x54 margins)
        t = Table([['']], colWidths=[504], rowHeights=[1])
        t.setStyle(TableStyle([
            ('LINEABOVE', (0,0), (-1,-1), 0.75, colors.HexColor('#1E3A8A')),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
            ('TOPPADDING', (0,0), (-1,-1), 0),
        ]))
        return t

    # Date matcher regex: matches ranges like Jan 2026 - Mar 2026, 2023 - Present, etc.
    date_regex = r'\b((?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\s*)?\d{4}\s*[-–—]\s*(?:Present|Active|\d{4}|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\s*)?\d{4}))\b'

    # 2. Parse Remaining Body Lines
    for line in body_lines:
        is_heading = False
        heading_text = line
        
        if line.startswith('#'):
            heading_text = line.replace('#', '').strip()
            is_heading = True
        elif line.isupper() and len(line) > 3 and not any(c in line for c in ['@', '|', '•', '/']):
            is_heading = True
        elif any(kw == line.upper() for kw in section_keywords):
            is_heading = True

        if is_heading:
            story.append(Spacer(1, 8))
            story.append(Paragraph(heading_text.upper(), heading_style))
            story.append(get_divider())
            story.append(Spacer(1, 4))
            
        elif line.startswith('-') or line.startswith('*') or line.startswith('•'):
            # Render bullet points
            bullet_content = re.sub(r'^[\-\*•]\s*', '', line)
            story.append(Paragraph(f"&bull; {make_links_clickable(bullet_content)}", bullet_style))
            
        else:
            # Check if line contains a date range (for alignment formatting)
            date_match = re.search(date_regex, line, re.IGNORECASE)
            if date_match:
                full_date = date_match.group(1)
                # Split title/company on the left, date range on the right
                left_text = line.replace(full_date, '').strip()
                # Clean up any trailing hyphens, commas, or separators
                left_text = re.sub(r'[,\|\s\-–—]+$', '', left_text)
                
                # Render using a 2-column borderless table
                cell_left = Paragraph(make_links_clickable(left_text), left_cell_style)
                cell_right = Paragraph(make_links_clickable(full_date), right_cell_style)
                
                # Column widths must sum to 504
                table_data = [[cell_left, cell_right]]
                t = Table(table_data, colWidths=[370, 134])
                t.setStyle(TableStyle([
                    ('VALIGN', (0,0), (-1,-1), 'TOP'),
                    ('LEFTPADDING', (0,0), (-1,-1), 0),
                    ('RIGHTPADDING', (0,0), (-1,-1), 0),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 2),
                    ('TOPPADDING', (0,0), (-1,-1), 2),
                ]))
                story.append(t)
            else:
                story.append(Paragraph(make_links_clickable(line), body_style))
                
    doc.build(story)
    return filepath
