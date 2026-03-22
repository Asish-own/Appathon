import openpyxl, json
wb = openpyxl.load_workbook(r'e:\Project Appathon\Job opportunities.xlsx')
ws = wb.active
headers = [str(c.value) for c in ws[1]]
rows = []
for row in ws.iter_rows(min_row=2):
    r = {headers[i]: str(cell.value) for i, cell in enumerate(row) if i < len(headers)}
    rows.append(r)
with open(r'e:\Project Appathon\jobs_data.json', 'w') as f:
    json.dump({'headers': headers, 'rows': rows}, f, indent=2)
print('Headers:', headers)
print('Total rows:', len(rows))
print('Sample:', rows[:3])
