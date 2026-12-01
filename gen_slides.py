#!/usr/bin/env python
# Landscape 16:9 teaching deck: 7 slides, Kids-Edition style, vivid charts.
# Emits slide1..7.html (standalone) + combined ml-error-metrics-slides.html,
# then a build step renders each to PNG and combines into a landscape PDF.
import math, random, json

random.seed(7)
N = 100
data = []
for i in range(N):
    x = round(random.uniform(0, 10), 3)
    y = 2 * x + 1 + random.gauss(0, 1.15)
    data.append((x, y))
data.sort(key=lambda p: p[0]); random.shuffle(data)

n_train = int(round(N*0.8)); n_test = N - n_train
train = data[:n_train]; test = data[n_train:]

def fit(pts):
    n=len(pts); sx=sum(p[0] for p in pts); sy=sum(p[1] for p in pts)
    sxx=sum(p[0]**2 for p in pts); sxy=sum(p[0]*p[1] for p in pts)
    b1=(n*sxy-sx*sy)/(n*sxx-sx*sx); b0=(sy-b1*sx)/n
    return b0,b1
b0,b1=fit(train)
def pred(x): return b0+b1*x

y_true=[p[1] for p in test]; y_pred=[pred(p[0]) for p in test]
n=len(test); err=[yt-yp for yt,yp in zip(y_true,y_pred)]
mae=sum(abs(e) for e in err)/n
mse=sum(e*e for e in err)/n
rmse=math.sqrt(mse)
ybar=sum(y_true)/n
r2=1-sum(e*e for e in err)/sum((yt-ybar)**2 for yt in y_true)
M=dict(b0=round(b0,2),b1=round(b1,2),n_train=n_train,n_test=n_test,
       mae=round(mae,3),mse=round(mse,3),rmse=round(rmse,3),r2=round(r2,3),ybar=round(ybar,2))

# ---------- vivid chart helpers ----------
NAVY="#16263d"; BLUE="#2c7bb6"; BLUE2="#1f9fd1"; GREEN="#27c08a"; RED="#ff5d5d"
ORANGE="#ff9f1c"; PURPLE="#9b6dff"; INK="#1f2d3d"; GRAY="#5b6776"
def scale(pts,xmin,xmax,ymin,ymax,px=82,py=40,w=640,h=430):
    def f(x,y):
        return (px+(x-xmin)/(xmax-xmin)*w, py+h-(y-ymin)/(ymax-ymin)*h)
    return f
def axes(f,xmin,xmax,ymin,ymax,xl,yl,w=640,h=430,px=82,py=40):
    o=[]
    o.append(f'<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfdff"/><stop offset="1" stop-color="#eef4fb"/></linearGradient></defs>')
    o.append(f'<rect x="0" y="0" width="{w+px+30}" height="{h+py+40}" fill="url(#bg)"/>')
    o.append(f'<line x1="{f(xmin,ymin)[0]:.1f}" y1="{f(xmin,ymin)[1]:.1f}" x2="{f(xmax,ymin)[0]:.1f}" y2="{f(xmax,ymin)[1]:.1f}" stroke="#c4ccd6" stroke-width="2"/>')
    o.append(f'<line x1="{f(xmin,ymin)[0]:.1f}" y1="{f(xmin,ymin)[1]:.1f}" x2="{f(xmin,ymax)[0]:.1f}" y2="{f(xmin,ymax)[1]:.1f}" stroke="#c4ccd6" stroke-width="2"/>')
    for i in range(5):
        gx=xmin+(xmax-xmin)*i/4; gy=ymin+(ymax-ymin)*i/4
        X,Y=f(gx,ymin); o.append(f'<line x1="{X:.1f}" y1="{Y:.1f}" x2="{X:.1f}" y2="{f(gx,ymax)[1]:.1f}" stroke="#e3eaf2" stroke-width="1"/>')
        X,Y=f(xmin,gy); o.append(f'<line x1="{X:.1f}" y1="{Y:.1f}" x2="{f(xmax,gy)[0]:.1f}" y2="{Y:.1f}" stroke="#e3eaf2" stroke-width="1"/>')
        X,Y=f(gx,ymin); o.append(f'<text x="{X:.1f}" y="{Y+17:.1f}" fill="#90a0b3" font-size="12" text-anchor="middle">{gx:.1f}</text>')
        X,Y=f(xmin,gy); o.append(f'<text x="{X-8:.1f}" y="{Y+4:.1f}" fill="#90a0b3" font-size="12" text-anchor="end">{gy:.1f}</text>')
    o.append(f'<text x="{(w+px)/2:.1f}" y="{h+py+34:.1f}" fill="{GRAY}" font-size="14" text-anchor="middle">{xl}</text>')
    o.append(f'<text x="18" y="{(h+py)/2:.1f}" fill="{GRAY}" font-size="14" text-anchor="middle" transform="rotate(-90 18 {(h+py)/2:.1f})">{yl}</text>')
    return "".join(o)
