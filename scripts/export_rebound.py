"""Export the REBOUND app data and frozen Huber ridge for the portfolio page.

Usage: python scripts/export_rebound.py <path-to-Rebound_F1 checkout>

Reads only committed files (models/final/HuberRidge, app/data). Re-predicts all
2026 what-if rows with the same arithmetic the TypeScript port uses and fails if
any differs from the committed prediction by 1e-6 s/lap or more.
"""
import csv, json, math, os, sys
import numpy as np
R=sys.argv[1] if len(sys.argv) > 1 else '../Rebound_F1'
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data', 'rebound')
cfg=json.load(open(f'{R}/models/final/HuberRidge/config.json'))
p=cfg['_persistence']['preprocessor']; m=cfg['_persistence']['models'][0]
z=np.load(f'{R}/models/final/HuberRidge/weights.npz', allow_pickle=False)
inp=p['input_features']; kept=p['kept_features']; ind=p['indicator_features']; outf=p['output_features']
assert inp==kept and len(outf)==41
coef=z['model_0_coef']; med=z['preprocessor_medians']; mu=z['preprocessor_means']; sd=z['preprocessor_stds']
r=lambda a:[round(float(x),10) for x in a]
model=dict(version=cfg.get('version'), name='Huber ridge (model-v2)', inputs=inp, indicators=ind, outputs=outf,
           medians=r(med), means=r(mu), stds=r(sd), intercept=round(float(coef[0]),10), coef=r(coef[1:]))
json.dump(model, open(f'{OUT}/model.json','w'), separators=(',',':'))

stops={r_['event_id']:r_ for r_ in csv.DictReader(open(f'{R}/app/data/stops.csv'))}
def num(v):
    if v in ('',None,'nan','NaN'): return None
    if v=='True': return 1.0
    if v=='False': return 0.0
    f=float(v); return None if math.isnan(f) or math.isinf(f) else f
rows=[]; maxerr=0
for w in csv.DictReader(open(f'{R}/app/data/what_if_features.csv')):
    raw=[num(w[k]) for k in inp]
    full=[med[i] if v is None else v for i,v in enumerate(raw)]
    full+= [1.0 if raw[inp.index(k)] is None else 0.0 for k in ind]
    pred=coef[0]+float(np.dot((np.array(full)-mu)/sd, coef[1:]))
    s=stops[w['event_id']]
    ref=float(s['pred_huber_ridge_s_per_lap']); maxerr=max(maxerr,abs(pred-ref))
    rows.append(dict(id=w['event_id'], race=s['race_name'], driver=s['driver_code'], team=s['team'], lap=int(s['pit_in_lap']),
        old=s['old_compound'], new=s['new_compound'], age=int(float(s['old_tyre_age_laps'])),
        actual=round(float(s['actual_s_per_lap']),4), pred=round(ref,4), b1=round(float(s['pred_b1_s_per_lap']),4),
        x=[None if v is None else round(v,6) for v in raw]))
print('2026 what-if rows', len(rows), 'max |port - committed|', maxerr)
assert maxerr<1e-6
json.dump(rows, open(f'{OUT}/stops2026.json','w'), separators=(',',':'))

# featured replays
feat=json.load(open(f'{R}/app/data/featured.json'))
laps={}
for l in csv.DictReader(open(f'{R}/app/data/laps.csv')):
    laps.setdefault(l['event_id'],[]).append(l)
MODELS=[('huber_ridge','Huber ridge'),('b1','B1'),('mlp','MLP'),('e1_event_ridge','E1 event ridge'),('e2_event_lstm','E2 event LSTM'),('rnn_v4','RNN V4'),('lstm_v4','LSTM V4'),('bl_e2','BL-E2'),('bl_rnn','BL-RNN')]
fout=[]
for season,items in feat.items():
    for it in items:
        s=stops[it['event_id']]
        L=sorted(laps[it['event_id']], key=lambda q:int(q['lap_number']))
        fout.append(dict(id=it['event_id'], season=season, key=it['key'], label=it['label'], race=s['race_name'], driver=s['driver_code'], team=s['team'],
            pitIn=int(s['pit_in_lap']), old=s['old_compound'], new=s['new_compound'], age=int(float(s['old_tyre_age_laps'])),
            actual=round(float(s['actual_s_per_lap']),4), preds={k:round(float(s[f'pred_{k}_s_per_lap']),4) for k,_ in MODELS},
            laps=[[int(q['lap_number']), int(q['lap_offset_from_pit']), round(float(q['lap_time_s']),3), q['compound'], q['role']] for q in L]))
json.dump(fout, open(f'{OUT}/featured.json','w'), separators=(',',':'))
print('featured', len(fout), [f['label']+' '+f['race']+' '+f['driver'] for f in fout])
