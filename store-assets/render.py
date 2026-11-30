import os, subprocess
A=os.path.dirname(os.path.abspath(__file__))
R=os.path.dirname(A)
font=f"file://{R}/fonts/nunito-sans.woff2"
logo=open(f"{R}/icons/icon.svg").read()
base=f'@font-face{{font-family:"Nunito Sans";font-weight:400 800;src:url("{font}") format("woff2")}}*{{box-sizing:border-box}}html,body{{margin:0;overflow:hidden;font-family:"Nunito Sans",sans-serif;color:#2b2022}}kbd{{display:inline-block;margin:0 3px;padding:1px 9px;border:1px solid #e6d4d4;border-bottom-width:3px;border-radius:7px;background:#fff;color:#854b4c;font:700 16px "Nunito Sans";vertical-align:2px}}'
bg="radial-gradient(900px 600px at 85% 40%,#f3d7d6 0%,transparent 60%),radial-gradient(700px 500px at 0% 100%,#fbe9e5 0%,transparent 60%),#fdf7f6"
screenshot=f'''<!doctype html><html><head><style>{base}
body{{width:1280px;height:800px;display:flex;align-items:center;gap:56px;padding:0 72px;background:{bg}}}
.copy{{flex:1}}.brand{{display:flex;align-items:center;gap:12px;margin-bottom:34px}}.brand svg{{width:44px;height:44px;filter:drop-shadow(0 6px 12px rgba(168,101,102,.35))}}.brand span{{font-size:26px;font-weight:800;letter-spacing:-.02em}}
h1{{margin:0 0 20px;font-size:50px;line-height:1.08;font-weight:800;letter-spacing:-.025em}}p{{margin:0;font-size:21px;line-height:1.5;color:#6f5f61;max-width:470px}}
img{{width:490px;border-radius:18px;box-shadow:0 30px 70px -20px rgba(80,30,30,.45),0 0 0 1px rgba(80,30,30,.25)}}
</style></head><body><div class="copy"><div class="brand">{logo}<span>Clipr</span></div><h1>Everything you copy,<br>one keystroke away.</h1><p>Copy as usual and Clipr keeps it. Press <span style="white-space:nowrap"><kbd>Alt</kbd><kbd>Shift</kbd><kbd>V</kbd></span> to find anything you copied.</p></div><img src="file://{A}/popup.png"></body></html>'''
marquee=f'''<!doctype html><html><head><style>{base}
body{{width:1400px;height:560px;position:relative;background:radial-gradient(700px 500px at 82% 30%,#f0cfcf 0%,transparent 65%),radial-gradient(600px 400px at 0% 100%,#fbe6e2 0%,transparent 60%),#fdf7f6}}
.copy{{position:absolute;left:90px;top:50%;transform:translateY(-50%);width:640px}}.brand{{display:flex;align-items:center;gap:14px;margin-bottom:28px}}.brand svg{{width:54px;height:54px;filter:drop-shadow(0 8px 14px rgba(168,101,102,.35))}}.brand span{{font-size:32px;font-weight:800;letter-spacing:-.02em}}
h1{{margin:0 0 18px;font-size:58px;line-height:1.05;font-weight:800;letter-spacing:-.03em}}h1 em{{font-style:normal;color:#a86566}}p{{margin:0;font-size:22px;line-height:1.45;color:#6f5f61}}
.chips{{display:flex;gap:10px;margin-top:26px}}.chip{{padding:7px 14px;border-radius:999px;background:#fff;border:1px solid #f1e2e2;font-size:15px;font-weight:700;color:#854b4c;box-shadow:0 4px 12px -8px rgba(120,60,60,.4)}}
img{{position:absolute;right:110px;top:56px;width:430px;border-radius:18px;box-shadow:0 40px 80px -24px rgba(80,30,30,.5),0 0 0 1px rgba(80,30,30,.25)}}
</style></head><body><div class="copy"><div class="brand">{logo}<span>Clipr</span></div><h1>Everything you copy,<br><em>one keystroke away.</em></h1><p>Clipr saves what you copy, so you can find it again in a keystroke. Private to your device.</p><div class="chips"><span class="chip">Instant search</span><span class="chip">Passwords hidden</span><span class="chip">Works offline</span></div></div><img src="file://{A}/popup.png"></body></html>'''
for name,html,(w,h) in [("screenshot-1-history",screenshot,(1280,800)),("marquee-promo-1400x560",marquee,(1400,560))]:
    open(f"{A}/{name}.html","w").write(html)
    subprocess.run(["google-chrome","--headless=new","--disable-gpu","--hide-scrollbars",f"--window-size={w},{h}","--force-device-scale-factor=1",f"--screenshot={A}/{name}-rgba.png",f"file://{A}/{name}.html"],capture_output=True)
    subprocess.run(["convert",f"{A}/{name}-rgba.png","-background","#fdf7f6","-alpha","remove","-alpha","off","-define","png:color-type=2",f"{A}/{name}.png"])
    os.remove(f"{A}/{name}-rgba.png"); os.remove(f"{A}/{name}.html")
    print(name)