def dots(pts,color,f,r=5,stroke="#fff"):
    return "".join(f'<circle cx="{f(x,y)[0]:.1f}" cy="{f(x,y)[1]:.1f}" r="{r}" fill="{color}" stroke="{stroke}" stroke-width="1.5"/>' for x,y in pts)
def legend(items, x, y):
    out=[]
    for i,(c,t) in enumerate(items):
        yy=y+i*24
        out.append(f'<rect x="{x:.1f}" y="{yy:.1f}" width="14" height="14" rx="3" fill="{c}"/>')
        out.append(f'<text x="{x+22:.1f}" y="{yy+12:.1f}" fill="{INK}" font-size="13">{t}</text>')
    return "".join(out)

# Chart A: 80/20 split (stacked proportion bar + scatter)
xs=[p[0] for p in data]; ys=[p[1] for p in data]
ax=(0,10); ay=(min(ys)-3,max(ys)+3)
fa=scale(data,*ax,*ay)
ism={p:('train' if p in set(train) else 'test') for p in data}
split_svg=(f'<svg viewBox="0 0 760 520" width="100%">'+axes(fa,*ax,*ay,"Feature x","Target y")+
    "".join(f'<circle cx="{fa(x,y)[0]:.1f}" cy="{fa(x,y)[1]:.1f}" r="5.5" fill="{"#2c7bb6" if ism[p]=="train" else "#ff9f1c"}" stroke="#fff" stroke-width="1.5" opacity="0.9"/>' for p in data)+
    f'<g transform="translate(70,40)"><rect width="{int(700*0.8):d}" height="14" rx="7" fill="#2c7bb6"/><rect x="{int(700*0.8):d}" width="{int(700*0.2):d}" height="14" rx="7" fill="#ff9f1c"/><text x="{int(700*0.4):d}" y="-4" fill="#2c7bb6" font-size="14" text-anchor="middle">TRAIN 80% (n={M["n_train"]})</text><text x="{int(700*0.9):d}" y="-4" fill="#ff9f1c" font-size="14" text-anchor="middle">TEST 20% (n={M["n_test"]})</text></g>'+
    '</svg>')

# Chart B: R2 actual vs predicted + residuals shaded
am=min(min(y_true),min(y_pred),ybar)-2; aM=max(max(y_true),max(y_pred),ybar)+2
fb=scale(test,am,aM,am,aM)
r2_svg=(f'<svg viewBox="0 0 760 520" width="100%">'+axes(fb,am,aM,am,aM,"Actual y","Predicted y")+
    f'<line x1="{fb(am,am)[0]:.1f}" y1="{fb(am,am)[1]:.1f}" x2="{fb(aM,aM)[0]:.1f}" y2="{fb(aM,aM)[1]:.1f}" stroke="{ORANGE}" stroke-width="3" stroke-dasharray="7 5"/>'+
    "".join(f'<line x1="{fb(yt,yp)[0]:.1f}" y1="{fb(yt,yp)[1]:.1f}" x2="{fb(yt,yt)[0]:.1f}" y2="{fb(yt,yt)[1]:.1f}" stroke="{RED}" stroke-width="1.5" opacity="0.5"/>' for yt,yp in zip(y_true,y_pred))+
    dots(list(zip(y_true,y_pred)),GREEN,fb,5)+
    f'<text x="{fb(am,aM)[0]+10:.1f}" y="{fb(am,aM)[1]+16:.1f}" fill="{ORANGE}" font-size="14">perfect fit: y = &#375;</text>'+
    f'<text x="{fb(am,am)[0]+10:.1f}" y="{fb(am,am)[1]-10:.1f}" fill="{RED}" font-size="12">red = error</text>'+
    '</svg>')

