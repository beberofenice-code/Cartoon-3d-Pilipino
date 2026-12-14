# Measure camera motion in reference or rendered clips: per-frame pan (px/f), zoom (%/f), roll, holds and cuts.
# Usage: python scripts/camera_motion.py clip1.mp4 [clip2.mp4 ...]   (needs opencv-python-headless, numpy;
# the pan numbers assume a 540x960 clip; scale them for other sizes)
import sys, cv2, numpy as np, math, os
for path in sys.argv[1:]:
    cap=cv2.VideoCapture(path); fr=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        fr.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
    orb=cv2.ORB_create(1500); bf=cv2.BFMatcher(cv2.NORM_HAMMING,crossCheck=True)
    rows=[]
    for i in range(len(fr)-1):
        a,b=fr[i],fr[i+1]
        d=np.abs(a.astype(int)-b.astype(int)).mean()
        k1,d1=orb.detectAndCompute(a,None);k2,d2=orb.detectAndCompute(b,None)
        tx=ty=sc=rot=float('nan');inl=0
        if d1 is not None and d2 is not None and len(k1)>20 and len(k2)>20:
            m=bf.match(d1,d2)
            if len(m)>15:
                p1=np.float32([k1[x.queryIdx].pt for x in m]);p2=np.float32([k2[x.trainIdx].pt for x in m])
                M,inl_=cv2.estimateAffinePartial2D(p1,p2,ransacReprojThreshold=2)
                if M is not None:
                    inl=int(inl_.sum()); sc=math.hypot(M[0,0],M[1,0]); rot=math.degrees(math.atan2(M[1,0],M[0,0]))
                    # translation of frame centre
                    h,w=a.shape; c=np.array([w/2,h/2,1.0]); c2=M@c; tx,ty=c2[0]-w/2,c2[1]-h/2
        cut = d>25 and inl<40
        rows.append((i,d,tx,ty,(sc-1)*100,rot,inl,cut))
    n=len(rows); cuts=[r[0]+1 for r in rows if r[7]]
    ok=[r for r in rows if not r[7] and not math.isnan(r[2])]
    sp=[math.hypot(r[2],r[3]) for r in ok]; z=[r[4] for r in ok]; ro=[r[5] for r in ok]
    still=sum(1 for s,zz,rr in zip(sp,z,ro) if s<0.3 and abs(zz)<0.05 and abs(rr)<0.03)
    print(f"\n== {os.path.basename(path)} frames {n+1}  cuts at {cuts}  still {100*still//max(1,len(ok))}%")
    print(f"   pan px/f (540w): median {np.median(sp):.2f} p90 {np.percentile(sp,90):.2f} max {max(sp):.1f}")
    print(f"   zoom %/f: median {np.median(z):+.3f} p10 {np.percentile(z,10):+.3f} p90 {np.percentile(z,90):+.3f}   roll deg/f p90 {np.percentile(np.abs(ro),90):.3f}")
    # compact per-frame trace every 3 frames
    print("   trace (f: dx,dy,zoom%):", " ".join(f"{r[0]}:{r[2]:+.1f},{r[3]:+.1f},{r[4]:+.2f}" if not math.isnan(r[2]) else f"{r[0]}:?" for r in rows[::3]))
