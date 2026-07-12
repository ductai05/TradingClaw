import docx
d=docx.Document("docs/ML Model Evaluation.docx")
print("=== styles (heading-ish) ===")
print([s.name for s in d.styles if s.name and s.name.lower().startswith(("heading","title","normal","list"))][:25])
print("=== paragraphs ===")
for i,p in enumerate(d.paragraphs):
    t=p.text.strip()
    print(i, repr(p.style.name), "|", t[:80])