# Chart C: residuals for MSE (squared) and MAE (absolute)
fc=scale(test,*ax,*ay)
fitline=f'<line x1="{fc(ax[0],pred(ax[0]))[0]:.1f}" y1="{fc(ax[0],pred(ax[0]))[1]:.1f}" x2="{fc(ax[1],pred(ax[1]))[0]:.1f}" y2="{fc(ax[1],pred(ax[1]))[1]:.1f}" stroke="{ORANGE}" stroke-width="3.5"/>'
def resid(kind):
    s=""
    for (x,yt),yp,e in zip(test,y_pred,err):
        px,pyt=fc(x,yt); _,pyp=fc(x,yp)
        if kind=="sq":
            s+=f'<line x1="{px:.1f}" y1="{pyt:.1f}" x2="{px:.1f}" y2="{pyp:.1f}" stroke="{RED}" stroke-width="3"/>'
            d=abs(pyt-pyp)
            if d>3: s+=f'<rect x="{px:.1f}" y="{min(pyt,pyp):.1f}" width="{d:.1f}" height="{d:.1f}" fill="{RED}" fill-opacity="0.18" stroke="{RED}" stroke-width="1.2"/>'
        else:
            s+=f'<line x1="{px:.1f}" y1="{pyt:.1f}" x2="{px:.1f}" y2="{pyp:.1f}" stroke="{PURPLE}" stroke-width="4"/>'
    return (f'<svg viewBox="0 0 760 520" width="100%">'+axes(fc,*ax,*ay,"Feature x","y (true &amp; predicted)")+fitline+
        dots(test,BLUE,fc)+"".join(f'<circle cx="{fc(x,yp)[0]:.1f}" cy="{fc(x,yp)[1]:.1f}" r="5" fill="{GREEN}" stroke="#fff" stroke-width="1.5"/>' for x,yp in zip([p[0] for p in test],y_pred))+s+'</svg>')
mse_svg=resid("sq"); mae_svg=resid("abs")

# ---------- slide builder (landscape stage) ----------
CSS = """
*{box-sizing:border-box;}
body{margin:0;background:#0c1422;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;}
.stage{width:1280px;height:720px;background:#eef3f8;position:relative;overflow:hidden;}
.header{position:absolute;top:0;left:0;right:0;height:74px;background:#16263d;display:flex;align-items:center;justify-content:space-between;padding:0 34px;}
.ht{font-size:30px;font-weight:800;color:#fff;}
.ht .num{color:#5fd0ff;}
.hs{font-size:15px;color:#a9c2dd;}
.banner{position:absolute;top:74px;left:0;right:0;height:50px;background:#2c7bb6;color:#fff;display:flex;align-items:center;padding:0 34px;font-size:17px;}
.content{position:absolute;top:130px;left:34px;right:34px;bottom:104px;display:flex;gap:26px;}
.text{flex:0 0 470px;overflow:hidden;}
.chart{flex:1;background:#fff;border-radius:12px;border:1px solid #dde6ef;display:flex;align-items:center;justify-content:center;padding:8px;box-shadow:0 4px 14px rgba(20,40,70,.08);}
.chart svg{width:100%;height:100%;}
.lead{font-size:17px;line-height:1.55;color:#33414f;margin:0 0 14px;}
.kbox{background:#fff;border-radius:10px;border:1px solid #e1e7ee;padding:13px 15px;margin:11px 0;box-shadow:0 2px 8px rgba(20,40,70,.06);}
.kb-h{font-size:16px;font-weight:700;color:#16263d;margin-bottom:4px;}
.kb-b{font-size:14px;line-height:1.5;color:#3a4756;}
.kbox.b{border-left:6px solid #2c7bb6;} .kbox.g{border-left:6px solid #27c08a;}
.kbox.r{border-left:6px solid #ff5d5d;} .kbox.o{border-left:6px solid #ff9f1c;} .kbox.p{border-left:6px solid #9b6dff;}
.formula{font-size:22px;color:#ff8c00;background:#fff7ec;border:1px solid #ffd9a8;padding:12px 16px;border-radius:10px;display:inline-block;margin:6px 0;font-family:'Cambria Math',Georgia,serif;}
.tip{font-size:13px;color:#5b6776;margin-top:12px;border-top:1px solid #dde4ec;padding-top:10px;line-height:1.5;}
.tip b{color:#16263d;}
.takeaway{position:absolute;left:34px;right:34px;bottom:46px;height:50px;background:#fff9c4;border:2px dashed #e6c200;border-radius:10px;display:flex;align-items:center;padding:0 18px;font-size:15px;color:#5b4b00;}
.footer{position:absolute;left:0;right:0;bottom:0;height:34px;background:#16263d;color:#a9c2dd;display:flex;align-items:center;justify-content:space-between;padding:0 34px;font-size:12px;}
.pg{font-weight:700;color:#5fd0ff;}
"""

def stage(num,title,session,banner,text_html,chart_svg,takeaway,page):
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head>
<body><div class="stage">
  <div class="header"><span class="ht"><span class="num">{num}</span> &nbsp;{title}</span><span class="hs">{session}</span></div>
  <div class="banner">{banner}</div>
  <div class="content"><div class="text">{text_html}</div><div class="chart">{chart_svg}</div></div>
  <div class="takeaway">&#9733; <b>Takeaway:</b> {takeaway}</div>
  <div class="footer"><span class="pg">Slide {page} / 7</span><span>Trends on AI &middot; Intelligence That Delivers</span></div>
