# بسته‌ی مسئول مکان‌ها: ایستادن، حرف زدن، گوش دادن و کار با دست؛ همه ضبط‌شده (Rocketbox، MIT)
from build_acts import *
def main():
    for g in 'mf':
        BD.pop('_'+g,None); C={}; R=lambda n,a=0,b=None,loop=0,st=3: rbl(n,a,b,g,loop,st,alt=n) if os.path.exists(f'/tmp/claude-0/s/006054024486/scratchpad/mo/rb/{g}_{n}.npz') else None
        L=dict(S0=R('idle_neutral_02',0,None,24,5),S1=R('idle_waiting_01',32.4,39.6,0,4),S2=R('idle_waiting_02',7.6,12.0,0,4),
         K1=R('idle_look_around_01',0,None,0,4),K2=R('idle_look_around_02',0,None,0,4),Sch=R('idle_scratch_head_01',0,None,0,4),Tch=R('idle_touch_face_01',0,None,0,4),Str=R('idle_stretch_arms_01',0,None,0,4),Yaw=R('idle_yawn_01',0,8.4,0,4),Cou=R('idle_cough_01',0,None,0,3),Dus=R('idle_dust_01',0,None,0,3),Rol=R('idle_roll_head_01',0,None,0,4),
         Wk=R('work_table',1.5,9.9,20,3),Wm=R('work_mid',1.2,10.6,20,3),
         T1=R('gestic_talk_neutral_01',6.3,10.4),T2=R('gestic_talk_neutral_01',11.7,15.7),T3=R('gestic_talk_relaxed_01',5.0,9.1),T4=R('gestic_talk_relaxed_01',21.8,26.6),T5=R('gestic_talk_self_assured_01',3.9,8.3) if g=='m' else R('gestic_talk_neutral_02',7.0,9.4),T6=R('gestic_talk_cool',2.6,5.5) if g=='m' else None,
         N1=R('gestic_listen_accept_01',0,None,0,4),N2=R('gestic_listen_accept_02',0,None,0,4),N3=R('gestic_listen_accept_03',0,None,0,4) if g=='m' else None,
         Wv=R('wave_01') if g=='m' else None,Prs=R('gestic_presentation_right_01',.8,6.8,0,4),Shg=R('gestic_shrug_01'),Lau=R('gestic_laugh_low',1.9,6.3,0,4) if g=='m' else None,Inv=R('invite_sit',0,None,0,4),Nrv=R('idle_nervous_01',16.6,21.6,18,4) if g=='m' else None,CrI=R('crouch_in'),Cr=R('crouch_idle',0,None,10,6),CrO=R('crouch_out'))
        C={k:v for k,v in L.items() if v}; out=GAME+f'assets/models/skins/staff_{g}.bin'; print(g,pack(C,out),flush=True); print(' '.join(f'{k}:{c["n"]}' for k,(c,i) in C.items()))
if __name__=='__main__': main()
