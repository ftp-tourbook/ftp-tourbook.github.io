import json, csv, io, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
buf = io.StringIO()
w = csv.writer(buf, lineterminator='\n')
w.writerow(['id','level','squad','status','kind','host','guests','start','matches','formats','note','source'])
for t in sorted(d, key=lambda t: (t['start'], t['id'])):
    lvl = 'A / Emerging' if t['level'] == 'A' else t['level']
    w.writerow([t['id'], lvl, t.get('squad',''), t['status'] if t['level']=='Senior' or t['status']=='regional' else '', t['kind'], t['host'], ' + '.join(t['guests']),
                t['start'], t.get('matches',''), t.get('formats',''), t.get('note',''), t.get('source','')])
open(out,'w',newline='').write(buf.getvalue())