</div></body></html>'''

S="Session 4 &middot; Kids Edition"
slides=[]

# 1
slides.append(stage("1","Understanding Regression Error Metrics",S,
  "How good is our model's guess? Four pictures tell the story.",
  f'''<p class="lead">You built a model. Now: <b>is it any good?</b> We measure the gap between what it predicts (&#375;) and what really happened (y).</p>
   <div class="kbox b"><div class="kb-h">&#128202; Train / Test 80-20</div><div class="kb-b">Split data <b>before</b> training so we score on data the model never saw.</div></div>
   <div class="kbox g"><div class="kb-h">&#127919; R&sup2;</div><div class="kb-b">How much of the ups-and-downs the model actually explains.</div></div>
   <div class="kbox r"><div class="kb-h">&sup2; MSE / RMSE</div><div class="kb-b">Average error, squared then square-rooted back to normal units.</div></div>
   <div class="kbox p"><div class="kb-h">&#12317; MAE</div><div class="kb-b">Average error, taken as-is — every mistake counts the same.</div></div>
   <div class="tip"><b>Worked example:</b> straight-line fit <b>&#375; = {M['b1']}&middot;x + {M['b0']}</b> on {N} noisy points, tested on {M['n_test']} held-out points.</div>''',
  "", "Four numbers tell you how good a model's predictions are — start by splitting your data.",1))

# 2
slides.append(stage("2","Train / Test Split — 80 / 20 %",S,
  f"Hold out 20% so the model can't cheat. Train on {M['n_train']}, test on {M['n_test']}.",
  f'''<p class="lead">If you test on the same data you trained on, the score <b>lies</b>. So we <b>hide 20%</b> and only check the model there.</p>
   <div class="kbox b"><div class="kb-h">&#129513; TRAIN — 80%</div><div class="kb-b">The {M['n_train']} points the model <b>learns</b> from. It sees these.</div></div>
   <div class="kbox o"><div class="kb-h">&#128274; TEST — 20%</div><div class="kb-b">The {M['n_test']} points kept <b>secret</b> until scoring. Honest grade.</div></div>
   <div class="tip"><b>Data leakage</b> = test info leaks into training &rarr; happy score, broken model. The 80/20 (or 70/30) split stops this and exposes <b>overfitting</b> (great on train, bad on test).</div>''',
  split_svg, "Never test on data the model already saw. The 80/20 split keeps scoring honest.",2))

# 3
slides.append(stage("3","R&sup2; — How Much the Model Explains",S,
  f"R&sup2; = {M['r2']} — the model explains {int(M['r2']*100)}% of the ups-and-downs.",
  f'''<div class="formula">R&sup2; = 1 &minus; SS<sub>res</sub> / SS<sub>tot</sub> = <b>{M['r2']}</b></div>
   <div class="kbox g"><div class="kb-h">&#127919; Read it like this</div><div class="kb-b"><b>1</b> = perfect. <b>0</b> = no better than guessing the average. <b>&lt;0</b> = worse than average.<br>Points hugging the dashed <b>y = &#375;</b> line = good fit.</div></div>
   <div class="tip"><b>SS<sub>res</sub></b> = &Sigma;(y &minus; &#375;)&sup2; (left unexplained). <b>SS<sub>tot</sub></b> = &Sigma;(y &minus; &#375;&#772;)&sup2; (all variation). R&sup2; is <b>scale-free</b> (0–1), so it compares models fairly.</div>''',
  r2_svg, "R&sup2; near 1 = great fit; near 0 = no better than guessing the average.",3))

# 4
slides.append(stage("4","MSE — Mean Squared Error",S,
  f"MSE = {M['mse']} — average of the squared errors.",
  f'''<div class="formula">MSE = (1/n)&middot;&Sigma;(y &minus; &#375;)&sup2; = <b>{M['mse']}</b></div>
   <div class="kbox r"><div class="kb-h">&sup2; Why square?</div><div class="kb-b">Squaring makes <b>big errors hurt a lot</b> — good for punishing bad predictions.<br>Units are <b>y&sup2;</b> (squared), so it's awkward to say out loud.</div></div>
   <div class="tip">Each red segment is one error e<sub>i</sub>; its <b>filled square</b> is e<sub>i</sub>&sup2;. Outliers dominate — that's why MSE is loved as a <b>training loss</b> but not for reporting.</div>''',
  mse_svg, "MSE squares errors, so big mistakes hurt a lot. Great for training, hard to read.",4))

