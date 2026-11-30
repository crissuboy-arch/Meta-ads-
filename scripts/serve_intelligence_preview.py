"""Local-only preview. Persistent demo memory, no production credentials or AI costs."""
import os
import sys
from pathlib import Path

REPO=Path(__file__).resolve().parents[1]
for key in list(os.environ):
    if key.startswith(('SUPABASE_','META_','NVIDIA_','OPENROUTER_','OPENAI_','ANTHROPIC_',
                       'AGNES_','HOTMART_','CAKTO_','HUBLA_','UMAMI_')):
        os.environ.pop(key,None)
os.environ['NVIDIA_API_KEY']='preview-not-a-provider-key'
os.environ['META_ADS_DATA_DIR']=str(REPO.parent/'ux-preview-data')
os.environ['SSLKEYLOGFILE']=''
sys.path.insert(0,str(REPO))
os.chdir(REPO)

import app_core
from fastapi import FastAPI
from fastapi.responses import HTMLResponse,JSONResponse
import uvicorn

core=app_core.create_app()
def no_provider(model,messages):
    raise RuntimeError('Preview: no live provider connected')
core.state.intelligence_hub.d['hosted']=no_provider
core.state.intelligence_hub.d['byok']=lambda *args: (_ for _ in ()).throw(RuntimeError('Preview: no live provider connected'))
app=FastAPI()
app.mount('/',core)

@app.middleware('http')
async def preview(request,call_next):
    path=request.url.path
    if path=='/':
        source=(REPO/'static/index.html').read_text(encoding='utf-8')
        banner='<div style="position:fixed;bottom:8px;left:8px;z-index:10000;background:#0b1120;color:#d6b46a;padding:8px;font:11px Segoe UI;pointer-events:none">PRÉVIA LOCAL · MEMÓRIA PERSISTENTE · SEM IA OU DADOS DE PRODUÇÃO</div>'
        return HTMLResponse(source.replace('</body>',banner+'</body>'))
    if path=='/api/providers' and request.method=='GET':return JSONResponse({'providers':[]})
    allowed=('/api/intelligence/','/api/auth/','/api/workspace/')
    if request.method not in ('GET','HEAD','OPTIONS') and not path.startswith(allowed) and path!='/api/finance/calc':
        return JSONResponse({'detail':'Operação real desativada nesta prévia. Nenhuma IA ou campanha foi chamada.'},status_code=409)
    return await call_next(request)

if __name__=='__main__':uvicorn.run(app,host='127.0.0.1',port=8841)
