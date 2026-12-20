import sys,json,collections
sys.path.insert(0,'/workspace/peds-prism/scripts/qbank')
import tools
W=tools.worklist()
B={q['id']:q for q in json.load(open('/workspace/peds-prism/dist/qbank.json'))+json.load(open('/workspace/peds-prism/dist/moca.json'))}
W=[B[q['id']] for q in W]
c=collections.Counter(i//100 for i,q in enumerate(W) if tools.need(q))
print(sorted(c.items()),sum(c.values()))