# 5
slides.append(stage("5","RMSE — Root Mean Squared Error",S,
  f"RMSE = {M['rmse']} — same story, back in normal units.",
  f'''<div class="formula">RMSE = &radic;MSE = <b>{M['rmse']}</b></div>
   <div class="kbox o"><div class="kb-h">&radic; Why the square-root?</div><div class="kb-b">MSE was in <b>squared</b> units. &radic; brings it back to the <b>same units as y</b>.<br>Now you can say: &quot;the model is off by about <b>{M['rmse']}</b>.&quot;</div></div>
   <div class="tip"><b>RMSE is always &ge; MAE.</b> The gap between them is an <b>outlier signal</b>: a big gap means a few points are way off.</div>''',
  mse_svg, "RMSE = MSE in normal units — say &quot;off by ~" + str(M['rmse']) + "&quot; instead of squared units.",5))

# 6
slides.append(stage("6","MAE — Mean Absolute Error",S,
  f"MAE = {M['mae']} — average error, no squaring.",
  f'''<div class="formula">MAE = (1/n)&middot;&Sigma;|y &minus; &#375;| = <b>{M['mae']}</b></div>
   <div class="kbox p"><div class="kb-h">&#12317; Why absolute?</div><div class="kb-b">Takes errors as-is, so <b>every mistake counts equally</b>. Outliers can't hijack the score.<br>Units are <b>y</b> — easy to explain to anyone.</div></div>
   <div class="tip">Purple bars = |e<sub>i</sub>|. Here RMSE = {M['rmse']} vs MAE = {M['mae']} &rarr; RMSE &gt; MAE, so a few larger errors exist. Use MAE when outliers shouldn't dominate.</div>''',
  mae_svg, "MAE treats every error equally, so outliers don't dominate. Easy to explain.",6))

# 7
slides.append(stage("7","Summary — Which Metric When?",S,
  "Pick the right ruler for the job.",
  f'''<div style="background:#fff;border:1px solid #e1e7ee;border-radius:10px;padding:14px 16px;box-shadow:0 2px 8px rgba(20,40,70,.06);font-size:14px;">
   <div style="display:grid;grid-template-columns:1fr 1.4fr 0.8fr 2fr;gap:8px;font-weight:700;color:#7c8696;padding-bottom:8px;border-bottom:2px solid #e1e7ee;">Metric Formula Units Use it when&hellip;</div>
   <div style="display:grid;grid-template-columns:1fr 1.4fr 0.8fr 2fr;gap:8px;padding:8px 0;border-bottom:1px solid #eef2f7;"><b>R&sup2;</b> 1−SS<sub>res</sub>/SS<sub>tot</sub> 0–1 comparing model quality / fit</div>
   <div style="display:grid;grid-template-columns:1fr 1.4fr 0.8fr 2fr;gap:8px;padding:8px 0;border-bottom:1px solid #eef2f7;"><b>MSE</b> mean(e&sup2;) y&sup2; training loss (optimization)</div>
   <div style="display:grid;grid-template-columns:1fr 1.4fr 0.8fr 2fr;gap:8px;padding:8px 0;border-bottom:1px solid #eef2f7;"><b>RMSE</b> &radic;MSE y reporting error in real units</div>
   <div style="display:grid;grid-template-columns:1fr 1.4fr 0.8fr 2fr;gap:8px;padding:8px 0;"><b>MAE</b> mean(|e|) y outliers present / plain talk</div>
   </div>
   <div class="tip">Always split first (80/20), then report <b>RMSE + MAE</b> together (gap = outliers) and <b>R&sup2;</b> for overall fit. Example: R&sup2;={M['r2']}, RMSE={M['rmse']}, MAE={M['mae']}.</div>''',
  "", "Report RMSE + MAE together; their gap reveals outliers. R&sup2; shows overall fit.",7))

for i,s in enumerate(slides,1):
    open(f"C:/Users/HP/7even-homes-inspect/slide{i}.html","w",encoding="utf-8").write(s)
# combined interactive file (all stacked)
combined="""<!DOCTYPE html><html><head><meta charset="utf-8"><style>"""+CSS+""".stage{margin:0 auto 10px;box-shadow:0 8px 26px rgba(20,40,70,.25);}body{background:#0c1422;}</style></head><body>"""+"".join(slides)+"</body></html>"
open(r"C:\Users\HP\7even-homes-inspect\ml-error-metrics-slides.html","w",encoding="utf-8").write(combined)
print("WROTE 7 slides + combined. metrics", json.dumps(M))
