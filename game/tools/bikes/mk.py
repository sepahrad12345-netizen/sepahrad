import sys, importlib; sys.path.insert(0,'.'); from build2 import *
id=sys.argv[1]; c=importlib.import_module('cfg_'+id); q=liv.LIV.get(id)
if q: M=[q['f'](s) for s in(1,-1)]; C=[q['f'](s,0) for s in(1,-1)]; liv.atlas(M,C,q.get('dash'),plt=q.get('plt')).save(D+f'liv_{id}.png')
tyreTex(*c.CFG.get('tyre',('021 RACING','200/55 ZR17'))).save(D+f'tyre_{id}.png'); run(id,c.CFG)
